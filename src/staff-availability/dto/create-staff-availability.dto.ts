import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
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
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  AppointmentTypeEnum,
  ConsultationModeEnum,
  DayOfWeekEnum,
  StaffAvailabilityTypeEnum as T,
  StatusType,
} from 'src/common/enum/enums.enum';

const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const timeMessage = (field: string) => ({
  message: `${field} must be HH:mm (24h)`,
});
const dateMessage = (field: string) => ({
  message: `${field} must be YYYY-MM-DD`,
});

/** Query strings arrive as "true"/"false"; Boolean("false") would be true */
const toBoolean = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class CreateStaffAvailabilityDto {
  @ApiProperty({ example: 3, description: 'Staff ID' })
  @Type(() => Number)
  @IsInt()
  staffId!: number;

  @ApiPropertyOptional({
    example: 7,
    description: 'Shift these hours belong to; hours must fall inside it',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffScheduleId?: number;

  // ---------- When ----------
  @ApiPropertyOptional({ enum: T, example: T.RECURRING, default: T.RECURRING })
  @IsOptional()
  @IsEnum(T)
  availabilityType?: T;

  @ApiPropertyOptional({
    enum: DayOfWeekEnum,
    example: DayOfWeekEnum.MONDAY,
    description: '0 = Sunday … 6 = Saturday. Required for Recurring.',
  })
  @ValidateIf(
    (o: CreateStaffAvailabilityDto) =>
      (o.availabilityType ?? T.RECURRING) === T.RECURRING,
  )
  @Type(() => Number)
  @IsEnum(DayOfWeekEnum)
  dayOfWeek?: DayOfWeekEnum;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Recurring: first date it applies (defaults to today)',
  })
  @IsOptional()
  @Matches(DATE_ONLY, dateMessage('effectiveFrom'))
  @IsDateString()
  effectiveFrom?: string;

  @ApiPropertyOptional({
    example: null,
    description: 'Recurring: last date it applies; omit for open-ended',
  })
  @IsOptional()
  @Matches(DATE_ONLY, dateMessage('effectiveTo'))
  @IsDateString()
  effectiveTo?: string;

  @ApiPropertyOptional({
    example: '2026-12-05',
    description: 'Required for Specific Date',
  })
  @ValidateIf(
    (o: CreateStaffAvailabilityDto) => o.availabilityType === T.SPECIFIC_DATE,
  )
  @Matches(DATE_ONLY, dateMessage('date'))
  @IsDateString()
  date?: string;

  @ApiProperty({ example: '09:00' })
  @Matches(TIME_24H, timeMessage('startTime'))
  startTime!: string;

  @ApiProperty({ example: '12:00' })
  @Matches(TIME_24H, timeMessage('endTime'))
  endTime!: string;

  // ---------- Slots ----------
  @ApiPropertyOptional({ example: 20, default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  @Max(480)
  slotDurationMinutes?: number;

  @ApiPropertyOptional({ example: 5, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  bufferMinutes?: number;

  @ApiPropertyOptional({
    example: 1,
    default: 1,
    description: 'Patients per slot (> 1 for group sessions)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxPerSlot?: number;

  @ApiPropertyOptional({ example: 8, description: 'Cap for the whole session' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxAppointments?: number;

  // ---------- What ----------
  @ApiPropertyOptional({
    enum: AppointmentTypeEnum,
    isArray: true,
    example: [AppointmentTypeEnum.CONSULTATION, AppointmentTypeEnum.FOLLOW_UP],
    description: 'Bookable appointment types; empty or omitted = any',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsEnum(AppointmentTypeEnum, { each: true })
  appointmentTypes?: AppointmentTypeEnum[];

  @ApiPropertyOptional({
    enum: ConsultationModeEnum,
    example: ConsultationModeEnum.IN_PERSON,
  })
  @IsOptional()
  @IsEnum(ConsultationModeEnum)
  consultationMode?: ConsultationModeEnum;

  @ApiPropertyOptional({ example: 'https://meet.example.com/dr-mensah' })
  @IsOptional()
  @IsUrl()
  @MaxLength(500)
  meetingLink?: string;

  @ApiPropertyOptional({ example: 150 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  consultationFee?: number;

  // ---------- Booking rules ----------
  @ApiPropertyOptional({ example: 30, default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  bookingWindowDays?: number;

  @ApiPropertyOptional({ example: 2, default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(720)
  minNoticeHours?: number;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  allowWalkIns?: boolean;

  @ApiPropertyOptional({ example: 'Paediatric consultations only' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  publicNote?: string;

  // ---------- Where ----------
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

  @ApiPropertyOptional({ example: 'Morning clinic' })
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

// ======================= QUERIES =======================

export class FilterStaffAvailabilityDto {
  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffId?: number;

  @ApiPropertyOptional({ example: 7 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffScheduleId?: number;

  @ApiPropertyOptional({ enum: T })
  @IsOptional()
  @IsEnum(T)
  availabilityType?: T;

  @ApiPropertyOptional({ enum: DayOfWeekEnum })
  @IsOptional()
  @Type(() => Number)
  @IsEnum(DayOfWeekEnum)
  dayOfWeek?: DayOfWeekEnum;

  @ApiPropertyOptional({
    enum: AppointmentTypeEnum,
    description: 'Sessions that accept this type',
  })
  @IsOptional()
  @IsEnum(AppointmentTypeEnum)
  appointmentType?: AppointmentTypeEnum;

  @ApiPropertyOptional({ enum: ConsultationModeEnum })
  @IsOptional()
  @IsEnum(ConsultationModeEnum)
  consultationMode?: ConsultationModeEnum;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  allowWalkIns?: boolean;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Applies on or after',
  })
  @IsOptional()
  @Matches(DATE_ONLY, dateMessage('fromDate'))
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Applies on or before',
  })
  @IsOptional()
  @Matches(DATE_ONLY, dateMessage('toDate'))
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({ example: 'Outpatient' })
  @IsOptional()
  @IsString()
  department?: string;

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

/**
 * GET /staff-availability/slots — free appointment slots on a date
 * (sessions minus time off minus booked appointments).
 */
export class AvailableSlotsQueryDto {
  @ApiProperty({ example: '2026-12-02' })
  @IsNotEmpty()
  @Matches(DATE_ONLY, dateMessage('date'))
  @IsDateString()
  date!: string;

  @ApiPropertyOptional({ example: 3, description: 'One staff member only' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffId?: number;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  branchId?: number;

  @ApiPropertyOptional({ example: 'Outpatient' })
  @IsOptional()
  @IsString()
  department?: string;

  @ApiPropertyOptional({ enum: AppointmentTypeEnum })
  @IsOptional()
  @IsEnum(AppointmentTypeEnum)
  appointmentType?: AppointmentTypeEnum;

  @ApiPropertyOptional({ enum: ConsultationModeEnum })
  @IsOptional()
  @IsEnum(ConsultationModeEnum)
  consultationMode?: ConsultationModeEnum;
}
