import { Module } from '@nestjs/common';
import { MessageService } from './message.service';
import { MessageController } from './message.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PassportModule } from '@nestjs/passport';
import { Message } from './entities/message.entity';
import { User } from 'src/auth/entities/user.entity';
import { Organization } from 'src/organization/entities/organization.entity';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports:[
      TypeOrmModule.forFeature([Message, User, Organization]),
      PassportModule,
    MessageModule,
    //configure jwt
    JwtModule.register({})
    ],
  controllers: [MessageController],
  providers: [MessageService],
  exports: [MessageService],
})
export class MessageModule {}
