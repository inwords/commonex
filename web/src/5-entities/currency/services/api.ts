import type {Currency} from '@/5-entities/currency/types/types';
import {httpClient} from '@/6-shared/api/http-client';

export const getCurrenciesWithRates = async (
  currencyCode?: string,
  signal?: AbortSignal,
): Promise<{currencies: Currency[]; exchangeRate: Record<string, number>}> => {
  const search = currencyCode ? `?${new URLSearchParams({currencyCode})}` : '';
  return await httpClient.request(`/v3/user/currencies/all${search}`, {method: 'GET', signal});
};
