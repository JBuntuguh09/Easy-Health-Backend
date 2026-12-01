import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateMeetingModeDto } from './create-meeting-mode.dto';

/** Code and creator are fixed once created. */
export class UpdateMeetingModeDto extends PartialType(
  OmitType(CreateMeetingModeDto, ['code', 'createdBy'] as const),
) {}
