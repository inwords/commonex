import type {LightMyRequestResponse} from 'fastify';

import {insertTodayRate} from '../support/fixtures';
import {TestApp, createTestApp} from '../support/test-app';

describe('HTTP /v3/user/currencies/all', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.close();
  });

  beforeEach(async () => {
    await testApp.reset();
  });

  it('returns currencies with rates, a weak ETag and no-cache headers', async () => {
    await insertTodayRate(testApp.rDataService, {USD: 1, EUR: 0.92, VND: 25000, XXX: 5});

    const response = await testApp.app.inject({method: 'GET', url: '/v3/user/currencies/all'});
    const body = response.json<{currencies: {code: string}[]; exchangeRate: Record<string, number>}>();

    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('private, no-cache');
    expect(response.headers.etag).toMatch(/^W\/"currencies-v3-[0-9a-f]{40}"$/);
    expect(body.currencies.map((currency) => currency.code)).toEqual([
      'AED',
      'AMD',
      'AUD',
      'BRL',
      'CAD',
      'CHF',
      'CNY',
      'CZK',
      'DKK',
      'EUR',
      'GBP',
      'GEL',
      'HKD',
      'HUF',
      'IDR',
      'ILS',
      'INR',
      'JPY',
      'KRW',
      'KZT',
      'MXN',
      'MYR',
      'NOK',
      'NZD',
      'PHP',
      'PLN',
      'RON',
      'RSD',
      'RUB',
      'SEK',
      'SGD',
      'THB',
      'TRY',
      'USD',
      'UZS',
      'VND',
    ]);
    expect(body.exchangeRate).toEqual({USD: 1, EUR: 0.92, VND: 25000});
  });

  it('returns 304 with the same ETag when If-None-Match matches', async () => {
    await insertTodayRate(testApp.rDataService, {USD: 1, EUR: 0.92});
    const first = await testApp.app.inject({method: 'GET', url: '/v3/user/currencies/all'});

    const second = await testApp.app.inject({
      method: 'GET',
      url: '/v3/user/currencies/all',
      headers: {'if-none-match': String(first.headers.etag)},
    });

    expect(second.statusCode).toBe(304);
    expect(second.headers.etag).toBe(first.headers.etag);
    expect(second.body).toBe('');
  });

  it('filters by code, currency name or country and scopes conditional responses to the search', async () => {
    await insertTodayRate(testApp.rDataService, {USD: 1, THB: 32, VND: 25000});
    const url = '/v3/user/currencies/all';
    const full = await testApp.app.inject({method: 'GET', url});
    const search = (searchQuery: string, etag?: string): Promise<LightMyRequestResponse> =>
      testApp.app.inject({
        method: 'GET',
        url,
        query: {search: searchQuery},
        headers: etag ? {'if-none-match': etag} : {},
      });

    const thai = await search('  тАиЛаНд  ', String(full.headers.etag));
    expect(thai.statusCode).toBe(200);
    expect(thai.json()).toMatchObject({
      currencies: [{code: 'THB'}],
      exchangeRate: {USD: 1, THB: 32, VND: 25000},
    });

    const cached = await search('таиланд', String(thai.headers.etag));
    expect(cached.statusCode).toBe(304);
    expect(cached.headers.etag).toBe(thai.headers.etag);

    const other = await search('dong', String(thai.headers.etag));
    expect(other.statusCode).toBe(200);
    expect(other.json()).toMatchObject({currencies: [{code: 'VND'}]});
    expect((await search('vn')).json()).toMatchObject({currencies: [{code: 'VND'}]});
    expect((await search('no-such-currency')).json()).toMatchObject({currencies: []});
    expect((await search('   ')).headers.etag).toBe(full.headers.etag);
  });

  it('returns 404 B4005 when there is no rate for today', async () => {
    const response = await testApp.app.inject({method: 'GET', url: '/v3/user/currencies/all'});

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({code: 'B4005'});
  });
});
