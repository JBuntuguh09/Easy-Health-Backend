import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';
import { Organization } from 'src/organization/entities/organization.entity';
import { Person } from 'src/person/entities/person.entity';
import { Staff } from './entities/staff.entity';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';
import { Images } from 'src/images/entities/image.entity';
import { MeetingMode } from 'src/meeting-mode/entities/meeting-mode.entity';
import { StaffSchedule } from 'src/staff-schedule/entities/staff-schedule.entity';
import { StaffAvailability } from 'src/staff-availability/entities/staff-availability.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Staff,
      Person,
      Organization,
      Images,
      StaffSchedule,
      StaffAvailability,
      MeetingMode,
    ]),
    CodeCountersModule,
  ],
  controllers: [StaffController],
  providers: [StaffService],
  exports: [StaffService],
})
export class StaffModule {}
