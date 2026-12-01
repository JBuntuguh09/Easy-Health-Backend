import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Appointment } from 'src/appointment/entities/appointment.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';
import { LabTestList } from 'src/lab-test-list/entities/lab-test-list.entity';
import { LabTestListModule } from 'src/lab-test-list/lab-test-list.module';
import { Patient } from 'src/patient/entities/patient.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { LabTestItem } from './entities/lab-test-item.entity';
import { LabTest } from './entities/lab-test.entity';
import { LabTestController } from './lab-test.controller';
import { LabTestService } from './lab-test.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      LabTest,
      LabTestItem,
      LabTestList,
      Patient,
      Staff,
      Appointment,
      Branch,
    ]),
    LabTestListModule,
    CodeCountersModule,
  ],
  controllers: [LabTestController],
  providers: [LabTestService],
  exports: [LabTestService],
})
export class LabTestModule {}
