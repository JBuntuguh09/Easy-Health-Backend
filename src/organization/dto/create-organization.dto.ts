import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateOrganizationDto {
  @ApiPropertyOptional({
    example: 'Acme Corporation',
    description: 'Name of the organization',
    maxLength: 300,
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(300)
  name?: string;

  @ApiPropertyOptional({
    example:
      'A global company specializing in logistics and supply chain solutions.',
    description: 'Optional description of the organization',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'Active',
    description: 'Status of the organization',
    maxLength: 45,
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  status?: string;

  @ApiPropertyOptional({
    example: 'admin_user',
    description: 'User who created the organization',
    maxLength: 45,
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  createdBy?: string;
}
