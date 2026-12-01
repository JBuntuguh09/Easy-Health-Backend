import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CodeCountersModule } from 'src/code-counters/code-counters.module';
import { Organization } from 'src/organization/entities/organization.entity';
import { BranchController } from './branch.controller';
import { BranchService } from './branch.service';
import { Branch } from './entities/branch.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Branch, Organization]),
    CodeCountersModule,
  ],
  controllers: [BranchController],
  providers: [BranchService],
  exports: [BranchService],
})
export class BranchModule {}
