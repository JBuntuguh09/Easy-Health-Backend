import { Appointment } from 'src/appointment/entities/appointment.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import {
  LabResultFlagEnum,
  LabTestPriorityEnum,
  LabTestStatusEnum,
  StatusType,
  TransactionStatusEnum,
} from 'src/common/enum/enums.enum';
import { Patient } from 'src/patient/entities/patient.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { LabTestItem } from './lab-test-item.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/** One parameter's result, with the reference range used at the time. */
export interface LabTestResult {
  parameterName: string;
  /** Stored as text; numeric results are parsed for flagging */
  value: string;
  unit?: string;
  referenceRange?: {
    min?: number;
    max?: number;
    text?: string;
  } | null;
  flag?: LabResultFlagEnum;
  comment?: string;
}

/**
 * A lab order for a patient. It holds one or more catalogue tests
 * (`items`); the sample, workflow and verification apply to the whole
 * order, while each item keeps its own price and results.
 */
@Entity('Lab_Test')
@Index(['patientId', 'orderedAt'])
@Index(['labTestStatus', 'branchId'])
export class LabTest {
  @PrimaryGeneratedColumn({ name: 'Lab_Test_Id', type: 'int' })
  id?: number;

  /** Lab order / requisition number */
  @Column({ name: 'Lab_Test_Code', type: 'varchar', length: 50, unique: true })
  code?: string;

  // ---------- Who ----------
  @ManyToOne(() => Patient, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'Patient_Id' })
  patient?: Patient;

  @Column({ name: 'Patient_Id', type: 'int' })
  patientId?: number;

  /** Visit this test was ordered during */
  @ManyToOne(() => Appointment, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Appointment_Id' })
  appointment?: Appointment;

  @Column({ name: 'Appointment_Id', type: 'int', nullable: true })
  appointmentId?: number;

  // ---------- Tests ----------
  @OneToMany(() => LabTestItem, (item) => item.labTest, { cascade: true })
  items?: LabTestItem[];

  // ---------- Request ----------
  @Column({
    name: 'Priority',
    type: 'varchar',
    length: 20,
    enum: LabTestPriorityEnum,
    default: LabTestPriorityEnum.ROUTINE,
  })
  priority?: LabTestPriorityEnum;

  /** Workflow state (Ordered → Sample Collected → … → Verified) */
  @Column({
    name: 'Lab_Test_Status',
    type: 'varchar',
    length: 30,
    enum: LabTestStatusEnum,
    default: LabTestStatusEnum.ORDERED,
  })
  labTestStatus?: LabTestStatusEnum;

  @ManyToOne(() => Staff, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Ordered_By_Id' })
  orderedBy?: Staff;

  @Column({ name: 'Ordered_By_Id', type: 'int', nullable: true })
  orderedById?: number;

  @Column({
    name: 'Ordered_At',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  orderedAt?: Date;

  /** Why the test was requested */
  @Column({ name: 'Clinical_Notes', type: 'text', nullable: true })
  clinicalNotes?: string;

  @Column({
    name: 'Provisional_Diagnosis',
    type: 'varchar',
    length: 300,
    nullable: true,
  })
  provisionalDiagnosis?: string;

  @Column({ name: 'Fasting_Confirmed', type: 'boolean', default: false })
  fastingConfirmed?: boolean;

  // ---------- Sample ----------
  /** Barcode / label on the specimen container */
  @Column({ name: 'Sample_Id', type: 'varchar', length: 100, nullable: true })
  sampleId?: string;

  @ManyToOne(() => Staff, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Collected_By_Id' })
  collectedBy?: Staff;

  @Column({ name: 'Collected_By_Id', type: 'int', nullable: true })
  collectedById?: number;

  @Column({ name: 'Collected_At', type: 'timestamp', nullable: true })
  collectedAt?: Date;

  @Column({ name: 'Received_At', type: 'timestamp', nullable: true })
  receivedAt?: Date;

  @Column({ name: 'Rejection_Reason', type: 'text', nullable: true })
  rejectionReason?: string;

  // ---------- Results (per test on the items) ----------
  /** True if any item has a Critical result — for alerts */
  @Column({ name: 'Has_Critical_Result', type: 'boolean', default: false })
  hasCriticalResult?: boolean;

  /** Overall interpretation of the order */
  @Column({ name: 'Result_Comment', type: 'text', nullable: true })
  resultComment?: string;

  @ManyToOne(() => Staff, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Performed_By_Id' })
  performedBy?: Staff;

  @Column({ name: 'Performed_By_Id', type: 'int', nullable: true })
  performedById?: number;

  @Column({ name: 'Completed_At', type: 'timestamp', nullable: true })
  completedAt?: Date;

  @ManyToOne(() => Staff, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Verified_By_Id' })
  verifiedBy?: Staff;

  @Column({ name: 'Verified_By_Id', type: 'int', nullable: true })
  verifiedById?: number;

  @Column({ name: 'Verified_At', type: 'timestamp', nullable: true })
  verifiedAt?: Date;

  // ---------- Cancellation ----------
  @Column({ name: 'Cancelled_At', type: 'timestamp', nullable: true })
  cancelledAt?: Date;

  @Column({ name: 'Cancelled_By', type: 'varchar', length: 45, nullable: true })
  cancelledBy?: string;

  @Column({ name: 'Cancellation_Reason', type: 'text', nullable: true })
  cancellationReason?: string;

  // ---------- Billing ----------
  /** Order total: sum of the item prices */
  @Column({
    name: 'Price',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  price?: number;

  /** Insurance requested; each item records whether it was covered */
  @Column({ name: 'Insurance_Applied', type: 'boolean', default: false })
  insuranceApplied?: boolean;

  @Column({
    name: 'Bill_Status',
    type: 'varchar',
    length: 30,
    enum: TransactionStatusEnum,
    default: TransactionStatusEnum.UNPAID,
  })
  billStatus?: TransactionStatusEnum;

  // ---------- Scope ----------
  @ManyToOne(() => Branch, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Branch_Id' })
  branch?: Branch;

  @Column({ name: 'Branch_Id', type: 'int', nullable: true })
  branchId?: number;

  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

  @Column({ name: 'Notes', type: 'text', nullable: true })
  notes?: string;

  // ---------- Audit ----------
  /** Record state (Active / Inactive), separate from labTestStatus */
  @Column({
    name: 'Status',
    type: 'varchar',
    length: 45,
    default: StatusType.Active,
  })
  status?: string;

  @Column({ name: 'CreatedBy', type: 'varchar', length: 45, default: null })
  createdBy?: string;

  @Column({ name: 'UpdatedBy', type: 'varchar', length: 45, default: null })
  updatedBy?: string;

  @CreateDateColumn({ name: 'CreatedDatetime', type: 'timestamp' })
  createdDatetime?: Date;

  @UpdateDateColumn({ name: 'UpdatedDatetime', type: 'timestamp' })
  updatedDatetime?: Date;
}
