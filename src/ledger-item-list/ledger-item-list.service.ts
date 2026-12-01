import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';

import { LedgerItemList } from './entities/ledger-item-list.entity';
import {
  CreateLedgerItemListDto,
  FilterLedgerItemListDto,
} from './dto/create-ledger-item-list.dto';
import { UpdateLedgerItemListDto } from './dto/update-ledger-item-list.dto';

@Injectable()
export class LedgerItemListService {
  constructor(
    @InjectRepository(LedgerItemList)
    private readonly ledgerItemRepository: Repository<LedgerItemList>,
  ) {}

  /**
   * Check whether an item with the same name already exists
   * within the same organization and branch.
   */
  private async checkDuplicate(
    itemName: string,
    organizationId?: number,
    branchId?: number,
    excludeId?: number,
  ): Promise<void> {
    const query = this.ledgerItemRepository
      .createQueryBuilder('item')
      .where('LOWER(item.itemName) = LOWER(:itemName)', { itemName });

    if (organizationId !== undefined) {
      query.andWhere('item.organizationId = :organizationId', {
        organizationId,
      });
    } else {
      query.andWhere('item.organizationId IS NULL');
    }

    if (branchId !== undefined) {
      query.andWhere('item.branchId = :branchId', { branchId });
    } else {
      query.andWhere('item.branchId IS NULL');
    }

    if (excludeId) {
      query.andWhere('item.id != :excludeId', { excludeId });
    }

    const existing = await query.getOne();

    if (existing) {
      throw new ConflictException(
        `Ledger item "${itemName}" already exists in this organization and branch.`,
      );
    }
  }

  /**
   * CREATE
   */
  async create(createDto: CreateLedgerItemListDto): Promise<LedgerItemList> {
    const { itemName, organizationId, branchId } = createDto;

    await this.checkDuplicate(itemName || '', organizationId, branchId);

    const ledgerItem = this.ledgerItemRepository.create({
      ...createDto,
      amount: createDto.amount ?? 0,
      priority: createDto.priority ?? 0,
      audience: createDto.audience ?? 'All',
      status: createDto.status ?? 'Active',
    });

    return await this.ledgerItemRepository.save(ledgerItem);
  }

  /**
   * FIND ALL WITH FILTERING AND PAGINATION
   */
  async findAll(filterDto: FilterLedgerItemListDto) {
    const {
      page = 1,
      limit = 10,
      search,
      type,
      audience,
      status,
      organizationId,
      branchId,
    } = filterDto;

    const query = this.ledgerItemRepository
      .createQueryBuilder('item')
      .orderBy('item.priority', 'ASC')
      .addOrderBy('item.createdDatetime', 'DESC');

    if (search) {
      query.andWhere(
        '(LOWER(item.itemName) LIKE LOWER(:search) OR LOWER(item.type) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }

    if (type) {
      query.andWhere('item.type = :type', { type });
    }

    if (audience) {
      query.andWhere('item.audience = :audience', { audience });
    }

    if (status) {
      query.andWhere('item.status = :status', { status });
    }

    if (organizationId !== undefined) {
      query.andWhere('item.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (branchId !== undefined) {
      query.andWhere('item.branchId = :branchId', { branchId });
    }

    const [data, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      status: true,
      code: 200,
      message: 'Request successful',
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * FIND ONE
   */
  async findOne(id: number): Promise<LedgerItemList> {
    const ledgerItem = await this.ledgerItemRepository.findOne({
      where: { id },
    });

    if (!ledgerItem) {
      throw new NotFoundException(`Ledger item with ID ${id} was not found.`);
    }

    return ledgerItem;
  }

  /**
   * UPDATE
   */
  async update(
    id: number,
    updateDto: UpdateLedgerItemListDto,
  ): Promise<LedgerItemList> {
    const ledgerItem = await this.findOne(id);

    const itemName = updateDto.itemName ?? ledgerItem.itemName;
    const organizationId =
      updateDto.organizationId ?? ledgerItem.organizationId;
    const branchId = updateDto.branchId ?? ledgerItem.branchId;

    if (
      updateDto.itemName !== undefined ||
      updateDto.organizationId !== undefined ||
      updateDto.branchId !== undefined
    ) {
      await this.checkDuplicate(itemName || '', organizationId, branchId, id);
    }

    Object.assign(ledgerItem, updateDto);

    return await this.ledgerItemRepository.save(ledgerItem);
  }

  /**
   * SOFT DELETE
   */
  async remove(id: number): Promise<{ message: string }> {
    const ledgerItem = await this.findOne(id);

    if (ledgerItem.status === 'Inactive') {
      throw new BadRequestException('This ledger item is already inactive.');
    }

    ledgerItem.status = 'Inactive';

    await this.ledgerItemRepository.save(ledgerItem);

    return {
      message: 'Ledger item successfully deactivated.',
    };
  }

  /**
   * RESTORE INACTIVE ITEM
   */
  async restore(id: number): Promise<LedgerItemList> {
    const ledgerItem = await this.findOne(id);

    if (ledgerItem.status === 'Active') {
      throw new BadRequestException('This ledger item is already active.');
    }

    await this.checkDuplicate(
      ledgerItem.itemName || '',
      ledgerItem.organizationId,
      ledgerItem.branchId,
      id,
    );

    ledgerItem.status = 'Active';

    return await this.ledgerItemRepository.save(ledgerItem);
  }
}
