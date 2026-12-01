import { Module } from '@nestjs/common';
import { MeetingModeService } from './meeting-mode.service';
import { MeetingModeController } from './meeting-mode.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MeetingMode } from './entities/meeting-mode.entity';
import { Staff } from 'src/staff/entities/staff.entity';

@Module({
  imports: [TypeOrmModule.forFeature([
    MeetingMode, Staff
  ])],
  controllers: [MeetingModeController],
  providers: [MeetingModeService],
})
export class MeetingModeModule {}
