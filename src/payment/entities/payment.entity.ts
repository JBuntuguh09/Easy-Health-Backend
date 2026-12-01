import {
  PaymentMethod,
  PaymentType,
  StatusType,
} from 'src/common/enum/enums.enum';
import { Ledger } from 'src/ledger/entities/ledger.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Payment {
  @PrimaryGeneratedColumn({ name: 'Payment_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Payment_Code', type: 'varchar', length: 100 })
  code?: string;

  @ManyToOne(() => Ledger, (ledger) => ledger.payments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Ledger_Id' })
  ledger?: Ledger;

  @Column({
    name: 'Payment_Description',
    type: 'text',
    nullable: true,
  })
  description?: string;

  @Column({
    name: 'Payer_Name',
    type: 'varchar',
    length: 300,
    default: 'John Doe',
  })
  payerName?: string;

  @Column({
    name: 'Payer_Contact',
    type: 'varchar',
    length: 300,
    default: '0548255903',
  })
  payerContact?: string;

  @Column({
    name: 'Payer_Email',
    type: 'varchar',
    length: 300,
    default: 'john.doe@example.com',
  })
  payerEmail?: string;

  @Column({
    name: 'Payment_Currency',
    type: 'varchar',
    length: 10,
    default: 'GHS',
  })
  currency?: string;

  @Column({
    name: 'Payment_Amount',
    type: 'decimal',
    precision: 12,
    scale: 4,
  })
  amount?: number;

  @Column({
    name: 'Payment_Method',
    type: 'varchar',
    enum: PaymentMethod,
    default: PaymentMethod.Cash,
  })
  paymentMethod?: PaymentMethod;
  // Cash | Bank | Mobile Money | Card | Cheque | Online

  @Column({
    name: 'Payment_Type',
    type: 'varchar',
    length: 50,
    enum: PaymentType,
    default: PaymentType.Full,
  })
  paymentType?: PaymentType;
  // Full Payment | Refund | Part Payment | Advance Payment | Deposit | Prepayment | Overpayment

  @Column({
    name: 'Payment_Date',
    type: 'timestamp',
  })
  paymentDate?: Date;

  @Column({
    name: 'Reference_Number',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  referenceNumber?: string;

  @Column({
    name: 'Transaction_Id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  transactionId?: string;

  @Column({
    name: 'Notes',
    type: 'text',
    nullable: true,
  })
  notes?: string;

  @Column({
    name: 'Organization_Id',
    type: 'int',
    nullable: true,
  })
  organizationId?: number;

  @Column({
    name: 'Branch_Id',
    type: 'int',
    nullable: true,
  })
  branchId?: number;

  @Column({
    name: 'Status',
    enum: StatusType,
    default: StatusType.Active,
  })
  status?: StatusType;

  @Column({
    name: 'CreatedBy',
    type: 'varchar',
    length: 45,
    nullable: true,
  })
  createdBy?: string;

  @Column({
    name: 'UpdatedBy',
    type: 'varchar',
    length: 45,
    nullable: true,
  })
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
