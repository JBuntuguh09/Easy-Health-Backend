import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';
import { MeetingMode } from './entities/meeting-mode.entity';
import { MeetingModeController } from './meeting-mode.controller';
import { MeetingModeService } from './meeting-mode.service';

@Module({
  imports: [TypeOrmModule.forFeature([MeetingMode]), CodeCountersModule],
  controllers: [MeetingModeController],
  providers: [MeetingModeService],
  exports: [MeetingModeService],
})
export class MeetingModeModule {}
