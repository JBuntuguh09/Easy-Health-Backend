import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  AppointmentPriorityEnum,
  AppointmentStatusEnum,
  AppointmentTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';

export class CreateAppointmentDto {
  @ApiPropertyOptional({
    example: 'APT-000001',
    description: 'Auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({ example: 1, description: 'Patient ID' })
  @Type(() => Number)
  @IsInt()
  patientId!: number;

  @ApiPropertyOptional({ example: 3, description: 'Attending staff ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffId?: number;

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

  @ApiPropertyOptional({ example: 'Outpatient' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  department?: string;

  @ApiPropertyOptional({ example: 'Consulting Room 4' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  room?: string;

  @ApiProperty({ example: '2026-12-02T09:30:00Z' })
  @IsDateString()
  startTime!: string;

  @ApiPropertyOptional({
    example: '2026-12-02T10:00:00Z',
    description: 'Defaults to startTime + durationMinutes',
  })
  @IsOptional()
  @IsDateString()
  endTime?: string;

  @ApiPropertyOptional({ example: 30, default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(24 * 60)
  durationMinutes?: number;

  @ApiPropertyOptional({
    enum: AppointmentTypeEnum,
    example: AppointmentTypeEnum.CONSULTATION,
  })
  @IsOptional()
  @IsEnum(AppointmentTypeEnum)
  appointmentType?: AppointmentTypeEnum;

  @ApiPropertyOptional({
    enum: AppointmentPriorityEnum,
    example: AppointmentPriorityEnum.NORMAL,
  })
  @IsOptional()
  @IsEnum(AppointmentPriorityEnum)
  priority?: AppointmentPriorityEnum;

  @ApiPropertyOptional({
    enum: AppointmentStatusEnum,
    example: AppointmentStatusEnum.SCHEDULED,
  })
  @IsOptional()
  @IsEnum(AppointmentStatusEnum)
  appointmentStatus?: AppointmentStatusEnum;

  @ApiPropertyOptional({ example: 'Persistent headache for 3 days' })
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiPropertyOptional({ example: 'Headache, mild fever' })
  @IsOptional()
  @IsString()
  symptoms?: string;

  @ApiPropertyOptional({ example: 'Bring previous lab results' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isVirtual?: boolean;

  @ApiPropertyOptional({ example: 'https://meet.example.com/abc-defg-hij' })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  meetingLink?: string;

  @ApiPropertyOptional({ enum: StatusType, example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 'admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

/** PATCH /appointment/:id/status */
export class UpdateAppointmentStatusDto {
  @ApiProperty({
    enum: AppointmentStatusEnum,
    example: AppointmentStatusEnum.CHECKED_IN,
  })
  @IsEnum(AppointmentStatusEnum)
  appointmentStatus!: AppointmentStatusEnum;

  @ApiPropertyOptional({ example: 'Patient arrived 10 minutes early' })
  @IsOptional()
  @IsString()
  notes?: string;
}

/** PATCH /appointment/:id/cancel */
export class CancelAppointmentDto {
  @ApiProperty({ example: 'Patient travelling' })
  @IsString()
  @IsNotEmpty()
  cancellationReason!: string;
}

/** POST /appointment/:id/reschedule — creates a new appointment linked to the old one */
export class RescheduleAppointmentDto {
  @ApiProperty({ example: '2026-12-05T11:00:00Z' })
  @IsDateString()
  startTime!: string;

  @ApiPropertyOptional({ example: '2026-12-05T11:30:00Z' })
  @IsOptional()
  @IsDateString()
  endTime?: string;

  @ApiPropertyOptional({
    example: 4,
    description: 'Change the attending staff',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffId?: number;

  @ApiPropertyOptional({ example: 'Doctor unavailable on original date' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class FilterAppointmentDto {
  @ApiPropertyOptional({
    example: 'Mensah',
    description: 'Searches code, reason, patient name / folder no., staff name',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  patientId?: number;

  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffId?: number;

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

  @ApiPropertyOptional({ example: 'Outpatient' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ enum: AppointmentStatusEnum })
  @IsOptional()
  @IsEnum(AppointmentStatusEnum)
  appointmentStatus?: AppointmentStatusEnum;

  @ApiPropertyOptional({ enum: AppointmentTypeEnum })
  @IsOptional()
  @IsEnum(AppointmentTypeEnum)
  appointmentType?: AppointmentTypeEnum;

  @ApiPropertyOptional({ enum: AppointmentPriorityEnum })
  @IsOptional()
  @IsEnum(AppointmentPriorityEnum)
  priority?: AppointmentPriorityEnum;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  // Query strings arrive as "true"/"false"; Boolean("false") would be true
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isVirtual?: boolean;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Appointments starting on/after this date',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Appointments starting on/before this date',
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
