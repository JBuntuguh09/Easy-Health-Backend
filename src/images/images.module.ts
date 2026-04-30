import { Module } from '@nestjs/common';
import { ImagesService } from './images.service';
import { ImagesController } from './images.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Images } from './entities/image.entity';
import { Person } from 'src/person/entities/person.entity';
import { User } from 'src/auth/entities/user.entity';
import { PassportModule } from '@nestjs/passport';
import { CloudinaryModule } from 'src/common/cloudinary/cloudinary.module';
import { MulterModule } from '@nestjs/platform-express';
import { JwtModule } from '@nestjs/jwt';
import { memoryStorage } from 'multer';

@Module({
  imports: [
        TypeOrmModule.forFeature([Images, Person, User]),
        PassportModule,
        CloudinaryModule,
    MulterModule.register({
      storage:memoryStorage(),
    }),
        //configure jwt
        JwtModule.register({})
      ],
  controllers: [ImagesController],
  providers: [ImagesService],
})
export class ImagesModule {}
