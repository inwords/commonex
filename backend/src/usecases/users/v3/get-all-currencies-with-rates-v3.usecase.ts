import {Injectable} from '@nestjs/common';

import {getCurrentDateWithoutTimeUTC} from '#packages/date-utils';
import {Result, error, success} from '#packages/result';
import {UseCase} from '#packages/use-case';

import {RelationalDataServiceAbstract} from '#domain/abstracts/relational-data-service/relational-data-service';
import {SupportedCurrencyServiceAbstract} from '#domain/abstracts/supported-currency-service/supported-currency-service';
import {CurrencyCode} from '#domain/entities/currency.entity';
import {CurrencyRateNotFoundError} from '#domain/errors';

import {CurrenciesV3Version, buildCurrenciesV3VersionFromResponse} from './currencies-v3-cache';

type SupportedExchangeRateMap = Partial<Record<CurrencyCode, number>>;

type Output = Result<
  {
    response: {
      currencies: {
        id: string;
        code: CurrencyCode;
        updatedAt: Date;
      }[];
      exchangeRate: SupportedExchangeRateMap;
    };
    version: CurrenciesV3Version;
  },
  CurrencyRateNotFoundError
>;

export const normalizeCurrencySearch = (currencyCode: string | undefined): string =>
  currencyCode?.trim().toLowerCase() ?? '';

const currencySearchNames = ['en', 'ru'].map((locale) => ({
  currencies: new Intl.DisplayNames(locale, {type: 'currency'}),
  countries: new Intl.DisplayNames(locale, {type: 'region'}),
}));

const matchesCurrencySearch = (code: string, search: string): boolean =>
  [
    code,
    ...currencySearchNames.flatMap(({currencies, countries}) => [currencies.of(code), countries.of(code.slice(0, 2))]),
  ].some((name) => name?.toLowerCase().includes(search));

@Injectable()
export class GetAllCurrenciesWithRatesUseCaseV3 implements UseCase<string | undefined, Output> {
  constructor(
    private readonly rDataService: RelationalDataServiceAbstract,
    private readonly supportedCurrencyService: SupportedCurrencyServiceAbstract,
  ) {}

  public async execute(currencyCode?: string): Promise<Output> {
    const currentDate = getCurrentDateWithoutTimeUTC();
    const [[currencies], [currencyRate]] = await Promise.all([
      this.rDataService.currency.findAll({
        orderBy: 'code',
        orderDirection: 'ASC',
      }),
      this.rDataService.currencyRate.findByDate(currentDate),
    ]);

    if (!currencyRate) {
      return error(new CurrencyRateNotFoundError());
    }

    const exchangeRate: SupportedExchangeRateMap = this.supportedCurrencyService.filterRates(currencyRate.rate);
    const supportedCurrencies = this.supportedCurrencyService.filterCurrencies(currencies);
    const search = normalizeCurrencySearch(currencyCode);
    const matchingCurrencies = search
      ? supportedCurrencies.filter(({code}) => matchesCurrencySearch(code, search))
      : supportedCurrencies;

    return success({
      response: {
        currencies: matchingCurrencies.map(({id, code, updatedAt}) => ({id, code, updatedAt})),
        exchangeRate,
      },
      version: buildCurrenciesV3VersionFromResponse({
        rateUpdatedAt: currencyRate.updatedAt,
        currencies: supportedCurrencies,
      }),
    });
  }
}
