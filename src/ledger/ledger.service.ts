import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, Repository } from 'typeorm';

import { Ledger } from './entities/ledger.entity';
import { LedgerItem } from 'src/ledger-item/entities/ledger-item.entity';

import { CreateLedgerDto, LedgerSummaryDto } from './dto/create-ledger.dto';
import { UpdateLedgerDto } from './dto/update-ledger.dto';
import { FilterLedgerDto } from './dto/filter-ledge.dto';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import { StatusType, TransactionStatusEnum } from 'src/common/enum/enums.enum';
import { User } from 'src/auth/entities/user.entity';

@Injectable()
export class LedgerService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(Ledger) private ledgerRepo: Repository<Ledger>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateLedgerDto, user: User) {
    const totalAmount = this.calculateTotal(dto.ledgerItems);
    const amountPaid = Number(dto.amountPaid ?? 0);
    const createdBy =
      dto.createdBy ??
      user?.username?.toString() ??
      user?.id?.toString() ??
      'system';

    const code =
      dto.code ?? (await this.codeCounter.generate('INV', 6, dto.branchId));

    const ledgerId = await this.dataSource.transaction(async (manager) => {
      const ledgerRepo = manager.getRepository(Ledger);
      const itemRepo = manager.getRepository(LedgerItem);

      const ledger = ledgerRepo.create({
        code,
        ledgerType: dto.ledgerType,
        ledgerName: dto.ledgerName,
        description: dto.description,
        totalAmount,
        amountPaid,
        balance: totalAmount - amountPaid,
        billStatus: this.resolveBillStatus(totalAmount, amountPaid),
        // default due date is 30 days from now
        dueDate: dto.dueDate ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        organizationId: dto.organizationId,
        branchId: dto.branchId,
        status: dto.status ?? StatusType.Active,
        createdBy,
      });

      const savedLedger = await ledgerRepo.save(ledger);

      if (dto.ledgerItems?.length) {
        const items = dto.ledgerItems.map((item) =>
          itemRepo.create({
            itemName: item.itemName,
            type: item.type,
            amount: item.amount,
            priority: item.priority,
            ledger: savedLedger,
            organizationId: savedLedger.organizationId,
            branchId: savedLedger.branchId,
            createdBy,
          }),
        );
        await itemRepo.save(items);
      }

      return savedLedger.id!;
    });

    return this.findOne(ledgerId);
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterLedgerDto) {
    const { page, limit, search, ledgerType, billStatus, startDate, endDate } =
      filter;

    const query = this.ledgerRepo
      .createQueryBuilder('ledger')
      .leftJoinAndSelect('ledger.ledgerItems', 'ledgerItems');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('ledger.ledgerName ILIKE :search')
            .orWhere('ledger.description ILIKE :search')
            .orWhere('ledger.ledgerType ILIKE :search')
            .orWhere('ledger.billStatus ILIKE :search')
            .orWhere('ledger.code ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }

    if (ledgerType) {
      query.andWhere('ledger.ledgerType = :ledgerType', { ledgerType });
    }

    if (billStatus) {
      query.andWhere('ledger.billStatus = :billStatus', { billStatus });
    }

    if (startDate) {
      query.andWhere('ledger.createdDatetime >= :startDate', { startDate });
    }

    if (endDate) {
      query.andWhere('ledger.createdDatetime <= :endDate', { endDate });
    }

    query.orderBy('ledger.id', 'DESC');

    // Pagination is optional
    if (page && limit) {
      query.skip((page - 1) * limit).take(limit);

      const [data, total] = await query.getManyAndCount();

      return {
        data,
        total,
        page,
        limit,
        lastPage: Math.ceil(total / limit),
      };
    }

    const data = await query.getMany();

    return {
      data,
      total: data.length,
    };
  }

  // ================= UPDATE ITEM =================
  async updateLedgerItem(itemId: number, dto: Partial<LedgerItem>) {
    return this.dataSource.transaction(async (manager) => {
      const ledgerRepo = manager.getRepository(Ledger);
      const itemRepo = manager.getRepository(LedgerItem);

      const item = await itemRepo.findOne({
        where: { id: itemId },
        relations: ['ledger'],
      });

      if (!item) throw new NotFoundException('Ledger item not found');

      // Don't allow re-parenting or overwriting the id via the body
      const changes = { ...dto };
      delete changes.id;
      delete changes.ledger;
      Object.assign(item, changes);
      await itemRepo.save(item);

      const ledgerId = item.ledger?.id;
      if (ledgerId) {
        const ledger = await ledgerRepo.findOne({
          where: { id: ledgerId },
          relations: ['ledgerItems'],
        });

        if (ledger) {
          this.applyTotals(ledger, ledger.ledgerItems);
          await ledgerRepo.save(ledger);
        }
      }

      return item;
    });
  }

  // ================= FIND ONE =================
  async findOne(id: number) {
    const ledger = await this.ledgerRepo.findOne({
      where: { id },
      relations: ['ledgerItems'],
    });

    if (!ledger) {
      throw new NotFoundException(`Ledger with ID ${id} not found`);
    }

    return ledger;
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdateLedgerDto) {
    return this.dataSource.transaction(async (manager) => {
      const ledgerRepo = manager.getRepository(Ledger);
      const itemRepo = manager.getRepository(LedgerItem);

      const ledger = await ledgerRepo.findOne({ where: { id } });

      if (!ledger) {
        throw new NotFoundException('Ledger not found');
      }
      if (ledger.billStatus === TransactionStatusEnum.PAID) {
        throw new BadRequestException('Cannot update a fully paid ledger');
      }
      if (ledger.billStatus === TransactionStatusEnum.PARTIAL) {
        throw new BadRequestException('Cannot update a partially paid ledger');
      }

      // Totals and status are derived — never take them from the client
      const { ledgerItems, ...ledgerData } = dto;
      delete ledgerData.totalAmount;
      delete ledgerData.balance;
      delete ledgerData.billStatus;

      Object.assign(ledger, ledgerData);

      // Replace ledger items when provided
      if (ledgerItems !== undefined) {
        await itemRepo.delete({ ledger: { id } });

        if (ledgerItems.length > 0) {
          const newItems = ledgerItems.map((item) =>
            itemRepo.create({
              itemName: item.itemName,
              type: item.type,
              amount: item.amount,
              priority: item.priority,
              status: item.status,
              createdBy: item.createdBy,
              ledger: { id } as Ledger,
              organizationId: ledger.organizationId,
              branchId: ledger.branchId,
            }),
          );
          await itemRepo.save(newItems);
        }
      }

      const items = await itemRepo.find({ where: { ledger: { id } } });
      this.applyTotals(ledger, items);

      await ledgerRepo.save(ledger);

      return ledgerRepo.findOne({
        where: { id },
        relations: ['ledgerItems'],
      });
    });
  }

  // ================= DELETE =================
  async remove(id: number) {
    const ledger = await this.ledgerRepo.findOne({ where: { id } });

    if (!ledger) {
      throw new NotFoundException(`Ledger with ID ${id} not found`);
    }

    await this.ledgerRepo.remove(ledger);

    return {
      message: `Ledger ${id} deleted successfully`,
    };
  }

  // ================= REPORTS =================
  async monthlyReport(month: number, year: number) {
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new BadRequestException('month must be between 1 and 12');
    }
    if (!Number.isInteger(year)) {
      throw new BadRequestException('year must be a valid number');
    }

    // Postgres: use EXTRACT (MONTH()/YEAR() are MySQL-only)
    const ledgers = await this.ledgerRepo
      .createQueryBuilder('ledger')
      .leftJoinAndSelect('ledger.ledgerItems', 'items')
      .where('EXTRACT(MONTH FROM ledger.createdDatetime) = :month', { month })
      .andWhere('EXTRACT(YEAR FROM ledger.createdDatetime) = :year', { year })
      .getMany();

    return {
      count: ledgers.length,
      total: ledgers.reduce((s, l) => s + Number(l.totalAmount ?? 0), 0),
      data: ledgers,
    };
  }

  async getSummary() {
    const ledgers = await this.ledgerRepo.find();

    const total = ledgers.reduce((s, l) => s + Number(l.totalAmount ?? 0), 0);
    const paid = ledgers.reduce((s, l) => s + Number(l.amountPaid ?? 0), 0);

    return { total, paid, balance: total - paid };
  }

  async getSummary2(filter: LedgerSummaryDto) {
    const { branchId, organizationId } = filter;

    // Use entity property names so TypeORM maps them to the quoted
    // Postgres column names ("Status", "Branch_Id", ...).
    const query = this.ledgerRepo
      .createQueryBuilder('ledger')
      .where('ledger.status = :status', { status: StatusType.Active });

    // Branch filter takes precedence over organization filter.
    if (branchId) {
      query.andWhere('ledger.branchId = :branchId', { branchId });
    } else if (organizationId) {
      query.andWhere('ledger.organizationId = :organizationId', {
        organizationId,
      });
    }

    const result = await query
      .select('COUNT(ledger.id)', 'totalNumberOfBills')
      .addSelect('COALESCE(SUM(ledger.totalAmount), 0)', 'totalBills')
      .addSelect('COALESCE(SUM(ledger.balance), 0)', 'totalOutstanding')
      .addSelect(
        'COUNT(CASE WHEN ledger.billStatus = :unpaid THEN 1 END)',
        'totalUnpaidBills',
      )
      .addSelect(
        'COUNT(CASE WHEN ledger.billStatus = :paid THEN 1 END)',
        'totalPaidBills',
      )
      .addSelect(
        'COUNT(CASE WHEN ledger.billStatus = :partial THEN 1 END)',
        'totalPartiallyPaidBills',
      )
      .setParameters({
        unpaid: TransactionStatusEnum.UNPAID,
        paid: TransactionStatusEnum.PAID,
        partial: TransactionStatusEnum.PARTIAL,
      })
      .getRawOne<Record<string, string | null>>();

    return {
      totalNumberOfBills: Number(result?.totalNumberOfBills ?? 0),
      totalBills: Number(result?.totalBills ?? 0),
      totalOutstanding: Number(result?.totalOutstanding ?? 0),
      totalUnpaidBills: Number(result?.totalUnpaidBills ?? 0),
      totalPaidBills: Number(result?.totalPaidBills ?? 0),
      totalPartiallyPaidBills: Number(result?.totalPartiallyPaidBills ?? 0),
    };
  }

  // ================= HELPERS =================
  private calculateTotal(items?: { amount?: number }[]) {
    return (items ?? []).reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0,
    );
  }

  private resolveBillStatus(total: number, paid: number) {
    if (paid <= 0) return TransactionStatusEnum.UNPAID;
    if (paid >= total) return TransactionStatusEnum.PAID;
    return TransactionStatusEnum.PARTIAL;
  }

  private applyTotals(ledger: Ledger, items?: { amount?: number }[]) {
    const total = this.calculateTotal(items);
    const paid = Number(ledger.amountPaid ?? 0);
    ledger.totalAmount = total;
    ledger.balance = total - paid;
    ledger.billStatus = this.resolveBillStatus(total, paid);
  }
}
