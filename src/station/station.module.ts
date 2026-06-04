import { Module } from '@nestjs/common';
import { StationService } from './station.service';
import { StationController } from './station.controller';
import { StationBranch } from 'src/station-branch/entities/station-branch.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Station } from './entities/station.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Station, StationBranch])],
  controllers: [StationController],
  providers: [StationService],
})
export class StationModule {}
