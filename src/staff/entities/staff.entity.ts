import {
  EmploymentTypeEnum,
  StaffTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { MeetingMode } from 'src/meeting-mode/entities/meeting-mode.entity';
import { Organization } from 'src/organization/entities/organization.entity';
import { Person } from 'src/person/entities/person.entity';
import { StaffAvailability } from 'src/staff-availability/entities/staff-availability.entity';
import { StaffSchedule } from 'src/staff-schedule/entities/staff-schedule.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Staff {
  @PrimaryGeneratedColumn({ name: 'Staff_Id', type: 'int' })
  id?: number;

  @Column({
    name: 'Staff_Code',
    type: 'varchar',
    length: 50,
    unique: true,
    nullable: true,
  })
  code?: string;

  @ManyToOne(() => Person, (person) => person.staff, {
    cascade: true,
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Person_Id' })
  person?: Person;

  @Column({
    name: 'Staff_Type',
    type: 'varchar',
    length: 50,
    enum: StaffTypeEnum,
    default: StaffTypeEnum.OTHER,
  })
  staffType?: StaffTypeEnum;

  @Column({ name: 'Job_Title', type: 'varchar', length: 100, nullable: true })
  jobTitle?: string;

  @Column({ name: 'Department', type: 'varchar', length: 100, nullable: true })
  department?: string;

  @Column({
    name: 'Specialization',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  specialization?: string;

  @Column({
    name: 'License_Number',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  licenseNumber?: string;

  @Column({ name: 'License_Expiry_Date', type: 'timestamp', nullable: true })
  licenseExpiryDate?: Date;

  @Column({
    name: 'Employment_Type',
    type: 'varchar',
    length: 50,
    enum: EmploymentTypeEnum,
    default: EmploymentTypeEnum.FULL_TIME,
  })
  employmentType?: EmploymentTypeEnum;

  @Column({ name: 'Hire_Date', type: 'timestamp', nullable: true })
  hireDate?: Date;

  @Column({ name: 'Termination_Date', type: 'timestamp', nullable: true })
  terminationDate?: Date;

  @Column({
    name: 'Salary',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
    nullable: true,
  })
  salary?: number;

  @Column({
    name: 'Emergency_Contact_Name',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  emergencyContactName?: string;

  @Column({
    name: 'Emergency_Contact_Phone',
    type: 'varchar',
    length: 15,
    nullable: true,
  })
  emergencyContactPhone?: string;

  @Column({ name: 'Notes', type: 'text', nullable: true })
  notes?: string;

  @ManyToMany(() => Organization, (organization) => organization.staff)
  @JoinTable({
    name: 'Staff_Organization',
    joinColumn: { name: 'Staff_Id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'Organization_Id', referencedColumnName: 'id' },
  })
  organizations?: Organization[];

  /** Ways this staff member consults (clinic, video, phone …) */
  @ManyToMany(() => MeetingMode, (mode) => mode.staff)
  @JoinTable({
    name: 'Staff_Meeting_Mode',
    joinColumn: { name: 'Staff_Id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'Meeting_Mode_Id', referencedColumnName: 'id' },
  })
  meetingModes?: MeetingMode[];

  /** Shifts and time off (when they are at work) */
  @OneToMany(() => StaffSchedule, (schedule) => schedule.staff)
  schedules?: StaffSchedule[];

  /** Bookable consultation hours within those shifts */
  @OneToMany(() => StaffAvailability, (availability) => availability.staff)
  availabilities?: StaffAvailability[];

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
