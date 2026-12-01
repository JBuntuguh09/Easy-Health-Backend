import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateCategoryDto } from './create-category.dto';

/** Code and creator are fixed once created. */
export class UpdateCategoryDto extends PartialType(
  OmitType(CreateCategoryDto, ['code', 'createdBy'] as const),
) {}
