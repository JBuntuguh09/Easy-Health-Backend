import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { BranchTypeEnum, StatusType } from 'src/common/enum/enums.enum';

const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateBranchDto {
  @ApiPropertyOptional({
    example: 'BRN-000001',
    description: 'Auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({ example: 'East Legon Clinic' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  name!: string;

  @ApiPropertyOptional({ example: 'Outpatient and maternity services' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: BranchTypeEnum, example: BranchTypeEnum.CLINIC })
  @IsOptional()
  @IsEnum(BranchTypeEnum)
  branchType?: BranchTypeEnum;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isHeadOffice?: boolean;

  @ApiProperty({
    example: 1,
    description: 'Organization this branch belongs to',
  })
  @Type(() => Number)
  @IsInt()
  organizationId!: number;

  @ApiPropertyOptional({ example: 'eastlegon@easyhealth.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+233302123456' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  phoneNumber?: string;

  @ApiPropertyOptional({ example: '+233241234567' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  phoneNumber2?: string;

  @ApiPropertyOptional({ example: '12 Lagos Avenue, East Legon' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: 'Accra' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'Greater Accra' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({ example: 'Ghana' })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({ example: 'GA-345-6789' })
  @IsOptional()
  @IsString()
  digitalAddress?: string;

  @ApiPropertyOptional({ example: 'Opposite A&C Mall' })
  @IsOptional()
  @IsString()
  nearestLandmark?: string;

  @ApiPropertyOptional({ example: 5.6363 })
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({ example: -0.1617 })
  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  longitude?: number;

  @ApiPropertyOptional({ example: 'HeFRA/GA/2026/0123' })
  @IsOptional()
  @IsString()
  licenseNumber?: string;

  @ApiPropertyOptional({ example: '2027-12-31' })
  @IsOptional()
  @IsDateString()
  licenseExpiryDate?: string;

  @ApiPropertyOptional({ example: '08:00', description: '24h HH:mm' })
  @IsOptional()
  @Matches(TIME_24H, { message: 'openingTime must be HH:mm (24h)' })
  openingTime?: string;

  @ApiPropertyOptional({ example: '20:00', description: '24h HH:mm' })
  @IsOptional()
  @Matches(TIME_24H, { message: 'closingTime must be HH:mm (24h)' })
  closingTime?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  is24Hours?: boolean;

  @ApiPropertyOptional({ example: 40 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bedCapacity?: number;

  @ApiPropertyOptional({ enum: StatusType, example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 'admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class FilterBranchDto {
  @ApiPropertyOptional({
    example: 'Legon',
    description: 'Searches code, name, city, region, email, phone',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({ enum: BranchTypeEnum })
  @IsOptional()
  @IsEnum(BranchTypeEnum)
  branchType?: BranchTypeEnum;

  @ApiPropertyOptional({ example: 'Accra' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'Greater Accra' })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({ enum: StatusType })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: 1,
    description:
      'Pagination applies only when both page and limit are supplied.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;
}
