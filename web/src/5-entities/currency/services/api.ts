import type {Currency} from '@/5-entities/currency/types/types';
import {httpClient} from '@/6-shared/api/http-client';

export const getCurrenciesWithRates = async (
  search?: string,
  signal?: AbortSignal,
): Promise<{currencies: Currency[]; exchangeRate: Record<string, number>}> => {
  const query = search ? `?${new URLSearchParams({search})}` : '';
  return await httpClient.request(`/v3/user/currencies/all${query}`, {method: 'GET', signal});
};
