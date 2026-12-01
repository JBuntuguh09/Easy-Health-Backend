import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateLabTestListDto } from './create-lab-test-list.dto';

/** Code and creator are fixed once created. */
export class UpdateLabTestListDto extends PartialType(
  OmitType(CreateLabTestListDto, ['code', 'createdBy'] as const),
) {}
