import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export enum CrudTypeEnum {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

export enum ComponentTypeEnum {
  PAGE = 'Page',
  COMPONENT = 'Component',
  MODULE = 'Module',
  API = 'API',
}

export class CreatePermissionsListDto {
  @ApiProperty({
    example: 'View Properties',
    description: 'Permission display name',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    example: 'Allows user to view property list',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'Property',
    default: 'Home',
  })
  @IsOptional()
  @IsString()
  componentName?: string;

  @ApiPropertyOptional({
    example: 'Page',
    enum: ComponentTypeEnum,
  })
  @IsOptional()
  @IsEnum(ComponentTypeEnum)
  componentType?: ComponentTypeEnum;

  @ApiPropertyOptional({
    example: '/properties',
  })
  @IsOptional()
  @IsString()
  componentPath?: string;

  @ApiPropertyOptional({
    example: 'GET',
    enum: CrudTypeEnum,
  })
  @IsOptional()
  @IsEnum(CrudTypeEnum)
  crudType?: CrudTypeEnum;

  @ApiProperty({
    example: 1,
    description: 'Branch ID this permission belongs to',
  })
  @IsNumber()
  branchId?: number;

  @ApiPropertyOptional({
    example: 'Active',
    default: 'Active',
  })
  @IsOptional()
  @IsString()
  status?: string;
}

export class PermissionsListQueryDto {
  @ApiPropertyOptional({
    example: 'Active',
    description: 'Filter by permission status',
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({
    example: 'Page',
    description: 'Filter by component type',
  })
  @IsOptional()
  @IsString()
  componentType?: string;

  @ApiPropertyOptional({
    example: 'Property',
    description: 'Filter by component name',
  })
  @IsOptional()
  @IsString()
  componentName?: string;

  @ApiPropertyOptional({
    example: 9,
    description: 'Filter permissions by branch ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Filter permissions by station ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  stationId?: number;
}

export class PermissionItemDto {
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  componentName?: string;

  @IsString()
  componentType?: string;

  @IsString()
  componentPath?: string;

  @IsString()
  crudType?: string;

  @IsString()
  status?: string = 'Active';
}

export class BulkPermissionDto {
  @IsArray()
  permissions?: PermissionItemDto[];
}
