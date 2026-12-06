import {Controller, Get, Headers, HttpStatus, Query, Res} from '@nestjs/common';
import {ApiResponse, ApiTags} from '@nestjs/swagger';

import {GetAllCurrenciesWithRatesUseCaseV3, GetCurrenciesV3VersionUseCase} from '#usecases/users/v3';
import {
  CurrenciesV3Version,
  isCurrenciesV3NotModified,
  setCurrenciesV3CacheHeaders,
} from '#usecases/users/v3/currencies-v3-cache';

import {unwrapResult} from '#api/unwrap-result';

import {GetAllCurrenciesQueryDto, GetAllCurrenciesWithRatesResponseDto} from './dto/get-all-currencies.dto';
import {UserV3Routes} from './user.constants';

interface RouteReply {
  code: (statusCode: number) => RouteReply;
  header: (name: string, value: string) => void;
  send: (payload?: GetAllCurrenciesWithRatesResponseDto) => void;
}

interface GetAllCurrenciesRouteData {
  response: GetAllCurrenciesWithRatesResponseDto;
  version: CurrenciesV3Version;
}

const normalizeIfNoneMatchHeader = (ifNoneMatchHeader: string | string[] | undefined): string | undefined => {
  return Array.isArray(ifNoneMatchHeader) ? ifNoneMatchHeader.join(',') : ifNoneMatchHeader;
};

const currencySearchNames = ['en', 'ru'].map((locale) => ({
  currencies: new Intl.DisplayNames(locale, {type: 'currency'}),
  countries: new Intl.DisplayNames(locale, {type: 'region'}),
}));

const matchesCurrencySearch = (code: string, search: string): boolean =>
  [
    code,
    ...currencySearchNames.flatMap(({currencies, countries}) => [currencies.of(code), countries.of(code.slice(0, 2))]),
  ].some((name) => name?.toLowerCase().includes(search));

@Controller(UserV3Routes.root)
@ApiTags('User V3')
export class UserV3Controller {
  constructor(
    private readonly getCurrenciesV3VersionUseCase: GetCurrenciesV3VersionUseCase,
    private readonly getAllCurrenciesWithRatesUseCase: GetAllCurrenciesWithRatesUseCaseV3,
  ) {}

  @Get(UserV3Routes.getAllCurrencies)
  @ApiResponse({status: HttpStatus.OK, type: GetAllCurrenciesWithRatesResponseDto})
  @ApiResponse({status: HttpStatus.NOT_MODIFIED, description: 'Currencies not modified'})
  async getAllCurrencies(
    @Headers('if-none-match') ifNoneMatchHeader: string | string[] | undefined,
    @Res() response: RouteReply,
    @Query() query: GetAllCurrenciesQueryDto = {},
  ): Promise<void> {
    const search = query.currencyCode?.trim().toLowerCase() ?? '';
    const searchVersion = search ? {search} : {};
    const ifNoneMatch = normalizeIfNoneMatchHeader(ifNoneMatchHeader);
    let payload: GetAllCurrenciesRouteData | null = null;
    let version: CurrenciesV3Version;

    if (ifNoneMatch == null) {
      payload = await this.getAllCurrenciesOrThrow();
      version = {...payload.version, ...searchVersion};
    } else {
      version = {...(await this.getVersionOrThrow()), ...searchVersion};

      if (!isCurrenciesV3NotModified(ifNoneMatch, version)) {
        payload = await this.getAllCurrenciesOrThrow();
        version = {...payload.version, ...searchVersion};
      }
    }

    setCurrenciesV3CacheHeaders(response, version);
    if (payload == null) {
      response.code(HttpStatus.NOT_MODIFIED).send();
      return;
    }

    const body = payload.response;
    const currencies = search
      ? body.currencies.filter(({code}) => matchesCurrencySearch(code, search))
      : body.currencies;
    response.code(HttpStatus.OK).send({...body, currencies});
  }

  private async getVersionOrThrow(): Promise<CurrenciesV3Version> {
    const result = await this.getCurrenciesV3VersionUseCase.execute();

    return unwrapResult(result);
  }

  private async getAllCurrenciesOrThrow(): Promise<GetAllCurrenciesRouteData> {
    const result = await this.getAllCurrenciesWithRatesUseCase.execute();

    return unwrapResult(result);
  }
}
