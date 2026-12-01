import { Module } from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { LedgerController } from './ledger.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ledger } from './entities/ledger.entity';
import { LedgerItem } from 'src/ledger-item/entities/ledger-item.entity';
import { Payment } from 'src/payment/entities/payment.entity';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ledger, LedgerItem, Payment]),
    CodeCountersModule,
  ],
  controllers: [LedgerController],
  providers: [LedgerService],
})
export class LedgerModule {}
