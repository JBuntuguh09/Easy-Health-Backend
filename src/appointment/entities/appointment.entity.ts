import { Branch } from 'src/branch/entities/branch.entity';
import {
  AppointmentContactTypeEnum,
  AppointmentPriorityEnum,
  AppointmentStatusEnum,
  AppointmentTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { Patient } from 'src/patient/entities/patient.entity';
import { Staff } from 'src/staff/entities/staff.entity';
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

@Entity()
@Index(['staffId', 'startTime'])
@Index(['patientId', 'startTime'])
@Index(['relatedAppointmentId'])
export class Appointment {
  @PrimaryGeneratedColumn({ name: 'Appointment_Id', type: 'int' })
  id?: number;

  @Column({
    name: 'Appointment_Code',
    type: 'varchar',
    length: 50,
    unique: true,
  })
  code?: string;

  // ---------- Who ----------
  @ManyToOne(() => Patient, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'Patient_Id' })
  patient?: Patient;

  @Column({ name: 'Patient_Id', type: 'int' })
  patientId?: number;

  /** Doctor / nurse / practitioner attending to the patient */
  @ManyToOne(() => Staff, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Staff_Id' })
  staff?: Staff;

  @Column({ name: 'Staff_Id', type: 'int', nullable: true })
  staffId?: number;

  // ---------- Where ----------
  @ManyToOne(() => Branch, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Branch_Id' })
  branch?: Branch;

  @Column({ name: 'Branch_Id', type: 'int', nullable: true })
  branchId?: number;

  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

  @Column({ name: 'Department', type: 'varchar', length: 100, nullable: true })
  department?: string;

  @Column({ name: 'Room', type: 'varchar', length: 50, nullable: true })
  room?: string;

  // ---------- When ----------
  @Column({ name: 'Start_Time', type: 'timestamp' })
  startTime?: Date;

  @Column({ name: 'End_Time', type: 'timestamp', nullable: true })
  endTime?: Date;

  @Column({ name: 'Duration_Minutes', type: 'int', default: 30 })
  durationMinutes?: number;

  // ---------- What ----------
  @Column({
    name: 'Appointment_Type',
    type: 'varchar',
    length: 50,
    enum: AppointmentTypeEnum,
    default: AppointmentTypeEnum.CONSULTATION,
  })
  appointmentType?: AppointmentTypeEnum;

  @Column({
    name: 'Priority',
    type: 'varchar',
    length: 20,
    enum: AppointmentPriorityEnum,
    default: AppointmentPriorityEnum.NORMAL,
  })
  priority?: AppointmentPriorityEnum;

  /** Workflow state (Scheduled → Checked In → Completed …) */
  @Column({
    name: 'Appointment_Status',
    type: 'varchar',
    length: 30,
    enum: AppointmentStatusEnum,
    default: AppointmentStatusEnum.SCHEDULED,
  })
  appointmentStatus?: AppointmentStatusEnum;

  @Column({ name: 'Reason', type: 'text', nullable: true })
  reason?: string;

  @Column({ name: 'Symptoms', type: 'text', nullable: true })
  symptoms?: string;

  @Column({ name: 'Notes', type: 'text', nullable: true })
  notes?: string;

  // ---------- Virtual ----------
  @Column({ name: 'Is_Virtual', type: 'boolean', default: false })
  isVirtual?: boolean;

  @Column({
    name: 'Meeting_Link',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  meetingLink?: string;

  /** Video / Audio Call / Chat; set only on virtual appointments */
  @Column({
    name: 'Contact_Type',
    type: 'varchar',
    length: 20,
    enum: AppointmentContactTypeEnum,
    nullable: true,
  })
  contactType?: AppointmentContactTypeEnum | null;

  /** Number to reach the patient on (defaults to the patient's phone for audio calls) */
  @Column({
    name: 'Contact_Phone',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  contactPhone?: string | null;

  // ---------- Related ----------
  /** Earlier appointment this one follows up on / relates to (same patient) */
  @ManyToOne(() => Appointment, (a) => a.relatedAppointments, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'Related_Appointment_Id' })
  relatedAppointment?: Appointment;

  @Column({ name: 'Related_Appointment_Id', type: 'int', nullable: true })
  relatedAppointmentId?: number | null;

  /** Appointments that point back to this one */
  @OneToMany(() => Appointment, (a) => a.relatedAppointment)
  relatedAppointments?: Appointment[];

  // ---------- Lifecycle timestamps ----------
  @Column({ name: 'Checked_In_At', type: 'timestamp', nullable: true })
  checkedInAt?: Date;

  @Column({ name: 'Completed_At', type: 'timestamp', nullable: true })
  completedAt?: Date;

  @Column({ name: 'Cancelled_At', type: 'timestamp', nullable: true })
  cancelledAt?: Date;

  @Column({ name: 'Cancelled_By', type: 'varchar', length: 45, nullable: true })
  cancelledBy?: string;

  @Column({ name: 'Cancellation_Reason', type: 'text', nullable: true })
  cancellationReason?: string;

  /** Set on the new appointment when one is rescheduled */
  @ManyToOne(() => Appointment, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Rescheduled_From_Id' })
  rescheduledFrom?: Appointment;

  @Column({ name: 'Rescheduled_From_Id', type: 'int', nullable: true })
  rescheduledFromId?: number;

  @Column({ name: 'Reminder_Sent', type: 'boolean', default: false })
  reminderSent?: boolean;

  // ---------- Audit ----------
  /** Record state (Active / Inactive), separate from appointmentStatus */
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
