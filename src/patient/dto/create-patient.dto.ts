import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import {
  BloodGroupEnum,
  GenotypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { CreatePersonDto } from 'src/person/dto/create-person.dto';

export class CreatePatientDto {
  @ApiPropertyOptional({
    example: 'PAT-000001',
    description: 'Folder number; auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({ type: () => CreatePersonDto })
  @ValidateNested()
  @Type(() => CreatePersonDto)
  person!: CreatePersonDto;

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

  @ApiPropertyOptional({ example: '2026-11-23' })
  @IsOptional()
  @IsDateString()
  registrationDate?: string;

  @ApiPropertyOptional({ example: 'Teacher' })
  @IsOptional()
  @IsString()
  occupation?: string;

  @ApiPropertyOptional({
    enum: BloodGroupEnum,
    example: BloodGroupEnum.O_POSITIVE,
  })
  @IsOptional()
  @IsEnum(BloodGroupEnum)
  bloodGroup?: BloodGroupEnum;

  @ApiPropertyOptional({ enum: GenotypeEnum, example: GenotypeEnum.AA })
  @IsOptional()
  @IsEnum(GenotypeEnum)
  genotype?: GenotypeEnum;

  @ApiPropertyOptional({ example: 172.5, description: 'Height in cm' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  heightCm?: number;

  @ApiPropertyOptional({ example: 68.2, description: 'Weight in kg' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  weightKg?: number;

  @ApiPropertyOptional({ type: [String], example: ['Penicillin', 'Peanuts'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allergies?: string[];

  @ApiPropertyOptional({ type: [String], example: ['Hypertension'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  chronicConditions?: string[];

  @ApiPropertyOptional({ type: [String], example: ['Amlodipine 5mg daily'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  currentMedications?: string[];

  @ApiPropertyOptional({ example: null })
  @IsOptional()
  @IsString()
  disabilities?: string;

  @ApiPropertyOptional({ example: 'NHIS' })
  @IsOptional()
  @IsString()
  insuranceProvider?: string;

  @ApiPropertyOptional({ example: 'NHIS-12345678' })
  @IsOptional()
  @IsString()
  insuranceNumber?: string;

  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  insuranceExpiryDate?: string;

  @ApiPropertyOptional({ example: 'Ama Mensah' })
  @IsOptional()
  @IsString()
  emergencyContactName?: string;

  @ApiPropertyOptional({ example: '+233244000000' })
  @IsOptional()
  @IsString()
  @MaxLength(15)
  emergencyContactPhone?: string;

  @ApiPropertyOptional({ example: 'Spouse' })
  @IsOptional()
  @IsString()
  emergencyContactRelationship?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isDeceased?: boolean;

  @ApiPropertyOptional({ example: null })
  @IsOptional()
  @IsDateString()
  dateOfDeath?: string;

  @ApiPropertyOptional({ example: 'Prefers morning appointments' })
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

/** Patient fields without the nested person — used when the person already exists or is created elsewhere (e.g. user registration). */
export class PatientProfileDto extends OmitType(CreatePatientDto, [
  'person',
] as const) {}

export class FilterPatientDto {
  @ApiPropertyOptional({
    example: 'Mensah',
    description: 'Searches folder no., name, email, phone, insurance number',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: BloodGroupEnum })
  @IsOptional()
  @IsEnum(BloodGroupEnum)
  bloodGroup?: BloodGroupEnum;

  @ApiPropertyOptional({ example: 'Male' })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ example: 'NHIS' })
  @IsOptional()
  @IsString()
  insuranceProvider?: string;

  @ApiPropertyOptional({ enum: StatusType })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: '2026-01-01',
    description: 'Registered on/after',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Registered on/before',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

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
