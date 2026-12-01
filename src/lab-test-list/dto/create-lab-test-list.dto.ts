import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  LabResultTypeEnum,
  LabSectionEnum,
  SpecimenTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';

/** Query strings arrive as "true"/"false"; Boolean("false") would be true */
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class LabReferenceRangeDto {
  @ApiPropertyOptional({ enum: ['Male', 'Female', 'All'], example: 'Male' })
  @IsOptional()
  @IsIn(['Male', 'Female', 'All'])
  gender?: 'Male' | 'Female' | 'All';

  @ApiPropertyOptional({ example: 18 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  ageMinYears?: number;

  @ApiPropertyOptional({ example: 120 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  ageMaxYears?: number;

  @ApiPropertyOptional({ example: 13.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  min?: number;

  @ApiPropertyOptional({ example: 17.0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  max?: number;

  @ApiPropertyOptional({
    example: null,
    description: 'Free-text range, e.g. "Negative" or "< 200"',
  })
  @IsOptional()
  @IsString()
  text?: string;
}

export class LabTestParameterDto {
  @ApiProperty({ example: 'Haemoglobin' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ example: 'g/dL' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  unit?: string;

  @ApiProperty({ enum: LabResultTypeEnum, example: LabResultTypeEnum.NUMERIC })
  @IsEnum(LabResultTypeEnum)
  resultType!: LabResultTypeEnum;

  @ApiPropertyOptional({
    type: [String],
    example: ['Reactive', 'Non-reactive'],
    description: 'Required when resultType is Options',
  })
  @ValidateIf(
    (p: LabTestParameterDto) => p.resultType === LabResultTypeEnum.OPTIONS,
  )
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  options?: string[];

  @ApiPropertyOptional({ type: [LabReferenceRangeDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LabReferenceRangeDto)
  referenceRanges?: LabReferenceRangeDto[];

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  sortOrder?: number;
}

export class CreateLabTestListDto {
  @ApiPropertyOptional({
    example: 'LAB-000001',
    description: 'Auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({ example: 'Full Blood Count' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({ example: 'FBC' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  shortName?: string;

  @ApiPropertyOptional({
    example: 'Measures red cells, white cells, haemoglobin and platelets',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 4,
    description: 'Category of type "Lab Test"',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({
    enum: LabSectionEnum,
    example: LabSectionEnum.HAEMATOLOGY,
  })
  @IsOptional()
  @IsEnum(LabSectionEnum)
  labSection?: LabSectionEnum;

  @ApiPropertyOptional({
    enum: SpecimenTypeEnum,
    example: SpecimenTypeEnum.WHOLE_BLOOD,
  })
  @IsOptional()
  @IsEnum(SpecimenTypeEnum)
  specimenType?: SpecimenTypeEnum;

  @ApiPropertyOptional({ example: 'EDTA (purple top)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  container?: string;

  @ApiPropertyOptional({ example: '3 mL' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  sampleVolume?: string;

  @ApiPropertyOptional({ example: 'Automated haematology analyser' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  method?: string;

  @ApiPropertyOptional({
    type: [LabTestParameterDto],
    example: [
      {
        name: 'Haemoglobin',
        unit: 'g/dL',
        resultType: 'Numeric',
        referenceRanges: [
          { gender: 'Male', min: 13, max: 17 },
          { gender: 'Female', min: 12, max: 15 },
        ],
        sortOrder: 1,
      },
      {
        name: 'Platelets',
        unit: '×10⁹/L',
        resultType: 'Numeric',
        referenceRanges: [{ gender: 'All', min: 150, max: 400 }],
        sortOrder: 2,
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LabTestParameterDto)
  parameters?: LabTestParameterDto[];

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  requiresFasting?: boolean;

  @ApiPropertyOptional({
    example: null,
    description: 'When fasting is required',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(72)
  fastingHours?: number;

  @ApiPropertyOptional({ example: 'No special preparation needed' })
  @IsOptional()
  @IsString()
  preparationInstructions?: string;

  @ApiPropertyOptional({
    example: 2,
    description: 'Hours from collection to result',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  turnaroundHours?: number;

  @ApiPropertyOptional({ example: 80, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  insuranceCovered?: boolean;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  insurancePrice?: number;

  @ApiPropertyOptional({ example: 0, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({ enum: StatusType, example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 'admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class FilterLabTestListDto {
  @ApiPropertyOptional({
    example: 'blood',
    description: 'Searches code, name, short name and description',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  categoryId?: number;

  @ApiPropertyOptional({ enum: LabSectionEnum })
  @IsOptional()
  @IsEnum(LabSectionEnum)
  labSection?: LabSectionEnum;

  @ApiPropertyOptional({ enum: SpecimenTypeEnum })
  @IsOptional()
  @IsEnum(SpecimenTypeEnum)
  specimenType?: SpecimenTypeEnum;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  requiresFasting?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  insuranceCovered?: boolean;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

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
