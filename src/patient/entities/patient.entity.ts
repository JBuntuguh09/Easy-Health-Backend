import {
  BloodGroupEnum,
  GenotypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { Person } from 'src/person/entities/person.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Patient {
  @PrimaryGeneratedColumn({ name: 'Patient_Id', type: 'int' })
  id?: number;

  /** Hospital / folder number */
  @Column({ name: 'Patient_Code', type: 'varchar', length: 50, unique: true })
  code?: string;

  /** Personal details (name, contact, DOB, gender, address …) */
  @OneToOne(() => Person, (person) => person.patient, {
    cascade: true,
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'Person_Id' })
  person?: Person;

  @Column({
    name: 'Registration_Date',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  registrationDate?: Date;

  @Column({ name: 'Occupation', type: 'varchar', length: 150, nullable: true })
  occupation?: string;

  // ---------- Medical profile ----------
  @Column({
    name: 'Blood_Group',
    type: 'varchar',
    length: 10,
    enum: BloodGroupEnum,
    default: BloodGroupEnum.UNKNOWN,
  })
  bloodGroup?: BloodGroupEnum;

  @Column({
    name: 'Genotype',
    type: 'varchar',
    length: 10,
    enum: GenotypeEnum,
    default: GenotypeEnum.UNKNOWN,
    nullable: true
  })
  genotype?: GenotypeEnum;

  /** centimetres */
  @Column({
    name: 'Height_Cm',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  heightCm?: number;

  /** kilograms */
  @Column({
    name: 'Weight_Kg',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  weightKg?: number;

  @Column({
    name: 'Allergies',
    type: 'text',
    array: true,
    default: () => "'{}'",
  })
  allergies?: string[];

  @Column({
    name: 'Chronic_Conditions',
    type: 'text',
    array: true,
    default: () => "'{}'",
    nullable: true
  })
  chronicConditions?: string[];

  @Column({
    name: 'Current_Medications',
    type: 'text',
    array: true,
    default: () => "'{}'",
  })
  currentMedications?: string[];

  @Column({ name: 'Disabilities', type: 'text', nullable: true })
  disabilities?: string;

  // ---------- Insurance ----------
  @Column({
    name: 'Insurance_Provider',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  insuranceProvider?: string;

  @Column({
    name: 'Insurance_Number',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  insuranceNumber?: string;

  @Column({ name: 'Insurance_Expiry_Date', type: 'timestamp', nullable: true })
  insuranceExpiryDate?: Date;

  // ---------- Emergency contact / next of kin ----------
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

  @Column({
    name: 'Emergency_Contact_Relationship',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  emergencyContactRelationship?: string;

  // ---------- Other ----------
  @Column({ name: 'Is_Deceased', type: 'boolean', default: false })
  isDeceased?: boolean;

  @Column({ name: 'Date_Of_Death', type: 'timestamp', nullable: true })
  dateOfDeath?: Date;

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
