import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateStaffScheduleDto } from './create-staff-schedule.dto';

/**
 * The staff member and schedule type are fixed — create a new schedule
 * instead of turning a shift into time off.
 */
export class UpdateStaffScheduleDto extends PartialType(
  OmitType(CreateStaffScheduleDto, [
    'staffId',
    'scheduleType',
    'createdBy',
  ] as const),
) {}
