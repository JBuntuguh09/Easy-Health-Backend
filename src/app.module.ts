import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { MessageModule } from './message/message.module';
import { RoleModule } from './role/role.module';
import { PersonModule } from './person/person.module';
import { ActivityLogModule } from './activity-log/activity-log.module';
import { OrganizationModule } from './organization/organization.module';
import { ImagesModule } from './images/images.module';
import { OtpModule } from './otp/otp.module';
import { EmailModule } from './email/email.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import configuration from './common/config/configuration';
import { CacheModule } from '@nestjs/cache-manager';
import { CarsModule } from './cars/cars.module';
import { StationModule } from './station/station.module';
import { StationBranchModule } from './station-branch/station-branch.module';
import { PriceHistoryModule } from './price-history/price-history.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    // Loads environment variables based on NODE_ENV
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'production'
        ? '.env.production'
        : '.env.development',
        load: [configuration]
    }),
    ThrottlerModule.forRoot([{
    ttl:60000,
    limit:3
  }]),
  CacheModule.register({
    isGlobal:true,
    ttl:3000,
    max:100
  }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_NAME'),
        autoLoadEntities: configService.get<boolean>('AUTO_LOAD_ENTITIES'),
        synchronize: configService.get<boolean>('SYNCHRONIZE'),
      }), 
    }),
    AuthModule, MessageModule, RoleModule, PersonModule, ActivityLogModule, OrganizationModule, ImagesModule, OtpModule, EmailModule, CarsModule, StationModule, StationBranchModule, PriceHistoryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
