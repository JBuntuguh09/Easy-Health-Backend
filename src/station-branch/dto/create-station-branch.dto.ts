import {
  IsBoolean,
  IsEmail,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

export class CreateStationBranchDto {
  @ApiProperty({
    example: 1,
    description: 'Station ID this branch belongs to',
  })
  @IsNumber()
  stationId?: number;

  @ApiProperty({
    example: 'Shell East Legon',
    description: 'Branch name',
  })
  @IsString()
  branchName?: string;

  @ApiProperty({
    example: 'Boundary Road, East Legon',
  })
  @IsString()
  address?: string;

  @ApiProperty({
    example: 'Accra',
  })
  @IsString()
  city?: string;

  @ApiProperty({
    example: 'Greater Accra',
  })
  @IsString()
  region?: string;

  @ApiProperty({
    example: 'Ghana',
  })
  @IsString()
  country?: string;

  @ApiPropertyOptional({
    example: 5.6402,
    description: 'Latitude coordinate',
  })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({
    example: -0.1547,
    description: 'Longitude coordinate',
  })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({
    example: '+233240000000',
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({
    example: 'eastlegon@shell.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    example: '6:00 AM - 10:00 PM',
  })
  @IsOptional()
  @IsString()
  openingHours?: string;

  @ApiPropertyOptional({
    example: 'ATM, Car Wash, Convenience Store',
  })
  @IsOptional()
  @IsString()
  amenities?: string;

  @ApiPropertyOptional({
    example: 'John Doe',
  })
  @IsOptional()
  @IsString()
  managerName?: string;

  @ApiPropertyOptional({
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  hasSuper?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  hasDiesel?: boolean;

  @ApiPropertyOptional({
    example: false,
  })
  @IsOptional()
  @IsBoolean()
  hasGas?: boolean;

  @ApiPropertyOptional({
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  hasElectricCharging?: boolean;

  @ApiPropertyOptional({
    example: 6,
    description: 'Number of EV charging points',
  })
  @IsOptional()
  @IsNumber()
  numberOfChargingPoints?: number;

  @ApiPropertyOptional({
    example: 120,
    description: 'Charging power in kW',
  })
  @IsOptional()
  @IsNumber()
  chargingPowerKw?: number;

  @ApiPropertyOptional({
    example: 'Petrol,Diesel,Premium',
  })
  @IsOptional()
  @IsString()
  fuelTypes?: string;

  @ApiPropertyOptional({
    example: 14.99,
  })
  @IsOptional()
  @IsNumber()
  superPrice?: number;

  @ApiPropertyOptional({
    example: 13.49,
  })
  @IsOptional()
  @IsNumber()
  gasPrice?: number;

  @ApiPropertyOptional({
    example: 13.49,
  })
  @IsOptional()
  @IsNumber()
  dieselPrice?: number;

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

  @ApiPropertyOptional({
    example: 'admin',
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}


import {
  IsLatitude,
  IsLongitude,
  IsIn,
  IsInt,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class NearbyFuelDto {
  @ApiPropertyOptional({
    example: 5.6402,
    description: 'Latitude coordinate',
  })
  @Type(() => Number)
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({
    example: -0.1547,
    description: 'Longitude coordinate',
  })
  @Type(() => Number)
  @IsLongitude()
  longitude?: number;

  @ApiPropertyOptional({
    example: 'petrol',
    description: 'Fuel type to filter by (petrol, diesel, gas, super)',
  })
  @IsIn(['petrol', 'diesel', 'gas', 'super'])
  type?: string;

  @ApiPropertyOptional({
    example: 10,
    description: 'Number of results to return',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}