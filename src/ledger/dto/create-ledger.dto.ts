import {
  IsString,
  IsOptional,
  IsNumber,
  IsInt,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateLedgerItemDto } from 'src/ledger-item/dto/create-ledger-item.dto';
import { Type } from 'class-transformer';
import {
  LedgerTypeEnum,
  TransactionStatusEnum,
} from 'src/common/enum/enums.enum';

export class CreateLedgerDto {
  @ApiPropertyOptional({ example: 'LG-09-2026' })
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional({ example: 'Revenue' })
  @IsString()
  @IsOptional()
  ledgerType?: LedgerTypeEnum;

  @ApiPropertyOptional({ example: 'Student Bill' })
  @IsString()
  @IsOptional()
  ledgerName?: string;

  @ApiPropertyOptional({ example: 'Term 1 school fees for 2026 academic year' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 5000.0 })
  @IsNumber()
  @IsOptional()
  totalAmount?: number;

  @ApiPropertyOptional({ example: 2000.0 })
  @IsNumber()
  @IsOptional()
  balance?: number;

  @ApiPropertyOptional({ example: 3000.0 })
  @IsNumber()
  @IsOptional()
  amountPaid?: number;

  @ApiPropertyOptional({ example: '2026-09-30' })
  @IsOptional()
  @Type(() => Date)
  dueDate?: Date;

  @ApiPropertyOptional({ example: 'Unpaid' })
  @IsString()
  @IsOptional()
  billStatus?: TransactionStatusEnum;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  organizationId?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsInt()
  @IsOptional()
  branchId?: number;

  @ApiPropertyOptional({ example: 'Active' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: 'admin' })
  @IsString()
  @IsOptional()
  createdBy?: string;

  // ⭐ NEW: Ledger Items Array
  @ApiProperty({
    type: [CreateLedgerItemDto],
    example: [
      {
        itemName: 'Books',
        type: 'Expense',
        amount: 200,
        priority: 1,
        ledgerId: 1,
      },
      {
        itemName: 'Uniform',
        type: 'Expense',
        amount: 300,
        priority: 2,
        ledgerId: 1,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateLedgerItemDto)
  ledgerItems?: CreateLedgerItemDto[];
}

export class LedgerSummaryDto {
  @ApiPropertyOptional({
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;
}
