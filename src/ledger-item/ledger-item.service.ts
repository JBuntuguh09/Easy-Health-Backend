import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';

import { LedgerItem } from './entities/ledger-item.entity';
import { Ledger } from '../ledger/entities/ledger.entity';

import {
  CreateLedgerItemDto,
  FilterLedgerItemDto,
} from './dto/create-ledger-item.dto';
import { UpdateLedgerItemDto } from './dto/update-ledger-item.dto';

@Injectable()
export class LedgerItemService {
  constructor(
    @InjectRepository(LedgerItem)
    private readonly ledgerItemRepo: Repository<LedgerItem>,
  ) {}

  async create(dto: CreateLedgerItemDto) {
    const item = this.ledgerItemRepo.create({
      ...dto,
      ledger: { id: dto.ledgerId } as Ledger,
    });

    return this.ledgerItemRepo.save(item);
  }

  async findAll(filter: FilterLedgerItemDto) {
    const query = this.ledgerItemRepo
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.ledger', 'ledger');

    if (filter.search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('item.itemName LIKE :search', {
            search: `%${filter.search}%`,
          }).orWhere('item.type LIKE :search', {
            search: `%${filter.search}%`,
          });
        }),
      );
    }

    if (filter.type) {
      query.andWhere('item.type = :type', {
        type: filter.type,
      });
    }

    if (filter.status) {
      query.andWhere('item.status = :status', {
        status: filter.status,
      });
    }

    if (filter.ledgerId) {
      query.andWhere('ledger.id = :ledgerId', {
        ledgerId: filter.ledgerId,
      });
    }

    if (filter.startDate) {
      query.andWhere('item.createdDatetime >= :startDate', {
        startDate: filter.startDate,
      });
    }

    if (filter.endDate) {
      query.andWhere('item.createdDatetime <= :endDate', {
        endDate: filter.endDate,
      });
    }

    query.orderBy('item.priority', 'ASC');

    if (filter.page && filter.limit) {
      query.skip((filter.page - 1) * filter.limit).take(filter.limit);

      const [data, total] = await query.getManyAndCount();

      return {
        data,
        total,
        page: filter.page,
        limit: filter.limit,
        lastPage: Math.ceil(total / filter.limit),
      };
    }

    const data = await query.getMany();

    return {
      data,
      total: data.length,
    };
  }

  async findOne(id: number) {
    const item = await this.ledgerItemRepo.findOne({
      where: { id },
      relations: ['ledger'],
    });

    if (!item) {
      throw new NotFoundException('Ledger Item not found');
    }

    return item;
  }

  async update(id: number, dto: UpdateLedgerItemDto) {
    const item = await this.findOne(id);

    Object.assign(item, dto);

    if (dto.ledgerId) {
      item.ledger = {
        id: dto.ledgerId,
      } as Ledger;
    }

    return this.ledgerItemRepo.save(item);
  }

  async remove(id: number) {
    const item = await this.findOne(id);

    await this.ledgerItemRepo.remove(item);

    return {
      message: 'Ledger Item deleted successfully',
    };
  }
}
