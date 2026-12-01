import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterLedgerDto {
  @ApiPropertyOptional({
    example: 'Tuition',
    description: 'Searches ledger name, description, type and bill status',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'Student',
    description: 'Ledger type',
  })
  @IsOptional()
  @IsString()
  ledgerType?: string;

  @ApiPropertyOptional({
    example: 'Paid',
    description: 'Bill status',
  })
  @IsOptional()
  @IsString()
  billStatus?: string;

  @ApiPropertyOptional({
    example: '2026-01-01',
    description: 'Created date greater than or equal to this date',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Created date less than or equal to this date',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    example: 1,
    description:
      'Page number. Pagination is applied only when both page and limit are supplied.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @ApiPropertyOptional({
    example: 20,
    description:
      'Items per page. Pagination is applied only when both page and limit are supplied.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;
}
