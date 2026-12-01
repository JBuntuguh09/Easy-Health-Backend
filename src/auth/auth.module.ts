import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { PersonModule } from 'src/person/person.module';
import { PatientModule } from 'src/patient/patient.module';
import { StaffModule } from 'src/staff/staff.module';
import { User } from './entities/user.entity';
import { Person } from 'src/person/entities/person.entity';
import { Organization } from 'src/organization/entities/organization.entity';
import { Role } from 'src/role/entities/role.entity';
import { Otp } from 'src/otp/entities/otp.entity';
import { Message } from 'src/message/entities/message.entity';
import { OtpModule } from 'src/otp/otp.module';
import { EmailModule } from 'src/email/email.module';
import { MessageModule } from 'src/message/message.module';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from 'src/common/strategies/jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Person, Organization, Otp, Role, Message]),
    PassportModule,
    PersonModule,
    PatientModule,
    StaffModule,
    OtpModule,
    EmailModule,
    MessageModule,

    //configure jwt
    JwtModule.register({}),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService],
})
export class AuthModule {}
