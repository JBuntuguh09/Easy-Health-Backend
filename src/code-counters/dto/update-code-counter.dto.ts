import { PartialType } from '@nestjs/swagger';
import { CreateCodeCounterDto } from './create-code-counter.dto';

export class UpdateCodeCounterDto extends PartialType(CreateCodeCounterDto) {}
