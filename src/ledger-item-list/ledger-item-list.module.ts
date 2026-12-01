import { Module } from '@nestjs/common';
import { LedgerItemListService } from './ledger-item-list.service';
import { LedgerItemListController } from './ledger-item-list.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LedgerItemList } from './entities/ledger-item-list.entity';

@Module({
  imports: [TypeOrmModule.forFeature([LedgerItemList])],
  controllers: [LedgerItemListController],
  providers: [LedgerItemListService],
})
export class LedgerItemListModule {}
