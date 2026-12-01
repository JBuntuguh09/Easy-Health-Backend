import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { IsBooleanString, IsNumberString } from 'class-validator';
import { AudienceType, StatusType } from 'src/common/enum/enums.enum';

export enum PriorityEnum {
  LOW = 'Low',
  NORMAL = 'Normal',
  HIGH = 'High',
  URGENT = 'Urgent',
}

export enum ChannelEnum {
  SYSTEM = 'System',
  EMAIL = 'Email',
  SMS = 'SMS',
  PUSH = 'Push',
}

export class CreateMessageDto {
  @ApiPropertyOptional({ example: 'Payment Successful' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: 'Your payment has been processed successfully' })
  @IsNotEmpty()
  @IsString()
  message?: string;

  @ApiPropertyOptional({ example: 'Notification' })
  @IsOptional()
  @IsString()
  messageType?: string;

  @ApiPropertyOptional({ example: 'Successful' })
  @IsOptional()
  @IsString()
  messageStatus?: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  recipientName?: string;

  @ApiPropertyOptional({ example: 'john@email.com' })
  @IsOptional()
  @IsString()
  recipientAddress?: string;

  @ApiPropertyOptional({ example: 'Any extra information' })
  @IsOptional()
  @IsString()
  details?: string;

  @ApiPropertyOptional({ enum: PriorityEnum, example: PriorityEnum.NORMAL })
  @IsOptional()
  @IsEnum(PriorityEnum)
  priority?: PriorityEnum;

  @ApiPropertyOptional({ enum: ChannelEnum, example: ChannelEnum.SYSTEM })
  @IsOptional()
  @IsEnum(ChannelEnum)
  channel?: ChannelEnum;

  @ApiPropertyOptional({ example: 'Permit' })
  @IsOptional()
  @IsString()
  referenceType?: string;

  @ApiPropertyOptional({ example: '12345' })
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  branchId?: number;
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  organizationId?: number;
  @ApiPropertyOptional({ example: 'All' })
  @IsOptional()
  audience?: string;

  @ApiPropertyOptional({ example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({ example: 2 })
  @IsOptional()
  @IsNumber()
  fromUserId?: number;
}

export class MessageFilterDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Page number',
  })
  @IsOptional()
  @IsNumberString()
  page?: number = 1;

  @ApiPropertyOptional({
    example: 10,
    description: 'Number of records per page',
  })
  @IsOptional()
  @IsNumberString()
  limit?: number = 10;

  @ApiPropertyOptional({
    example: 'invoice',
    description:
      'Search by title, message, recipient name, recipient address, details or reference ID',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'Successful',
    enum: ['Successful', 'Failed', 'Pending'],
  })
  @IsOptional()
  @IsString()
  messageStatus?: string;

  @ApiPropertyOptional({
    example: 'High',
    enum: ['Low', 'Normal', 'High', 'Urgent'],
  })
  @IsOptional()
  @IsString()
  priority?: string;

  @ApiPropertyOptional({
    example: 'Email',
    enum: ['System', 'Email', 'SMS', 'Push'],
  })
  @IsOptional()
  @IsString()
  channel?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Whether the message has been read',
  })
  @IsOptional()
  @IsBooleanString()
  isRead?: boolean;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  branchId?: number;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  organizationId?: number;

  @ApiPropertyOptional({ example: AudienceType.ALL })
  @IsOptional()
  @IsEnum(AudienceType)
  audience?: AudienceType;

  @ApiPropertyOptional({ example: StatusType.Active })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: 12,
    description: 'Sender (User) ID',
  })
  @IsOptional()
  @IsNumberString()
  fromUserId?: number;

  @ApiPropertyOptional({
    example: 'createdDatetime',
    enum: [
      'createdDatetime',
      'updatedDatetime',
      'titles',
      'priority',
      'messageStatus',
      'messageType',
      'channel',
      'recipientName',
    ],
    description: 'Field to sort by',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdDatetime';

  @ApiPropertyOptional({
    example: 'DESC',
    enum: ['ASC', 'DESC'],
    description: 'Sort order',
  })
  @IsOptional()
  @IsString()
  order?: 'ASC' | 'DESC' = 'DESC';
}
