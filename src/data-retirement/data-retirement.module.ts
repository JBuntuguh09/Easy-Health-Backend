import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DataRetirement } from './entities/data-retirement.entity';
import { DataRetirementService } from './data-retirement.service';
import { DataRetirementController } from './data-retirement.controller';

@Module({
  imports: [TypeOrmModule.forFeature([DataRetirement])],
  controllers: [DataRetirementController],
  providers: [DataRetirementService],
  exports: [DataRetirementService],
})
export class DataRetirementModule {}
