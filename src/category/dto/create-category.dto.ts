import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsHexColor,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { CategoryTypeEnum, StatusType } from 'src/common/enum/enums.enum';

export class CreateCategoryDto {
  @ApiPropertyOptional({
    example: 'CAT-000001',
    description: 'Auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({ example: 'Antibiotics' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ example: 'Drugs that treat bacterial infections' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    enum: CategoryTypeEnum,
    example: CategoryTypeEnum.DRUG,
    description: 'Sub-categories inherit their parent’s type when omitted',
  })
  @IsOptional()
  @IsEnum(CategoryTypeEnum)
  categoryType?: CategoryTypeEnum;

  @ApiPropertyOptional({
    example: null,
    description: 'Parent category ID for a sub-category',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parentId?: number;

  @ApiPropertyOptional({ example: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ example: '#2E86DE' })
  @IsOptional()
  @IsHexColor()
  @MaxLength(7)
  color?: string;

  @ApiPropertyOptional({ example: 'pill' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  icon?: string;

  @ApiPropertyOptional({
    example: 1,
    description: 'Omit for a global category shared by all organizations',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({ enum: StatusType, example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 'admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class FilterCategoryDto {
  @ApiPropertyOptional({
    example: 'anti',
    description: 'Searches code, name and description',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: CategoryTypeEnum })
  @IsOptional()
  @IsEnum(CategoryTypeEnum)
  categoryType?: CategoryTypeEnum;

  @ApiPropertyOptional({
    example: 3,
    description: 'Only direct children of this category',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parentId?: number;

  @ApiPropertyOptional({
    example: true,
    description: 'Only top-level categories (no parent)',
  })
  @IsOptional()
  // Query strings arrive as "true"/"false"; Boolean("false") would be true
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  rootOnly?: boolean;

  @ApiPropertyOptional({
    example: 1,
    description: 'Returns this organization’s categories plus global ones',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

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
