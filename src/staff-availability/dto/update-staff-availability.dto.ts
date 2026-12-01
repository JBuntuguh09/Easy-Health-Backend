import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateStaffAvailabilityDto } from './create-staff-availability.dto';

/** The staff member and availability type are fixed once created. */
export class UpdateStaffAvailabilityDto extends PartialType(
  OmitType(CreateStaffAvailabilityDto, [
    'staffId',
    'availabilityType',
    'createdBy',
  ] as const),
) {}
