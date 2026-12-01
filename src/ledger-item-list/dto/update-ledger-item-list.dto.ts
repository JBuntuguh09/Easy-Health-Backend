import { PartialType } from '@nestjs/swagger';
import { CreateLedgerItemListDto } from './create-ledger-item-list.dto';

export class UpdateLedgerItemListDto extends PartialType(
  CreateLedgerItemListDto,
) {}
