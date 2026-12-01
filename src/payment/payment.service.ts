import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Payment } from './entities/payment.entity';
import { Ledger } from 'src/ledger/entities/ledger.entity';
import { CreatePaymentDto, PaymentFilterDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import {
  PaymentType,
  StatusType,
  TransactionStatusEnum,
} from 'src/common/enum/enums.enum';
import { User } from 'src/auth/entities/user.entity';

@Injectable()
export class PaymentService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,

    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  async create(data: CreatePaymentDto, user: User): Promise<Payment[]> {
    return this.dataSource.transaction(async (manager) => {
      const ledgerRepo = manager.getRepository(Ledger);
      const paymentRepo = manager.getRepository(Payment);

      const ledger = await ledgerRepo.findOne({
        where: { id: data.ledgerId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!ledger) {
        throw new NotFoundException(
          `Ledger with ID ${data.ledgerId} not found`,
        );
      }

      if (ledger.billStatus === TransactionStatusEnum.PAID) {
        throw new BadRequestException(
          `Ledger with ID ${data.ledgerId} is already paid`,
        );
      }

      const ledgerBalance = Number(ledger.balance ?? 0);
      const paymentAmount = Number(data.amount ?? 0);

      if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
        throw new BadRequestException(
          'Payment amount must be greater than zero',
        );
      }

      if (ledgerBalance <= 0) {
        throw new BadRequestException('Ledger has no outstanding balance');
      }

      const amountApplied = Math.min(paymentAmount, ledgerBalance);
      const advanceAmount = Math.max(paymentAmount - ledgerBalance, 0);

      const newBalance = ledgerBalance - amountApplied;
      const newAmountPaid = Number(ledger.amountPaid ?? 0) + amountApplied;

      const paymentDate = data.paymentDate
        ? new Date(data.paymentDate)
        : new Date();

      if (Number.isNaN(paymentDate.getTime())) {
        throw new BadRequestException('Invalid payment date');
      }

      const createdBy =
        data.createdBy ??
        user?.username?.toString() ??
        user?.id?.toString() ??
        'system';

      const commonPaymentData = {
        payerName: data.payerName,
        paymentMethod: data.paymentMethod,
        paymentDate,
        referenceNumber: data.referenceNumber,
        transactionId: data.transactionId,
        notes: data.notes,
        organizationId: ledger.organizationId,
        branchId: ledger.branchId,
        status: data.status ?? StatusType.Active,
        createdBy,
        ledger,
      };

      const payments: Payment[] = [];

      // Record the amount applied to the ledger.
      const payment = paymentRepo.create({
        ...commonPaymentData,
        code:
          data.code ??
          (await this.codeCounter.generate('RCT', 6, ledger.branchId)),
        paymentType:
          amountApplied > ledgerBalance
            ? PaymentType.Partial
            : advanceAmount > 0
              ? PaymentType.Full
              : (data.paymentType ?? PaymentType.Full),
        amount: amountApplied,
      });

      payments.push(await paymentRepo.save(payment));

      // Record any excess amount as an advance payment.
      if (advanceAmount > 0) {
        const advancedPayment = paymentRepo.create({
          ...commonPaymentData,
          code: await this.codeCounter.generate('RCT', 6, ledger.branchId),
          paymentType: PaymentType.Advance,
          amount: advanceAmount,
        });

        payments.push(await paymentRepo.save(advancedPayment));
      }

      await ledgerRepo.update(ledger.id!, {
        balance: newBalance,
        amountPaid: newAmountPaid,
        billStatus:
          newBalance === 0
            ? TransactionStatusEnum.PAID
            : TransactionStatusEnum.PARTIAL,
        updatedBy: createdBy,
      });

      return payments;
    });
  }

  async findAll(filter: PaymentFilterDto): Promise<{
    data: Payment[];
    total: number;
    page?: number;
    limit?: number;
    totalPages?: number;
  }> {
    const {
      search,
      ledgerId,
      paymentMethod,
      status = StatusType.Active,
      organizationId,
      branchId,
      startDate,
      endDate,
      page,
      limit,
    } = filter;

    const query = this.paymentRepo
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.ledger', 'ledger')
      .leftJoinAndSelect('ledger.student', 'student')
      .leftJoinAndSelect('ledger.guardian', 'guardian')
      .leftJoinAndSelect('ledger.teacher', 'teacher')
      .leftJoinAndSelect('ledger.staff', 'staff')
      .leftJoinAndSelect('ledger.contractor', 'contractor')
      .leftJoinAndSelect('student.person', 'studentPerson')
      .leftJoinAndSelect('guardian.person', 'guardianPerson')
      .leftJoinAndSelect('teacher.person', 'teacherPerson')
      .leftJoinAndSelect('staff.person', 'staffPerson');

    if (search) {
      query.andWhere(
        `(
          payment.code ILIKE :search OR
          payment.referenceNumber ILIKE :search OR
          payment.transactionId ILIKE :search OR
          payment.paymentMethod ILIKE :search OR
          payment.notes ILIKE :search
        )`,
        {
          search: `%${search}%`,
        },
      );
    }

    if (ledgerId) {
      query.andWhere('ledger.id = :ledgerId', { ledgerId });
    }

    if (paymentMethod) {
      query.andWhere('payment.paymentMethod = :paymentMethod', {
        paymentMethod,
      });
    }

    if (status == StatusType.Active || status == StatusType.Pending) {
      const validStatuses = [StatusType.Active, StatusType.Pending];
      query.andWhere('payment.status IN (:...validStatuses)', {
        validStatuses,
      });
    } else if (status == StatusType.Inactive) {
      query.andWhere('payment.status = :status', { status });
    }

    if (organizationId) {
      query.andWhere('payment.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (branchId) {
      query.andWhere('payment.branchId = :branchId', { branchId });
    }

    if (startDate) {
      query.andWhere('payment.paymentDate >= :startDate', {
        startDate,
      });
    }

    if (endDate) {
      query.andWhere('payment.paymentDate <= :endDate', {
        endDate,
      });
    }

    query.orderBy('payment.paymentDate', 'DESC');

    if (page && limit) {
      const skip = (page - 1) * limit;

      query.skip(skip).take(limit);

      const [data, total] = await query.getManyAndCount();

      return {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      total,
    };
  }

  async findOne(id: number): Promise<Payment> {
    const payment = await this.paymentRepo.findOne({
      where: { id },
      relations: [
        'ledger.student.person',
        'ledger.guardian.person',
        'ledger.teacher.person',
        'ledger.staff.person',
        'ledger.contractor',
      ],
    });

    if (!payment) {
      throw new NotFoundException(`Payment with ID ${id} not found`);
    }

    return payment;
  }

  async update(id: number, data: UpdatePaymentDto): Promise<Payment> {
    const payment = await this.findOne(id);

    if (data.ledgerId) {
      const ledger = await this.ledgerRepo.findOne({
        where: {
          id: data.ledgerId,
        },
      });

      if (!ledger) {
        throw new NotFoundException(
          `Ledger with ID ${data.ledgerId} not found`,
        );
      }

      payment.ledger = ledger;
    }

    if (data.code !== undefined) payment.code = data.code;

    if (data.amount !== undefined) payment.amount = data.amount;

    if (data.paymentMethod !== undefined)
      payment.paymentMethod = data.paymentMethod;

    if (data.paymentDate !== undefined)
      payment.paymentDate = new Date(data.paymentDate);

    if (data.referenceNumber !== undefined)
      payment.referenceNumber = data.referenceNumber;

    if (data.transactionId !== undefined)
      payment.transactionId = data.transactionId;

    if (data.notes !== undefined) payment.notes = data.notes;

    if (data.organizationId !== undefined)
      payment.organizationId = data.organizationId;

    if (data.branchId !== undefined) payment.branchId = data.branchId;

    if (data.status !== undefined)
      payment.status = data.status ?? StatusType.Active;

    if (data.createdBy !== undefined) payment.createdBy = data.createdBy;

    return await this.paymentRepo.save(payment);
  }

  async remove(id: number): Promise<void> {
    const payment = await this.findOne(id);

    await this.paymentRepo.remove(payment);
  }
}
