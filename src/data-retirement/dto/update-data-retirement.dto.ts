import { PartialType } from '@nestjs/swagger';
import { CreateDataRetirementDto } from './create-data-retirement.dto';

export class UpdateDataRetirementDto extends PartialType(
  CreateDataRetirementDto,
) {
  // The updater should be supplied separately from the create DTO.
  updatedBy?: string;
}
