import assert from 'node:assert/strict';
import test from 'node:test';
import {CurrencyStore} from '../src/5-entities/currency/stores/currency-store.ts';

test('offers API currencies and preserves a small cross-currency rate', () => {
  const store = new CurrencyStore();
  store.setCurrenciesWithRates({
    currencies: [{id: 'vnd-id', code: 'VND'}, {id: 'usd-id', code: 'USD'}, {id: 'aed-id', code: 'AED'}],
    exchangeRate: {VND: 25000, USD: 1},
  });

  assert.deepEqual(store.currenciesOptions, [
    {id: 'vnd-id', label: 'VND'},
    {id: 'usd-id', label: 'USD'},
    {id: 'aed-id', label: 'AED'},
  ]);
  assert.equal(store.calculateExchangeRate('vnd-id', 'usd-id'), 0.00004);
  assert.equal(store.calculateExchangeRate('usd-id', 'vnd-id'), 25000);
  assert.equal(store.calculateExchangeRate('aed-id', 'usd-id'), undefined);
});
