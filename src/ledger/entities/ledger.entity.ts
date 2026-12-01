import {
  LedgerTypeEnum,
  TransactionStatusEnum,
} from 'src/common/enum/enums.enum';
import { LedgerItem } from 'src/ledger-item/entities/ledger-item.entity';
import { Payment } from 'src/payment/entities/payment.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Ledger {
  @PrimaryGeneratedColumn({ name: 'Ledger_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Ledger_Code', type: 'varchar', length: 100 })
  code?: string;

  @Column({
    name: 'Ledger_Type',
    type: 'varchar',
    length: 100,
    nullable: true,
    enum: LedgerTypeEnum,
    default: LedgerTypeEnum.REVENUE,
  })
  ledgerType?: LedgerTypeEnum;

  @Column({ name: 'Ledger_Name', type: 'varchar', length: 100, nullable: true })
  ledgerName?: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description?: string;

  @Column({
    name: 'Total_Amount',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  totalAmount?: number;

  @Column({
    name: 'Balance',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  balance?: number;

  @Column({
    name: 'Amount_Paid',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  amountPaid?: number;

  @Column({
    name: 'Bill_Status',
    type: 'varchar',
    default: TransactionStatusEnum.UNPAID,
    enum: TransactionStatusEnum,
  })
  billStatus?: TransactionStatusEnum;

  @OneToMany(() => Payment, (payment) => payment.ledger)
  payments?: Payment[];

  @OneToMany(() => LedgerItem, (ledgerItem) => ledgerItem.ledger)
  ledgerItems?: LedgerItem[];

  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

  @Column({ name: 'Branch_Id', type: 'int', nullable: true })
  branchId?: number;

  @Column({ name: 'DueDate', type: 'timestamp', nullable: true })
  dueDate?: Date;

  @Column({ name: 'Status', type: 'varchar', length: 45, default: 'Active' })
  status?: string;

  @Column({ name: 'CreatedBy', type: 'varchar', length: 45, default: null })
  createdBy?: string;

  @Column({ name: 'UpdatedBy', type: 'varchar', length: 45, default: null })
  updatedBy?: string;

  @CreateDateColumn({
    name: 'CreatedDatetime',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdDatetime?: Date;

  @UpdateDateColumn({
    name: 'UpdatedDatetime',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedDatetime?: Date;
}
