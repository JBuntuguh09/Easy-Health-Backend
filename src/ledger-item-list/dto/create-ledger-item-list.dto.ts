import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLedgerItemListDto {
  @ApiProperty({
    example: 'Tuition Fee',
    description: 'Name of the ledger item.',
    maxLength: 300,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  itemName?: string;

  @ApiProperty({
    example: 'Student',
    description: 'Category or type of ledger item.',
    maxLength: 300,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  type?: string;

  @ApiPropertyOptional({
    example: 1500.5,
    description: 'Amount associated with the ledger item.',
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  amount?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Display priority. Lower values can be displayed first.',
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  priority?: number;

  @ApiPropertyOptional({
    example: 'Students',
    description: 'Intended audience for this ledger item.',
    default: 'All',
    maxLength: 300,
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  audience?: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Organization ID associated with this item.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizationId?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'Branch ID associated with this item.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;

  @ApiPropertyOptional({
    example: 'Active',
    description: 'Status of the ledger item.',
    default: 'Active',
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  status?: string;

  @ApiPropertyOptional({
    example: 'admin',
    description: 'User who created this ledger item.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  createdBy?: string;
}

export class FilterLedgerItemListDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Page number.',
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    description: 'Number of records per page.',
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 10;

  @ApiPropertyOptional({
    example: 'Tuition',
    description: 'Search by item name or type.',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'Student',
    description: 'Filter by ledger item type.',
  })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({
    example: 'Students',
    description: 'Filter by audience.',
  })
  @IsOptional()
  @IsString()
  audience?: string;

  @ApiPropertyOptional({
    example: 'Active',
    description: 'Filter by status.',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Filter by organization ID.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizationId?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'Filter by branch ID.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;
}
