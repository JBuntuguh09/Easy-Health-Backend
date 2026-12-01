import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PermissionsList } from './entities/permissions-list.entity';
import {
  CreatePermissionsListDto,
  PermissionItemDto,
  PermissionsListQueryDto,
} from './dto/create-permissions-list.dto';
import { UpdatePermissionsListDto } from './dto/update-permissions-list.dto';
import { PaginationQueryDto } from 'src/common/pagination/pagination.pagination';
import { Organization } from 'src/organization/entities/organization.entity';

@Injectable()
export class PermissionsListService {
  constructor(
    @InjectRepository(PermissionsList)
    private readonly repo: Repository<PermissionsList>,
    @InjectRepository(Organization)
    private readonly orgRepo: Repository<Organization>,
  ) {}

  async create(dto: CreatePermissionsListDto, user: string) {
    const entity = this.repo.create({
      ...dto,
      organization: { id: dto.branchId },
      createdBy: user,
    });

    return this.repo.save(entity);
  }

  async findAll(query: PermissionsListQueryDto) {
    const { branchId, stationId, ...filters } = query;

    const where: any = {
      ...filters,
    };

    // Filter by branch
    if (branchId !== undefined) {
      where.branch = {
        id: branchId,
      };
    }

    // Filter by station through the branch relationship
    if (stationId !== undefined) {
      where.branch = {
        ...(where.branch || {}),
        station: {
          id: stationId,
        },
      };
    }

    return this.repo.find({
      where,
      relations: {
        organization: true,
      },
      order: {
        createdDatetime: 'DESC',
      },
    });
  }

  async findOne(id: number) {
    const record = await this.repo.findOne({
      where: { id },
      relations: ['branch', 'permissions'],
    });

    if (!record) throw new NotFoundException('Permission not found');
    return record;
  }

  async update(id: number, dto: UpdatePermissionsListDto, user: string) {
    const record = await this.findOne(id);

    Object.assign(record, dto, { updatedBy: user });
    return this.repo.save(record);
  }

  async remove(id: number, user: string) {
    const record = await this.findOne(id);
    record.status = 'Deleted';
    record.updatedBy = user;
    return this.repo.save(record);
  }

  async bulkUpload(branchId: number, permissions: PermissionItemDto[]) {
    const organization = await this.orgRepo.findOne({
      where: { id: branchId },
    });

    if (!organization) {
      throw new NotFoundException('organization not found');
    }

    const entities = permissions.map((item) =>
      this.repo.create({
        name: item.name,
        description: item.description,
        componentName: item.componentName,
        componentType: item.componentType,
        componentPath: item.componentPath,
        crudType: item.crudType?.toUpperCase() || '',
        organization,
        status: item.status,
      }),
    );

    /**
     * UPSERT:
     * Prevent duplicates per branch using (Name + Component_Path + CRUD + branch)
     */
    await this.repo.upsert(entities, {
      conflictPaths: ['name', 'componentPath', 'crudType', 'branch'],
    });

    return {
      message: 'Permissions uploaded successfully',
      total: permissions.length,
    };
  }
}
