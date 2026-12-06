import {ApiProperty, ApiPropertyOptional} from '@nestjs/swagger';
import {IsOptional, IsString, MaxLength} from 'class-validator';

import {CurrencyCode} from '#domain/entities/currency.entity';

export class GetAllCurrenciesQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by currency code, currency name or country',
    example: 'Таиланд',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  currencyCode?: string;
}

export class CurrencyV3ResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({enum: CurrencyCode})
  code!: CurrencyCode;

  @ApiProperty()
  updatedAt!: Date;
}

export class GetAllCurrenciesWithRatesResponseDto {
  @ApiProperty({type: [CurrencyV3ResponseDto]})
  currencies!: CurrencyV3ResponseDto[];

  @ApiProperty({
    description: 'Exchange rates relative to USD',
    type: 'object',
    additionalProperties: {type: 'number'},
    example: {USD: 1, EUR: 0.92, RUB: 95.5},
  })
  exchangeRate!: Partial<Record<CurrencyCode, number>>;
}
