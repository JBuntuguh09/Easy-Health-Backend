import { Category } from 'src/category/entities/category.entity';
import {
  LabResultTypeEnum,
  LabSectionEnum,
  SpecimenTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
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
 * One measurable component of a test, e.g. "Haemoglobin" in an FBC.
 * Reference ranges can differ by gender and age.
 */
export interface LabTestParameter {
  name: string;
  unit?: string;
  resultType: LabResultTypeEnum;
  /** Allowed values when resultType is Options */
  options?: string[];
  referenceRanges?: {
    gender?: 'Male' | 'Female' | 'All';
    ageMinYears?: number;
    ageMaxYears?: number;
    min?: number;
    max?: number;
    /** Free-text range, e.g. "Negative" or "< 200" */
    text?: string;
  }[];
  sortOrder?: number;
}

/**
 * Catalogue of lab tests a facility offers (the "menu").
 * Ordered tests for patients live in LabTest.
 */
@Entity('Lab_Test_List')
@Index(['organizationId', 'branchId', 'name'], { unique: true })
export class LabTestList {
  @PrimaryGeneratedColumn({ name: 'Lab_Test_List_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Test_Code', type: 'varchar', length: 50, unique: true })
  code?: string;

  @Column({ name: 'Name', type: 'varchar', length: 200 })
  name?: string;

  /** Short name shown on forms, e.g. "FBC" */
  @Column({ name: 'Short_Name', type: 'varchar', length: 50, nullable: true })
  shortName?: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description?: string;

  // ---------- Classification ----------
  @ManyToOne(() => Category, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'Category_Id' })
  category?: Category;

  @Column({ name: 'Category_Id', type: 'int', nullable: true })
  categoryId?: number;

  @Column({
    name: 'Lab_Section',
    type: 'varchar',
    length: 50,
    enum: LabSectionEnum,
    default: LabSectionEnum.OTHER,
  })
  labSection?: LabSectionEnum;

  // ---------- Specimen ----------
  @Column({
    name: 'Specimen_Type',
    type: 'varchar',
    length: 30,
    enum: SpecimenTypeEnum,
    default: SpecimenTypeEnum.WHOLE_BLOOD,
  })
  specimenType?: SpecimenTypeEnum;

  /** e.g. "EDTA (purple top)" */
  @Column({ name: 'Container', type: 'varchar', length: 100, nullable: true })
  container?: string;

  /** e.g. "3 mL" */
  @Column({
    name: 'Sample_Volume',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  sampleVolume?: string;

  @Column({ name: 'Method', type: 'varchar', length: 150, nullable: true })
  method?: string;

  // ---------- Results ----------
  @Column({ name: 'Parameters', type: 'jsonb', default: () => "'[]'" })
  parameters?: LabTestParameter[];

  // ---------- Patient preparation ----------
  @Column({ name: 'Requires_Fasting', type: 'boolean', default: false })
  requiresFasting?: boolean;

  @Column({ name: 'Fasting_Hours', type: 'int', nullable: true })
  fastingHours?: number;

  @Column({ name: 'Preparation_Instructions', type: 'text', nullable: true })
  preparationInstructions?: string;

  // ---------- Operations ----------
  /** Expected time from sample collection to result */
  @Column({
    name: 'Turnaround_Hours',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  turnaroundHours?: number;

  @Column({
    name: 'Price',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  price?: number;

  /** Insurance (e.g. NHIS) covers this test */
  @Column({ name: 'Insurance_Covered', type: 'boolean', default: false })
  insuranceCovered?: boolean;

  @Column({
    name: 'Insurance_Price',
    type: 'decimal',
    precision: 12,
    scale: 4,
    nullable: true,
  })
  insurancePrice?: number;

  @Column({ name: 'Sort_Order', type: 'int', default: 0 })
  sortOrder?: number;

  // ---------- Scope ----------
  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

  @Column({ name: 'Branch_Id', type: 'int', nullable: true })
  branchId?: number;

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
