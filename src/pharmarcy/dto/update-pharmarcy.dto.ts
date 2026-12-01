import { PartialType } from '@nestjs/swagger';
import { CreatePharmarcyDto } from './create-pharmarcy.dto';

export class UpdatePharmarcyDto extends PartialType(CreatePharmarcyDto) {}
