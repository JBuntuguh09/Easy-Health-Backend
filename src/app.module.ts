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
import { CalendarModule } from './calendar/calendar.module';
import { LedgerModule } from './ledger/ledger.module';
import { LedgerItemModule } from './ledger-item/ledger-item.module';
import { PaymentModule } from './payment/payment.module';
import { CodeCountersModule } from './code-counters/code-counters.module';
import { ApprovalModule } from './approval/approval.module';
import { PermissionsModule } from './permissions/permissions.module';
import { PermissionsListModule } from './permissions-list/permissions-list.module';
import { SummaryModule } from './summary/summary.module';
import { DataRetirementModule } from './data-retirement/data-retirement.module';
import { LedgerItemListModule } from './ledger-item-list/ledger-item-list.module';
import { StaffModule } from './staff/staff.module';
import { AppointmentModule } from './appointment/appointment.module';
import { PharmarcyModule } from './pharmarcy/pharmarcy.module';
import { CustomerModule } from './customer/customer.module';
import { BranchModule } from './branch/branch.module';
import { PatientModule } from './patient/patient.module';
import { CategoryModule } from './category/category.module';
import { LabTestListModule } from './lab-test-list/lab-test-list.module';
import { LabTestModule } from './lab-test/lab-test.module';
import { StaffScheduleModule } from './staff-schedule/staff-schedule.module';
import { StaffAvailabilityModule } from './staff-availability/staff-availability.module';
import { MeetingModeModule } from './meeting-mode/meeting-mode.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    // Loads environment variables based on NODE_ENV
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath:
        process.env.NODE_ENV === 'production'
          ? '.env.production'
          : '.env.development',
      load: [configuration],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 3,
      },
    ]),
    CacheModule.register({
      isGlobal: true,
      ttl: 3000,
      max: 100,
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
    AuthModule,
    MessageModule,
    RoleModule,
    PersonModule,
    ActivityLogModule,
    OrganizationModule,
    ImagesModule,
    OtpModule,
    EmailModule,
    PaymentModule,
    CodeCountersModule,
    ApprovalModule,
    PermissionsModule,
    PermissionsListModule,
    LedgerItemModule,
    SummaryModule,
    DataRetirementModule,
    LedgerItemListModule,
    StaffModule,
    AppointmentModule,
    PharmarcyModule,
    CustomerModule,
    BranchModule,
    PatientModule,
    CategoryModule,
    LabTestListModule,
    LabTestModule,
    StaffScheduleModule,
    StaffAvailabilityModule,
    MeetingModeModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
