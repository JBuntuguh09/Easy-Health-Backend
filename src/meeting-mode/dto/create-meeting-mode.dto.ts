import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { MeetingChannelEnum, StatusType } from 'src/common/enum/enums.enum';

export class CreateMeetingModeDto {
  @ApiPropertyOptional({
    example: 'MTM-000001',
    description: 'Auto-generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  code?: string;

  @ApiProperty({
    enum: MeetingChannelEnum,
    example: MeetingChannelEnum.VIDEO,
    description: 'One record per channel',
  })
  @IsEnum(MeetingChannelEnum)
  name!: MeetingChannelEnum;

  @ApiPropertyOptional({ example: 'Video consultation over Google Meet' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: StatusType, example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 'admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class FilterMeetingModeDto {
  @ApiPropertyOptional({
    example: 'video',
    description: 'Searches code, name and description',
  })
  @IsOptional()
  @IsString()
  search?: string;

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
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
