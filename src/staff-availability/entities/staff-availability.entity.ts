import { Branch } from 'src/branch/entities/branch.entity';
import { timeColumnTransformer } from 'src/common/utils/schedule-time';
import {
  AppointmentTypeEnum,
  ConsultationModeEnum,
  DayOfWeekEnum,
  StaffAvailabilityTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { Staff } from 'src/staff/entities/staff.entity';
import { StaffSchedule } from 'src/staff-schedule/entities/staff-schedule.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Bookable consultation hours: when patients can book a staff member,
 * inside the shifts defined in StaffSchedule.
 *
 * e.g. a doctor works 08:00–16:00 (StaffSchedule) but sees booked patients
 * 09:00–12:00 in 20-minute slots (StaffAvailability).
 *
 * - Recurring:     every week on `dayOfWeek`, between effectiveFrom/To
 * - Specific Date: on `date` only (extra clinic, changed hours)
 *
 * Times are "HH:mm" (24h).
 */
@Entity('Staff_Availability')
@Index(['staffId', 'availabilityType', 'dayOfWeek'])
@Index(['staffId', 'date'])
export class StaffAvailability {
  @PrimaryGeneratedColumn({ name: 'Staff_Availability_Id', type: 'int' })
  id?: number;

  // ---------- Who ----------
  @ManyToOne(() => Staff, (staff) => staff.availabilities, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Staff_Id' })
  staff?: Staff;

  @Column({ name: 'Staff_Id', type: 'int' })
  staffId?: number;

  /** The shift these hours sit in (optional; checked against when set) */
  @ManyToOne(() => StaffSchedule, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Staff_Schedule_Id' })
  staffSchedule?: StaffSchedule;

  @Column({ name: 'Staff_Schedule_Id', type: 'int', nullable: true })
  staffScheduleId?: number;

  // ---------- When ----------
  @Column({
    name: 'Availability_Type',
    type: 'varchar',
    length: 20,
    enum: StaffAvailabilityTypeEnum,
    default: StaffAvailabilityTypeEnum.RECURRING,
  })
  availabilityType?: StaffAvailabilityTypeEnum;

  /** 0 = Sunday … 6 = Saturday (Recurring only) */
  @Column({
    name: 'Day_Of_Week',
    type: 'smallint',
    enum: DayOfWeekEnum,
    nullable: true,
  })
  dayOfWeek?: DayOfWeekEnum;

  @Column({ name: 'Effective_From', type: 'date', nullable: true })
  effectiveFrom?: string;

  /** null = open-ended */
  @Column({ name: 'Effective_To', type: 'date', nullable: true })
  effectiveTo?: string;

  /** Specific Date only */
  @Column({ name: 'Date', type: 'date', nullable: true })
  date?: string;

  @Column({
    name: 'Start_Time',
    type: 'time',
    transformer: timeColumnTransformer,
  })
  startTime?: string;

  @Column({
    name: 'End_Time',
    type: 'time',
    transformer: timeColumnTransformer,
  })
  endTime?: string;

  // ---------- Slots ----------
  @Column({ name: 'Slot_Duration_Minutes', type: 'int', default: 30 })
  slotDurationMinutes?: number;

  /** Gap left after each slot (notes, cleaning) */
  @Column({ name: 'Buffer_Minutes', type: 'int', default: 0 })
  bufferMinutes?: number;

  /** Patients per slot (> 1 for group sessions, e.g. antenatal classes) */
  @Column({ name: 'Max_Per_Slot', type: 'int', default: 1 })
  maxPerSlot?: number;

  /** Cap for the whole session; null = limited only by slots */
  @Column({ name: 'Max_Appointments', type: 'int', nullable: true })
  maxAppointments?: number;

  // ---------- What ----------
  /** Appointment types that can be booked here; empty = any */
  @Column({
    name: 'Appointment_Types',
    type: 'text',
    array: true,
    default: () => "'{}'",
  })
  appointmentTypes?: AppointmentTypeEnum[];

  @Column({
    name: 'Consultation_Mode',
    type: 'varchar',
    length: 20,
    enum: ConsultationModeEnum,
    default: ConsultationModeEnum.IN_PERSON,
  })
  consultationMode?: ConsultationModeEnum;

  /** Default link for virtual consultations in this session */
  @Column({
    name: 'Meeting_Link',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  meetingLink?: string;

  @Column({
    name: 'Consultation_Fee',
    type: 'decimal',
    precision: 12,
    scale: 4,
    nullable: true,
  })
  consultationFee?: number;

  // ---------- Booking rules ----------
  /** How many days ahead patients can book */
  @Column({ name: 'Booking_Window_Days', type: 'int', default: 30 })
  bookingWindowDays?: number;

  /** Minimum notice before a slot can be booked */
  @Column({ name: 'Min_Notice_Hours', type: 'int', default: 0 })
  minNoticeHours?: number;

  @Column({ name: 'Allow_Walk_Ins', type: 'boolean', default: false })
  allowWalkIns?: boolean;

  /** Shown to patients when booking, e.g. "Paediatrics only" */
  @Column({ name: 'Public_Note', type: 'varchar', length: 300, nullable: true })
  publicNote?: string;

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

  @Column({ name: 'Notes', type: 'text', nullable: true })
  notes?: string;

  // ---------- Audit ----------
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
