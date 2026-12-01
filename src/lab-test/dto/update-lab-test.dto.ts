import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateLabTestDto } from './create-lab-test.dto';

/**
 * Edits order details only. The patient and order number are fixed;
 * workflow changes go through collect / receive / results / verify / cancel.
 * `tests` replaces the order's tests and is allowed only while it is Ordered.
 */
export class UpdateLabTestDto extends PartialType(
  OmitType(CreateLabTestDto, ['code', 'createdBy', 'patientId'] as const),
) {}
