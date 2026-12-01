import { Module } from '@nestjs/common';
import { PermissionService } from './permissions.service';
import { PermissionController } from './permissions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionsList } from 'src/permissions-list/entities/permissions-list.entity';
import { Permission } from './entities/permission.entity';
import { Role } from 'src/role/entities/role.entity';

@Module({
  imports: [TypeOrmModule.forFeature([PermissionsList, Permission, Role])],
  controllers: [PermissionController],
  providers: [PermissionService],
})
export class PermissionsModule {}
