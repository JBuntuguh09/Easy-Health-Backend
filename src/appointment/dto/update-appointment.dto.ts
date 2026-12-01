import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateAppointmentDto } from './create-appointment.dto';

/** Code and creator are fixed once created. */
export class UpdateAppointmentDto extends PartialType(
  OmitType(CreateAppointmentDto, ['code', 'createdBy'] as const),
) {}
