import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from 'src/appointment/entities/appointment.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { StaffSchedule } from 'src/staff-schedule/entities/staff-schedule.entity';
import { StaffScheduleModule } from 'src/staff-schedule/staff-schedule.module';
import { StaffAvailability } from './entities/staff-availability.entity';
import { StaffAvailabilityController } from './staff-availability.controller';
import { StaffAvailabilityService } from './staff-availability.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      StaffAvailability,
      StaffSchedule,
      Appointment,
      Staff,
      Branch,
    ]),
    StaffScheduleModule,
  ],
  controllers: [StaffAvailabilityController],
  providers: [StaffAvailabilityService],
  exports: [StaffAvailabilityService],
})
export class StaffAvailabilityModule {}
