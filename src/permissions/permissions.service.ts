import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from './entities/permission.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { Role } from 'src/role/entities/role.entity';
import { PermissionsList } from 'src/permissions-list/entities/permissions-list.entity';
import { UpdatePermissionsListDto } from 'src/permissions-list/dto/update-permissions-list.dto';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Permission)
    private readonly repo: Repository<Permission>,

    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,

    @InjectRepository(PermissionsList)
    private readonly permissionListRepo: Repository<PermissionsList>,
  ) {}

  async create(dto: CreatePermissionDto, createdBy?: string) {
    const role = await this.roleRepo.findOne({
      where: { id: dto.roleId },
    });
    if (!role) throw new NotFoundException('Role not found');

    const permissionList = await this.permissionListRepo.findOne({
      where: { id: dto.permissionListId },
    });
    if (!permissionList)
      throw new NotFoundException('Permission List not found');

    const permission = this.repo.create({
      ...dto,
      role,
      createdBy,
    });

    return this.repo.save(permission);
  }

  async findAll(roleId?: number) {
    return this.repo.find({
      where: roleId ? { role: { id: roleId } } : {},
      relations: ['role'],
      order: { createdDatetime: 'DESC' },
    });
  }

  async findOne(id: number) {
    const permission = await this.repo.findOne({
      where: { id },
      relations: ['role'],
    });

    if (!permission) throw new NotFoundException('Permission not found');

    return permission;
  }

  async update(id: number, dto: UpdatePermissionDto, updatedBy?: string) {
    const permission = await this.findOne(id);
    Object.assign(permission, dto, { updatedBy });
    return this.repo.save(permission);
  }

  async remove(id: number) {
    const permission = await this.findOne(id);
    await this.repo.remove(permission);
    return { message: 'Permission deleted successfully' };
  }

  // ✅ BULK INSERT
  bulkCreate(dtos: CreatePermissionDto[]) {
    const entities = dtos.map((dto) =>
      this.repo.create({
        ...dto,
      }),
    );
    return this.repo.save(entities);
  }

  // ✅ BULK UPDATE
  async bulkUpdate(items: { id: number; data: UpdatePermissionDto }[]) {
    return Promise.all(
      items.map((item) => this.repo.update(item.id, item.data)),
    );
  }

  async upsertPermission(dto: CreatePermissionDto) {
    return this.repo.upsert(
      {
        ...dto,
        role: { id: dto.roleId },
      },
      ['role', 'permissionListId'],
    );
  }

  async bulkUpsert(dtos: CreatePermissionDto[]) {
    const entities = dtos.map((dto) =>
      this.repo.create({
        ...dto,
        role: { id: dto.roleId },
      }),
    );

    return this.repo.upsert(entities, ['role', 'permissionListId']);
  }
  l;
}
