import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { DataRetirement } from './entities/data-retirement.entity';
import {
  CreateDataRetirementDto,
  FilterDataRetirementDto,
} from './dto/create-data-retirement.dto';
import { UpdateDataRetirementDto } from './dto/update-data-retirement.dto';
import { StatusType } from 'src/common/enum/enums.enum';

@Injectable()
export class DataRetirementService {
  constructor(
    @InjectRepository(DataRetirement)
    private readonly retirementRepo: Repository<DataRetirement>,
  ) {}

  async create(dto: CreateDataRetirementDto) {
    const retirement = this.retirementRepo.create(dto);
    const saved = await this.retirementRepo.save(retirement);

    return {
      status: true,
      code: 201,
      message: 'Data retirement created successfully.',
      data: saved,
    };
  }

  async findAll(filter: FilterDataRetirementDto) {
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 10));

    const query = this.retirementRepo.createQueryBuilder('retirement');

    if (filter.branchId !== undefined) {
      query.andWhere('retirement.branchId = :branchId', {
        branchId: filter.branchId,
      });
    }

    if (filter.organizationId !== undefined) {
      query.andWhere('retirement.organizationId = :organizationId', {
        organizationId: filter.organizationId,
      });
    }

    if (filter.retiremenType !== undefined) {
      query.andWhere('retirement.retiremenType = :retiremenType', {
        retiremenType: filter.retiremenType,
      });
    }

    if (filter.status !== undefined) {
      query.andWhere('retirement.status = :status', {
        status: filter.status,
      });
    }

    const [data, total] = await query
      .orderBy('retirement.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      status: true,
      code: 200,
      message: 'Data retirements retrieved successfully.',
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const retirement = await this.retirementRepo.findOne({
      where: { id },
    });

    if (!retirement) {
      throw new NotFoundException(`Data retirement with ID ${id} not found.`);
    }

    return {
      status: true,
      code: 200,
      message: 'Data retirement retrieved successfully.',
      data: retirement,
    };
  }

  async update(id: number, dto: UpdateDataRetirementDto) {
    const retirement = await this.retirementRepo.findOne({
      where: { id },
    });

    if (!retirement) {
      throw new NotFoundException(`Data retirement with ID ${id} not found.`);
    }

    const { updatedBy, ...fields } = dto;

    Object.assign(retirement, fields);

    if (updatedBy !== undefined) {
      retirement.updatedBy = updatedBy;
    }

    const saved = await this.retirementRepo.save(retirement);

    return {
      status: true,
      code: 200,
      message: 'Data retirement updated successfully.',
      data: saved,
    };
  }

  async remove(id: number) {
    const retirement = await this.retirementRepo.findOne({
      where: { id },
    });

    if (!retirement) {
      throw new NotFoundException(`Data retirement with ID ${id} not found.`);
    }

    await this.retirementRepo.remove(retirement);

    return {
      status: true,
      code: 200,
      message: 'Data retirement deleted successfully.',
    };
  }

  async findLatestByType(
    branchId: number,
    retiremenType: DataRetirement['retiremenType'],
  ) {
    const retirement = await this.retirementRepo.findOne({
      where: {
        branchId,
        retiremenType,
        status: StatusType.Active,
      },
      order: { id: 'DESC' },
    });

    return {
      status: true,
      code: 200,
      message: 'Latest data retirement retrieved successfully.',
      data: retirement,
    };
  }
}
