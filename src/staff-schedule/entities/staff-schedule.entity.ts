import { Branch } from 'src/branch/entities/branch.entity';
import { timeColumnTransformer } from 'src/common/utils/schedule-time';
import {
  DayOfWeekEnum,
  ShiftTypeEnum,
  StaffScheduleTypeEnum,
  StatusType,
  TimeOffTypeEnum,
} from 'src/common/enum/enums.enum';
import { Staff } from 'src/staff/entities/staff.entity';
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
 * When a staff member works (or doesn't).
 *
 * - Recurring: every week on `dayOfWeek`, between `effectiveFrom`/`effectiveTo`
 * - One-Off:   a single shift on `date`
 * - Time Off:  unavailable from `date` to `endDate` (whole days unless
 *              start/end times are given)
 *
 * Bookable consultation hours within these shifts live in StaffAvailability.
 *
 * Times are "HH:mm" (24h). An `endTime` earlier than `startTime` means the
 * shift runs past midnight (e.g. a 20:00–08:00 night shift).
 */
@Entity('Staff_Schedule')
@Index(['staffId', 'scheduleType', 'dayOfWeek'])
@Index(['staffId', 'date'])
export class StaffSchedule {
  @PrimaryGeneratedColumn({ name: 'Staff_Schedule_Id', type: 'int' })
  id?: number;

  // ---------- Who / where ----------
  @ManyToOne(() => Staff, (staff) => staff.schedules, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Staff_Id' })
  staff?: Staff;

  @Column({ name: 'Staff_Id', type: 'int' })
  staffId?: number;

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

  // ---------- Kind ----------
  @Column({
    name: 'Schedule_Type',
    type: 'varchar',
    length: 20,
    enum: StaffScheduleTypeEnum,
    default: StaffScheduleTypeEnum.RECURRING,
  })
  scheduleType?: StaffScheduleTypeEnum;

  @Column({
    name: 'Shift_Type',
    type: 'varchar',
    length: 20,
    enum: ShiftTypeEnum,
    nullable: true,
  })
  shiftType?: ShiftTypeEnum;

  // ---------- Recurring ----------
  /** 0 = Sunday … 6 = Saturday (Recurring only) */
  @Column({
    name: 'Day_Of_Week',
    type: 'smallint',
    enum: DayOfWeekEnum,
    nullable: true,
  })
  dayOfWeek?: DayOfWeekEnum;

  /** First date the recurring shift applies ("YYYY-MM-DD") */
  @Column({ name: 'Effective_From', type: 'date', nullable: true })
  effectiveFrom?: string;

  /** Last date the recurring shift applies; null = open-ended */
  @Column({ name: 'Effective_To', type: 'date', nullable: true })
  effectiveTo?: string;

  // ---------- One-off / time off ----------
  /** One-Off: the shift date. Time Off: first day off. */
  @Column({ name: 'Date', type: 'date', nullable: true })
  date?: string;

  /** Time Off: last day off (inclusive). Defaults to `date`. */
  @Column({ name: 'End_Date', type: 'date', nullable: true })
  endDate?: string;

  @Column({
    name: 'Time_Off_Type',
    type: 'varchar',
    length: 30,
    enum: TimeOffTypeEnum,
    nullable: true,
  })
  timeOffType?: TimeOffTypeEnum;

  @Column({ name: 'Time_Off_Reason', type: 'text', nullable: true })
  timeOffReason?: string;

  // ---------- Hours ----------
  /** "HH:mm". Optional for Time Off (null = whole day). */
  @Column({
    name: 'Start_Time',
    type: 'time',
    nullable: true,
    transformer: timeColumnTransformer,
  })
  startTime?: string;

  /** "HH:mm". Earlier than startTime = ends the next day. */
  @Column({
    name: 'End_Time',
    type: 'time',
    nullable: true,
    transformer: timeColumnTransformer,
  })
  endTime?: string;

  /** Break inside the shift, e.g. lunch */
  @Column({
    name: 'Break_Start',
    type: 'time',
    nullable: true,
    transformer: timeColumnTransformer,
  })
  breakStart?: string;

  @Column({
    name: 'Break_End',
    type: 'time',
    nullable: true,
    transformer: timeColumnTransformer,
  })
  breakEnd?: string;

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
