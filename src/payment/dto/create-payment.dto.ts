import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  PaymentMethod,
  PaymentType,
  StatusType,
} from 'src/common/enum/enums.enum';

export class CreatePaymentDto {
  @ApiPropertyOptional({
    example: 'PAY-2026-00001',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  code?: string;

  @ApiProperty({
    example: 15,
    description: 'Ledger ID associated with the payment',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ledgerId?: number;

  @ApiProperty({
    example: 'John Doe',
  })
  @IsString()
  @MaxLength(300)
  payerName?: string;

  @ApiProperty({
    example: 'Payment for property rate invoice',
  })
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({
    example: 'GHS',
  })
  @IsString()
  @MaxLength(10)
  currency?: string;

  @ApiProperty({
    example: 'REC-2026-00001',
  })
  @IsString()
  @MaxLength(100)
  receiptNumber?: string;

  @ApiProperty({
    example: 1500.5,
    description: 'Payment amount',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  amount?: number;

  @ApiProperty({
    example: 'Mobile Money',
    description: 'Cash | Bank | Mobile Money | Card | Cheque | Online',
  })
  @IsString()
  @MaxLength(50)
  @IsEnum(PaymentMethod, {
    message: `Payment method must be one of the following: ${Object.values(
      PaymentMethod,
    ).join(', ')}`,
  })
  paymentMethod?: PaymentMethod;

  @ApiProperty({
    example: 'Full',
    description: 'Full | Partial | Advance',
  })
  @IsString()
  @MaxLength(50)
  paymentType?: PaymentType;

  @ApiProperty({
    example: '2026-09-04T10:30:00.000Z',
  })
  @IsDateString()
  paymentDate?: string;

  @ApiPropertyOptional({
    example: 'MOMO-123456789',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  referenceNumber?: string;

  @ApiPropertyOptional({
    example: 'TXN-987654321',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  transactionId?: string;

  @ApiPropertyOptional({
    example: 'Payment for property rate invoice',
  })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({
    example: 5,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({
    example: 'Completed',
    enum: StatusType,
    default: StatusType.Active,
  })
  @IsOptional()
  @IsString()
  status?: StatusType;

  @ApiPropertyOptional({
    example: '15',
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  createdBy?: string;
}

export class PaymentFilterDto {
  @ApiPropertyOptional({
    example: 'REC-2026',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 15,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ledgerId?: number;

  @ApiPropertyOptional({
    example: 'Mobile Money',
  })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiPropertyOptional({
    example: StatusType.Active,
    enum: StatusType,
  })
  @IsOptional()
  @IsEnum(StatusType, {
    message: `Status must be one of the following: ${Object.values(
      StatusType,
    ).join(', ')}`,
  })
  status?: StatusType;

  @ApiPropertyOptional({
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizationId?: number;

  @ApiPropertyOptional({
    example: 5,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;

  @ApiPropertyOptional({
    example: '2026-09-01',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-09-30',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    example: 20,
    default: 20,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
