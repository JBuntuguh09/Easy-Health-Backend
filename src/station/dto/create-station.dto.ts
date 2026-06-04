import {
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  IsEmail,
} from 'class-validator';
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { StationType } from '../entities/station.entity';

export class CreateStationDto {
  @ApiProperty({
    example: 'Shell Ghana',
    description: 'Name of the station',
  })
  @IsString()
  name?: string;

  @ApiProperty({
    example: StationType.FUEL,
    enum: StationType,
    description: 'Type of station',
  })
  @IsEnum(StationType)
  type?: StationType;

  @ApiPropertyOptional({
    example:
      'https://example.com/logo.png',
    description: 'Station logo URL',
  })
  @IsOptional()
  @IsString()
  logo?: string;

  @ApiPropertyOptional({
    example: 'https://shell.com',
    description: 'Official website',
  })
  @IsOptional()
  @IsUrl()
  website?: string;

  @ApiPropertyOptional({
    example: 'support@shell.com',
    description: 'Support email address',
  })
  @IsOptional()
  @IsEmail()
  supportEmail?: string;

  @ApiPropertyOptional({
    example: '+233540000000',
    description: 'Support phone number',
  })
  @IsOptional()
  @IsString()
  supportPhone?: string;

  @ApiPropertyOptional({
    example: 'Active',
    description: 'Status of station',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    example: 'admin',
    description: 'User who created record',
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({
    example: 'admin',
    description: 'User who last updated record',
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}