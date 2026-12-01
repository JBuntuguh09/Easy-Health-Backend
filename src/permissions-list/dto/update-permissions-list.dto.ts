import { PartialType } from '@nestjs/swagger';
import { CreatePermissionsListDto } from './create-permissions-list.dto';

export class UpdatePermissionsListDto extends PartialType(
  CreatePermissionsListDto,
) {}
