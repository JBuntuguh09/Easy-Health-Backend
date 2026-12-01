import {
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PeriodType, StatusType } from 'src/common/enum/enums.enum';

export class CreateDataRetirementDto {
  @ApiPropertyOptional({ example: 250, description: 'Total students' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalStudents?: number;

  @ApiPropertyOptional({ example: 18, description: 'Total teachers' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalTeachers?: number;

  @ApiPropertyOptional({ example: 12, description: 'Total staff members' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalStaff?: number;

  @ApiPropertyOptional({ example: 3, description: 'Total contractors' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalContractors?: number;

  @ApiPropertyOptional({ example: 180, description: 'Total guardians' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalGuardians?: number;

  @ApiPropertyOptional({ example: 15, description: 'Total subjects' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalSubjects?: number;

  @ApiPropertyOptional({ example: 6, description: 'Total grades' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalGrades?: number;

  @ApiPropertyOptional({ example: 8, description: 'Total classrooms' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalClassrooms?: number;

  @ApiPropertyOptional({
    example: 12500.5,
    description: 'Total outstanding unpaid bills',
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  totalUnpaidBills?: number;

  @ApiPropertyOptional({
    example: 8500,
    description: 'Total payments received',
    minimum: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  totalPayments?: number;

  @ApiPropertyOptional({
    example: 220,
    description: 'Total attendance records or attendance count',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  totalAttendance?: number;

  @ApiProperty({
    enum: PeriodType,
    example: PeriodType.Monthly,
    description: 'Retirement period type',
  })
  @IsEnum(PeriodType)
  retiremenType?: PeriodType;

  @ApiPropertyOptional({ example: 1, description: 'Organization ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizationId?: number;

  @ApiPropertyOptional({ example: 12, description: 'Branch ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;

  @ApiPropertyOptional({
    enum: StatusType,
    example: StatusType.Active,
    description: 'Retirement record status',
  })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: 'admin',
    maxLength: 45,
    description: 'User who created the record',
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  createdBy?: string;
}

export class FilterDataRetirementDto {
  @ApiPropertyOptional({
    example: 12,
    description: 'Filter records by branch ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Filter records by organization ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizationId?: number;

  @ApiPropertyOptional({
    enum: PeriodType,
    example: PeriodType.Monthly,
    description: 'Filter by retirement period type',
  })
  @IsOptional()
  @IsEnum(PeriodType)
  retiremenType?: PeriodType;

  @ApiPropertyOptional({
    enum: StatusType,
    example: StatusType.Active,
    description: 'Filter by record status',
  })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
    minimum: 1,
    description: 'Page number',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    default: 10,
    minimum: 1,
    maximum: 100,
    description: 'Number of records per page',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
