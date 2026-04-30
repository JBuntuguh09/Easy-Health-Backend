import { Module } from '@nestjs/common';
import { CarsService } from './cars.service';
import { CarsController } from './cars.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Car } from './entities/car.entity';
import { User } from 'src/auth/entities/user.entity';

@Module({
  imports:[
    TypeOrmModule.forFeature([Car, User])
  ],
  controllers: [CarsController],
  providers: [CarsService],
})
export class CarsModule {}
