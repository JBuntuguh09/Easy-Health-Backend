import { PeriodType, StatusType } from 'src/common/enum/enums.enum';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class DataRetirement {
  @PrimaryGeneratedColumn({ name: 'Retirement_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Total_Students', type: 'int', default: 0 })
  totalStudents?: number;

  @Column({ name: 'Total_Teachers', type: 'int', default: 0 })
  totalTeachers?: number;

  @Column({ name: 'Total_Staff', type: 'int', default: 0 })
  totalStaff?: number;

  @Column({ name: 'Total_Contractors', type: 'int', default: 0 })
  totalContractors?: number;

  @Column({ name: 'Total_Guardins', type: 'int', default: 0 })
  totalGuardians?: number;

  @Column({ name: 'Total_Subjects', type: 'int', default: 0 })
  totalSubjects?: number;

  @Column({ name: 'Total_Grades', type: 'int', default: 0 })
  totalGrades?: number;

  @Column({ name: 'Total_Classrooms', type: 'int', default: 0 })
  totalClassrooms?: number;

  @Column({
    name: 'Total_Unpaid_Bills',
    type: 'decimal',
    precision: 20,
    scale: 4,
    default: 0,
  })
  totalUnpaidBills?: number;

  @Column({
    name: 'Total_Payments',
    type: 'decimal',
    precision: 20,
    scale: 4,
    default: 0,
  })
  totalPayments?: number;

  @Column({ name: 'Total_Attendance', type: 'int', default: 0 })
  totalAttendance?: number;

  @Column({ name: 'Retirement_Type', enum: PeriodType })
  retiremenType?: PeriodType;

  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

  @Column({ name: 'Branch_Id', type: 'int', nullable: true })
  branchId?: number;

  @Column({ name: 'Status', enum: StatusType, default: StatusType.Active })
  status?: StatusType;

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
