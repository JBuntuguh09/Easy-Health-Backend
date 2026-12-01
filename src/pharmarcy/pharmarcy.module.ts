import { Module } from '@nestjs/common';
import { PharmarcyService } from './pharmarcy.service';
import { PharmarcyController } from './pharmarcy.controller';

@Module({
  controllers: [PharmarcyController],
  providers: [PharmarcyService],
})
export class PharmarcyModule {}
