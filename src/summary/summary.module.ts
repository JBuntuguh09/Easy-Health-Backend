import { Module } from '@nestjs/common';
import { SummaryService } from './summary.service';
import { SummaryController } from './summary.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ledger } from 'src/ledger/entities/ledger.entity';
import { DataRetirement } from 'src/data-retirement/entities/data-retirement.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Ledger, DataRetirement])],
  controllers: [SummaryController],
  providers: [SummaryService],
})
export class SummaryModule {}
