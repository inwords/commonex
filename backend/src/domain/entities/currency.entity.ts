export enum CurrencyCode {
  EUR = 'EUR',
  USD = 'USD',
  RUB = 'RUB',
  JPY = 'JPY',
  TRY = 'TRY',
  AED = 'AED',
  AMD = 'AMD',
  AUD = 'AUD',
  BRL = 'BRL',
  CAD = 'CAD',
  CHF = 'CHF',
  CNY = 'CNY',
  CZK = 'CZK',
  DKK = 'DKK',
  GBP = 'GBP',
  GEL = 'GEL',
  HKD = 'HKD',
  HUF = 'HUF',
  IDR = 'IDR',
  ILS = 'ILS',
  INR = 'INR',
  KRW = 'KRW',
  KZT = 'KZT',
  MXN = 'MXN',
  MYR = 'MYR',
  NOK = 'NOK',
  NZD = 'NZD',
  PHP = 'PHP',
  PLN = 'PLN',
  RON = 'RON',
  RSD = 'RSD',
  SEK = 'SEK',
  SGD = 'SGD',
  THB = 'THB',
  UZS = 'UZS',
  VND = 'VND',
}

export interface ICurrency {
  id: string;
  code: CurrencyCode;
  createdAt: Date;
  updatedAt: Date;
}
