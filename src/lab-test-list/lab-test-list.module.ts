import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Branch } from 'src/branch/entities/branch.entity';
import { Category } from 'src/category/entities/category.entity';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';
import { LabTestList } from './entities/lab-test-list.entity';
import { LabTestListController } from './lab-test-list.controller';
import { LabTestListService } from './lab-test-list.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([LabTestList, Category, Branch]),
    CodeCountersModule,
  ],
  controllers: [LabTestListController],
  providers: [LabTestListService],
  exports: [LabTestListService],
})
export class LabTestListModule {}
