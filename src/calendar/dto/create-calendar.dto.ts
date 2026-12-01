import { Type } from 'class-transformer';

import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { CalendarEventType, StatusType } from 'src/common/enum/enums.enum';

export class CreateCalendarDto {
  @ApiProperty({
    example: 'Mid-Term Examination',
    description: 'Title of the calendar event',
    maxLength: 300,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title?: string;

  @ApiPropertyOptional({
    example: 'Mid-term examinations for all JHS students.',
    description: 'Detailed description of the event',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({
    example: '2026-09-15',
    description: 'Date on which the event will take place',
  })
  @IsDateString()
  eventDate?: string;

  @ApiPropertyOptional({
    example: '08:00:00',
    description: 'Event start time',
  })
  @IsOptional()
  @IsString()
  startTime?: string;

  @ApiPropertyOptional({
    example: '12:00:00',
    description: 'Event end time',
  })
  @IsOptional()
  @IsString()
  endTime?: string;

  @ApiPropertyOptional({
    example: 'School Examination Hall',
    description: 'Location where the event will take place',
    maxLength: 300,
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  location?: string;

  @ApiPropertyOptional({
    enum: CalendarEventType,
    example: CalendarEventType.EXAM,
    description: 'Type of calendar event',
  })
  @IsOptional()
  @IsEnum(CalendarEventType)
  eventType?: CalendarEventType;

  @ApiPropertyOptional({
    example: 2,
    description: 'ID of the academic term associated with the event',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  termId?: number;

  @ApiPropertyOptional({
    example: 'Active',
    description: 'Status of the calendar event',
  })
  @IsOptional()
  @IsString()
  @MaxLength(45)
  status?: string;
}

export class CalendarFilterDto {
  @ApiPropertyOptional({
    example: 'examination',
    description: 'Search by title, description, or location',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    enum: CalendarEventType,
    example: CalendarEventType.EXAM,
    description: 'Filter by calendar event type',
  })
  @IsOptional()
  @IsEnum(CalendarEventType)
  eventType?: CalendarEventType;

  @ApiPropertyOptional({
    example: 2,
    description: 'Filter events by academic term ID',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  termId?: number;

  @ApiPropertyOptional({
    example: 'Active',
    description: 'Filter events by status',
  })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: '2026-09-01',
    description: 'Return events from this date',
  })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    example: '2026-09-30',
    description: 'Return events up to this date',
  })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'branch id',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'organization id',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  organizationId?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    description: 'Page number',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({
    example: 10,
    minimum: 1,
    maximum: 100,
    description: 'Number of records per page',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
