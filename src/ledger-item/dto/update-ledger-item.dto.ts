import { PartialType } from '@nestjs/swagger';
import { CreateLedgerItemDto } from './create-ledger-item.dto';

export class UpdateLedgerItemDto extends PartialType(CreateLedgerItemDto) {}
