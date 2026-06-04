import { Module } from '@nestjs/common';
import { StationBranchService } from './station-branch.service';
import { StationBranchController } from './station-branch.controller';
  import { TypeOrmModule } from '@nestjs/typeorm';
  import { StationBranch } from './entities/station-branch.entity';
import { Station } from 'src/station/entities/station.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StationBranch, Station])],
  controllers: [StationBranchController],
  providers: [StationBranchService],
})
export class StationBranchModule {}
