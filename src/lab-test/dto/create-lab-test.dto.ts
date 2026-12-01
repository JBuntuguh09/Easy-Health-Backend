import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  LabResultFlagEnum,
  LabTestPriorityEnum,
  LabTestStatusEnum,
  StatusType,
  TransactionStatusEnum,
} from 'src/common/enum/enums.enum';

/** Query strings arrive as "true"/"false"; Boolean("false") would be true */
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

// ======================= ORDER =======================

/** One catalogue test on the order. */
export class LabTestItemInputDto {
  @ApiProperty({ example: 5, description: 'Test from the lab catalogue' })
  @Type(() => Number)
  @IsInt()
  labTestListId!: number;

  @ApiPropertyOptional({
    example: null,
    description: 'Override the catalogue / insurance price for this test',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  price?: number;
}

export class CreateLabTestDto {
  @ApiPropertyOptional({
    example: 'LBT-000001',
    description: 'Lab order number; auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({ example: 1, description: 'Patient ID' })
  @Type(() => Number)
  @IsInt()
  patientId!: number;

  @ApiProperty({
    type: [LabTestItemInputDto],
    example: [{ labTestListId: 5 }, { labTestListId: 8, price: 40 }],
    description: 'Catalogue tests on this order (at least one, no repeats)',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((t: LabTestItemInputDto) => t.labTestListId, {
    message: 'Each catalogue test can appear only once',
  })
  @ValidateNested({ each: true })
  @Type(() => LabTestItemInputDto)
  tests!: LabTestItemInputDto[];

  @ApiPropertyOptional({
    example: 12,
    description: 'Visit the test was ordered in',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  appointmentId?: number;

  @ApiPropertyOptional({
    example: 3,
    description: 'Requesting clinician (staff ID)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  orderedById?: number;

  @ApiPropertyOptional({
    enum: LabTestPriorityEnum,
    example: LabTestPriorityEnum.ROUTINE,
  })
  @IsOptional()
  @IsEnum(LabTestPriorityEnum)
  priority?: LabTestPriorityEnum;

  @ApiPropertyOptional({ example: 'Fatigue and pallor for 2 weeks' })
  @IsOptional()
  @IsString()
  clinicalNotes?: string;

  @ApiPropertyOptional({ example: 'Anaemia' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  provisionalDiagnosis?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  fastingConfirmed?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Bill each covered test at its catalogue insurance price',
  })
  @IsOptional()
  @IsBoolean()
  insuranceApplied?: boolean;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Derived from the branch when a branchId is given',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({ example: 'Patient on iron supplements' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ enum: StatusType, example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 'admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

// ======================= SAMPLE =======================

/** PATCH /lab-test/:id/collect */
export class CollectSampleDto {
  @ApiPropertyOptional({
    example: 'SMP-2026-004512',
    description: 'Barcode / label',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sampleId?: string;

  @ApiPropertyOptional({ example: 7, description: 'Phlebotomist (staff ID)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  collectedById?: number;

  @ApiPropertyOptional({
    example: '2026-11-28T09:15:00Z',
    description: 'Defaults to now',
  })
  @IsOptional()
  @IsDateString()
  collectedAt?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  fastingConfirmed?: boolean;

  @ApiPropertyOptional({ example: 'Left arm, single attempt' })
  @IsOptional()
  @IsString()
  notes?: string;
}

/** PATCH /lab-test/:id/receive */
export class ReceiveSampleDto {
  @ApiPropertyOptional({
    example: '2026-11-28T09:40:00Z',
    description: 'Defaults to now',
  })
  @IsOptional()
  @IsDateString()
  receivedAt?: string;
}

/** PATCH /lab-test/:id/reject-sample */
export class RejectSampleDto {
  @ApiProperty({ example: 'Sample haemolysed' })
  @IsString()
  @IsNotEmpty()
  rejectionReason!: string;
}

// ======================= RESULTS =======================

export class LabResultEntryDto {
  @ApiPropertyOptional({
    example: 5,
    description:
      'Catalogue test the result belongs to. Needed only when the parameter name is on more than one test in the order',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  labTestListId?: number;

  @ApiProperty({
    example: 'Haemoglobin',
    description: 'Must match a parameter of the catalogue test',
  })
  @IsString()
  @IsNotEmpty()
  parameterName!: string;

  @ApiProperty({
    example: '10.8',
    description: 'Numbers are accepted and stored as text',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'number' ? String(value) : value,
  )
  @IsString()
  @IsNotEmpty()
  value!: string;

  @ApiPropertyOptional({
    enum: LabResultFlagEnum,
    description: 'Override the automatic flag',
  })
  @IsOptional()
  @IsEnum(LabResultFlagEnum)
  flag?: LabResultFlagEnum;

  @ApiPropertyOptional({ example: 'Repeat confirmed' })
  @IsOptional()
  @IsString()
  comment?: string;
}

/** PATCH /lab-test/:id/results */
export class RecordResultsDto {
  @ApiProperty({
    type: [LabResultEntryDto],
    example: [
      { parameterName: 'Haemoglobin', value: '10.8' },
      { parameterName: 'Platelets', value: 250 },
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => LabResultEntryDto)
  results!: LabResultEntryDto[];

  @ApiPropertyOptional({ example: 'Mild microcytic anaemia' })
  @IsOptional()
  @IsString()
  resultComment?: string;

  @ApiPropertyOptional({ example: 9, description: 'Lab scientist (staff ID)' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  performedById?: number;

  @ApiPropertyOptional({
    example: true,
    default: false,
    description:
      'Mark the order Completed; every test must then have all its results',
  })
  @IsOptional()
  @IsBoolean()
  complete?: boolean;
}

/** PATCH /lab-test/:id/verify */
export class VerifyLabTestDto {
  @ApiPropertyOptional({
    example: 10,
    description: 'Verifying scientist / pathologist (staff ID)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  verifiedById?: number;

  @ApiPropertyOptional({ example: 'Results reviewed and released' })
  @IsOptional()
  @IsString()
  resultComment?: string;
}

/** PATCH /lab-test/:id/cancel */
export class CancelLabTestDto {
  @ApiProperty({ example: 'Ordered in error' })
  @IsString()
  @IsNotEmpty()
  cancellationReason!: string;
}

// ======================= FILTER =======================

export class FilterLabTestDto {
  @ApiPropertyOptional({
    example: 'FBC',
    description:
      'Searches order no., sample ID, test name/code, patient name / folder no.',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  patientId?: number;

  @ApiPropertyOptional({
    example: 5,
    description: 'Orders that include this catalogue test',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  labTestListId?: number;

  @ApiPropertyOptional({ example: 12 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  appointmentId?: number;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  orderedById?: number;

  @ApiPropertyOptional({ enum: LabTestStatusEnum })
  @IsOptional()
  @IsEnum(LabTestStatusEnum)
  labTestStatus?: LabTestStatusEnum;

  @ApiPropertyOptional({ enum: LabTestPriorityEnum })
  @IsOptional()
  @IsEnum(LabTestPriorityEnum)
  priority?: LabTestPriorityEnum;

  @ApiPropertyOptional({ enum: TransactionStatusEnum })
  @IsOptional()
  @IsEnum(TransactionStatusEnum)
  billStatus?: TransactionStatusEnum;

  @ApiPropertyOptional({
    example: true,
    description: 'Only tests with critical results',
  })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  hasCriticalResult?: boolean;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  organizationId?: number;

  @ApiPropertyOptional({
    example: '2026-11-01',
    description: 'Ordered on/after',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-11-30',
    description: 'Ordered on/before (whole day)',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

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
