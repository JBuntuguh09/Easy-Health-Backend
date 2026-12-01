import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString } from 'class-validator';

export class CreatePermissionDto {
  @ApiProperty({ example: 1, description: 'Role ID' })
  @IsInt()
  roleId?: number;

  @ApiProperty({ example: 5, description: 'Permission List ID' })
  @IsInt()
  permissionListId?: number;

  @ApiProperty({ example: 'View Users' })
  @IsString()
  name?: string;

  @ApiProperty({ example: 'Allows viewing users', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 'Users' })
  @IsString()
  componentName?: string;

  @ApiProperty({ example: 'Page' })
  @IsString()
  componentType?: string;

  @ApiProperty({ example: 'users' })
  @IsString()
  componentPath?: string;

  @ApiProperty({ example: 'GET' })
  @IsString()
  crudType?: string;

  @ApiProperty({ example: 'Active', required: false })
  @IsOptional()
  @IsString()
  status?: string;
}

export class BulkPermissionsDto {
  @ApiProperty({ type: [CreatePermissionDto] })
  items?: CreatePermissionDto[];
}
