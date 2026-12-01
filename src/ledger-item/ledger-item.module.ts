import { Module } from '@nestjs/common';
import { LedgerItemService } from './ledger-item.service';
import { LedgerItemController } from './ledger-item.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LedgerItem } from './entities/ledger-item.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LedgerItem])],
  controllers: [LedgerItemController],
  providers: [LedgerItemService],
})
export class LedgerItemModule {}
