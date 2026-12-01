import { BranchTypeEnum, StatusType } from 'src/common/enum/enums.enum';
import { Organization } from 'src/organization/entities/organization.entity';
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

@Entity()
@Index(['organizationId', 'name'], { unique: true })
export class Branch {
  @PrimaryGeneratedColumn({ name: 'Branch_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Branch_Code', type: 'varchar', length: 50, unique: true })
  code?: string;

  @Column({ name: 'Name', type: 'varchar', length: 300 })
  name?: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description?: string;

  @Column({
    name: 'Branch_Type',
    type: 'varchar',
    length: 50,
    enum: BranchTypeEnum,
    default: BranchTypeEnum.CLINIC,
  })
  branchType?: BranchTypeEnum;

  /** Only one branch per organization can be the head office. */
  @Column({ name: 'Is_Head_Office', type: 'boolean', default: false })
  isHeadOffice?: boolean;

  // ---------- Organization (many branches → one organization) ----------
  @ManyToOne(() => Organization, (organization) => organization.branches, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Organization_Id' })
  organization?: Organization;

  /** Same column as the relation's FK, exposed for easy filtering. */
  @Column({ name: 'Organization_Id', type: 'int' })
  organizationId?: number;

  // ---------- Contact ----------
  @Column({ name: 'Email', type: 'varchar', length: 150, nullable: true })
  email?: string;

  @Column({ name: 'PhoneNumber', type: 'varchar', length: 15, nullable: true })
  phoneNumber?: string;

  @Column({ name: 'PhoneNumber2', type: 'varchar', length: 15, nullable: true })
  phoneNumber2?: string;

  // ---------- Location ----------
  @Column({ name: 'Address', type: 'varchar', length: 300, nullable: true })
  address?: string;

  @Column({ name: 'City', type: 'varchar', length: 100, nullable: true })
  city?: string;

  @Column({ name: 'Region', type: 'varchar', length: 100, nullable: true })
  region?: string;

  @Column({ name: 'Country', type: 'varchar', length: 100, nullable: true })
  country?: string;

  @Column({
    name: 'Digital_Address',
    type: 'varchar',
    length: 300,
    nullable: true,
  })
  digitalAddress?: string;

  @Column({
    name: 'Nearest_Landmark',
    type: 'varchar',
    length: 300,
    nullable: true,
  })
  nearestLandmark?: string;

  @Column({
    name: 'Latitude',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
  })
  latitude?: number;

  @Column({
    name: 'Longitude',
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
  })
  longitude?: number;

  // ---------- Operations ----------
  @Column({
    name: 'License_Number',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  licenseNumber?: string;

  @Column({ name: 'License_Expiry_Date', type: 'timestamp', nullable: true })
  licenseExpiryDate?: Date;

  /** 24h "HH:mm" */
  @Column({ name: 'Opening_Time', type: 'varchar', length: 5, nullable: true })
  openingTime?: string;

  /** 24h "HH:mm" */
  @Column({ name: 'Closing_Time', type: 'varchar', length: 5, nullable: true })
  closingTime?: string;

  @Column({ name: 'Is_24_Hours', type: 'boolean', default: false })
  is24Hours?: boolean;

  @Column({ name: 'Bed_Capacity', type: 'int', nullable: true })
  bedCapacity?: number;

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
