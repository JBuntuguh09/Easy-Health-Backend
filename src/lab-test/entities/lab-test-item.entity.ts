import { SpecimenTypeEnum } from 'src/common/enum/enums.enum';
import { LabTestList } from 'src/lab-test-list/entities/lab-test-list.entity';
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
import { LabTest, type LabTestResult } from './lab-test.entity';

/**
 * One catalogue test on a lab order. Name, code, specimen and price are
 * copied at order time so later catalogue edits don't change history.
 */
@Entity('Lab_Test_Item')
@Index(['labTestId', 'labTestListId'], { unique: true })
export class LabTestItem {
  @PrimaryGeneratedColumn({ name: 'Lab_Test_Item_Id', type: 'int' })
  id?: number;

  @ManyToOne(() => LabTest, (labTest) => labTest.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Lab_Test_Id' })
  labTest?: LabTest;

  @Column({ name: 'Lab_Test_Id', type: 'int' })
  labTestId?: number;

  @ManyToOne(() => LabTestList, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'Lab_Test_List_Id' })
  labTestList?: LabTestList;

  @Column({ name: 'Lab_Test_List_Id', type: 'int' })
  labTestListId?: number;

  // ---------- Snapshot of the catalogue entry ----------
  @Column({ name: 'Test_Name', type: 'varchar', length: 200 })
  testName?: string;

  @Column({ name: 'Test_Code', type: 'varchar', length: 50, nullable: true })
  testCode?: string;

  @Column({
    name: 'Specimen_Type',
    type: 'varchar',
    length: 30,
    enum: SpecimenTypeEnum,
    nullable: true,
  })
  specimenType?: SpecimenTypeEnum;

  // ---------- Billing ----------
  @Column({
    name: 'Price',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  price?: number;

  /** Billed at the catalogue insurance price */
  @Column({ name: 'Insurance_Applied', type: 'boolean', default: false })
  insuranceApplied?: boolean;

  // ---------- Results ----------
  @Column({ name: 'Results', type: 'jsonb', default: () => "'[]'" })
  results?: LabTestResult[];

  @Column({ name: 'Has_Critical_Result', type: 'boolean', default: false })
  hasCriticalResult?: boolean;

  @Column({ name: 'Sort_Order', type: 'int', default: 0 })
  sortOrder?: number;

  @CreateDateColumn({ name: 'CreatedDatetime', type: 'timestamp' })
  createdDatetime?: Date;

  @UpdateDateColumn({ name: 'UpdatedDatetime', type: 'timestamp' })
  updatedDatetime?: Date;
}
