import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Branch } from 'src/branch/entities/branch.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { StaffSchedule } from './entities/staff-schedule.entity';
import { StaffScheduleController } from './staff-schedule.controller';
import { StaffScheduleService } from './staff-schedule.service';

@Module({
  imports: [TypeOrmModule.forFeature([StaffSchedule, Staff, Branch])],
  controllers: [StaffScheduleController],
  providers: [StaffScheduleService],
  exports: [StaffScheduleService],
})
export class StaffScheduleModule {}
