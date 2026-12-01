import { Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ledger } from 'src/ledger/entities/ledger.entity';
import { Payment } from './entities/payment.entity';
import { CodeCounter } from 'src/code-counters/entities/code-counter.entity';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, Ledger, CodeCounter]),
    CodeCountersModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService],
})
export class PaymentModule {}
