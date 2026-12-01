import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLedgerItemDto {
  @ApiProperty({
    example: 'School Fees',
  })
  @IsString()
  itemName?: string;

  @ApiProperty({
    example: 'Fee',
  })
  @IsString()
  type?: string;

  @ApiProperty({
    example: 500,
  })
  @Type(() => Number)
  @IsNumber()
  amount?: number;

  @ApiPropertyOptional({
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  priority?: number;

  @ApiProperty({
    example: 12,
    description: 'Ledger ID',
  })
  @Type(() => Number)
  @IsInt()
  ledgerId?: number;

  @ApiPropertyOptional({
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  organizationId?: number;

  @ApiPropertyOptional({
    example: 2,
  })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  branchId?: number;

  @ApiPropertyOptional({
    example: 'Active',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    example: 'admin',
  })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class FilterLedgerItemDto {
  @ApiPropertyOptional({
    example: 'Books',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'Fee',
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({
    example: 12,
  })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  ledgerId?: number;

  @ApiPropertyOptional({
    example: 'Active',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    example: '2026-01-01',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    example: 1,
  })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  page?: number;

  @ApiPropertyOptional({
    example: 20,
  })
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  limit?: number;
}
