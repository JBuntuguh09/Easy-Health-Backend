import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  DayOfWeekEnum,
  ShiftTypeEnum,
  StaffScheduleTypeEnum as T,
  StatusType,
  TimeOffTypeEnum,
} from 'src/common/enum/enums.enum';

const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const timeMessage = (field: string) => ({
  message: `${field} must be HH:mm (24h)`,
});
const dateMessage = (field: string) => ({
  message: `${field} must be YYYY-MM-DD`,
});

export class CreateStaffScheduleDto {
  @ApiProperty({ example: 3, description: 'Staff ID' })
  @Type(() => Number)
  @IsInt()
  staffId!: number;

  @ApiPropertyOptional({ enum: T, example: T.RECURRING, default: T.RECURRING })
  @IsOptional()
  @IsEnum(T)
  scheduleType?: T;

  @ApiPropertyOptional({ enum: ShiftTypeEnum, example: ShiftTypeEnum.MORNING })
  @IsOptional()
  @IsEnum(ShiftTypeEnum)
  shiftType?: ShiftTypeEnum;

  // ---------- Recurring ----------
  @ApiPropertyOptional({
    enum: DayOfWeekEnum,
    example: DayOfWeekEnum.MONDAY,
    description: '0 = Sunday … 6 = Saturday. Required for Recurring.',
  })
  @ValidateIf(
    (o: CreateStaffScheduleDto) =>
      (o.scheduleType ?? T.RECURRING) === T.RECURRING,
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

  // ---------- One-off / time off ----------
  @ApiPropertyOptional({
    example: '2026-12-24',
    description:
      'One-Off: shift date. Time Off: first day off. Required for both.',
  })
  @ValidateIf(
    (o: CreateStaffScheduleDto) =>
      o.scheduleType === T.ONE_OFF || o.scheduleType === T.TIME_OFF,
  )
  @Matches(DATE_ONLY, dateMessage('date'))
  @IsDateString()
  date?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Time Off: last day off (inclusive); defaults to date',
  })
  @IsOptional()
  @Matches(DATE_ONLY, dateMessage('endDate'))
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    enum: TimeOffTypeEnum,
    example: TimeOffTypeEnum.ANNUAL_LEAVE,
    description: 'Required for Time Off',
  })
  @ValidateIf((o: CreateStaffScheduleDto) => o.scheduleType === T.TIME_OFF)
  @IsEnum(TimeOffTypeEnum)
  timeOffType?: TimeOffTypeEnum;

  @ApiPropertyOptional({ example: 'Christmas break' })
  @IsOptional()
  @IsString()
  timeOffReason?: string;

  // ---------- Hours ----------
  @ApiPropertyOptional({
    example: '08:00',
    description:
      'Required for Recurring and One-Off; omit on Time Off for a whole day',
  })
  @ValidateIf(
    (o: CreateStaffScheduleDto) =>
      o.scheduleType !== T.TIME_OFF || o.startTime !== undefined,
  )
  @Matches(TIME_24H, timeMessage('startTime'))
  startTime?: string;

  @ApiPropertyOptional({
    example: '16:00',
    description: 'Earlier than startTime = ends the next day (night shift)',
  })
  @ValidateIf(
    (o: CreateStaffScheduleDto) =>
      o.scheduleType !== T.TIME_OFF || o.endTime !== undefined,
  )
  @Matches(TIME_24H, timeMessage('endTime'))
  endTime?: string;

  @ApiPropertyOptional({ example: '12:00' })
  @IsOptional()
  @Matches(TIME_24H, timeMessage('breakStart'))
  breakStart?: string;

  @ApiPropertyOptional({ example: '13:00' })
  @ValidateIf(
    (o: CreateStaffScheduleDto) =>
      o.breakStart !== undefined || o.breakEnd !== undefined,
  )
  @Matches(TIME_24H, timeMessage('breakEnd'))
  breakEnd?: string;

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

  @ApiPropertyOptional({ example: 'Covers paediatrics on alternate weeks' })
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

// ======================= WEEKLY ROTA =======================

export class WeeklyShiftDto {
  @ApiProperty({ enum: DayOfWeekEnum, example: DayOfWeekEnum.MONDAY })
  @Type(() => Number)
  @IsEnum(DayOfWeekEnum)
  dayOfWeek!: DayOfWeekEnum;

  @ApiProperty({ example: '08:00' })
  @Matches(TIME_24H, timeMessage('startTime'))
  startTime!: string;

  @ApiProperty({ example: '16:00' })
  @Matches(TIME_24H, timeMessage('endTime'))
  endTime!: string;

  @ApiPropertyOptional({ enum: ShiftTypeEnum })
  @IsOptional()
  @IsEnum(ShiftTypeEnum)
  shiftType?: ShiftTypeEnum;

  @ApiPropertyOptional({ example: '12:00' })
  @IsOptional()
  @Matches(TIME_24H, timeMessage('breakStart'))
  breakStart?: string;

  @ApiPropertyOptional({ example: '13:00' })
  @ValidateIf(
    (o: WeeklyShiftDto) =>
      o.breakStart !== undefined || o.breakEnd !== undefined,
  )
  @Matches(TIME_24H, timeMessage('breakEnd'))
  breakEnd?: string;
}

/**
 * POST /staff-schedule/weekly — sets a staff member's whole weekly rota in
 * one go (one Recurring schedule per shift). Shared fields apply to all.
 */
export class CreateWeeklyScheduleDto extends OmitType(CreateStaffScheduleDto, [
  'scheduleType',
  'shiftType',
  'dayOfWeek',
  'startTime',
  'endTime',
  'breakStart',
  'breakEnd',
  'date',
  'endDate',
  'timeOffType',
  'timeOffReason',
] as const) {
  @ApiProperty({
    type: [WeeklyShiftDto],
    example: [
      {
        dayOfWeek: 1,
        startTime: '08:00',
        endTime: '16:00',
        breakStart: '12:00',
        breakEnd: '13:00',
      },
      { dayOfWeek: 3, startTime: '08:00', endTime: '16:00' },
      {
        dayOfWeek: 5,
        startTime: '20:00',
        endTime: '08:00',
        shiftType: 'Night',
      },
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => WeeklyShiftDto)
  shifts!: WeeklyShiftDto[];

  @ApiPropertyOptional({
    example: true,
    default: false,
    description:
      'End the staff member’s existing open recurring schedules the day before effectiveFrom',
  })
  @IsOptional()
  @IsBoolean()
  replaceExisting?: boolean;
}

// ======================= QUERIES =======================

export class FilterStaffScheduleDto {
  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  staffId?: number;

  @ApiPropertyOptional({ enum: T })
  @IsOptional()
  @IsEnum(T)
  scheduleType?: T;

  @ApiPropertyOptional({ enum: ShiftTypeEnum })
  @IsOptional()
  @IsEnum(ShiftTypeEnum)
  shiftType?: ShiftTypeEnum;

  @ApiPropertyOptional({ enum: DayOfWeekEnum })
  @IsOptional()
  @Type(() => Number)
  @IsEnum(DayOfWeekEnum)
  dayOfWeek?: DayOfWeekEnum;

  @ApiPropertyOptional({ enum: TimeOffTypeEnum })
  @IsOptional()
  @IsEnum(TimeOffTypeEnum)
  timeOffType?: TimeOffTypeEnum;

  @ApiPropertyOptional({
    example: '2026-12-01',
    description: 'Schedules that apply on or after this date',
  })
  @IsOptional()
  @Matches(DATE_ONLY, dateMessage('fromDate'))
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    example: '2026-12-31',
    description: 'Schedules that apply on or before this date',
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

/** GET /staff-schedule/roster — who is on duty (and who is off) on a date. */
export class RosterQueryDto {
  @ApiProperty({ example: '2026-12-02' })
  @Matches(DATE_ONLY, dateMessage('date'))
  @IsDateString()
  date!: string;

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

  @ApiPropertyOptional({ example: 'Outpatient' })
  @IsOptional()
  @IsString()
  department?: string;
}
