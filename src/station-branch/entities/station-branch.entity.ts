import { Station } from 'src/station/entities/station.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('station_branches')
export class StationBranch {
  @PrimaryGeneratedColumn({ name: 'Branch_Id', type: 'int' })
  id?: number;

  @ManyToOne(
    () => Station,
    (station) => station.branches,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'station_id' })
  station?: Station;

  @Column({ name: 'Station_Id', type: 'int' })
  stationId?: number;

  @Column({ name: 'Branch_Name', type: 'varchar', length: 100 })
  branchName?: string;

  @Column({ name: 'Address', type: 'text' })
  address?: string;

  @Column({ name: 'City', type: 'varchar', length: 100 })
  city?: string;

  @Column({ name: 'Region', type: 'varchar', length: 100 })
  region?: string;

  @Column({ name: 'Country', type: 'varchar', length: 100 })
  country?: string;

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

  @Column({ name: 'Phone_Number', type: 'varchar', length: 20, nullable: true })
  phoneNumber?: string;

  @Column({ name: 'Email', type: 'varchar', length: 255, nullable: true })
  email?: string;

  @Column({ name: 'Opening_Hours', type: 'varchar', length: 255, nullable: true })
  openingHours?: string;

  @Column({ name: 'Amenities', type: 'varchar',  length: 255, nullable: true })
  amenities?: string;
    // Example: ATM,Car Wash,Convenience Store

  @Column({ name: 'Manager_Name', type: 'varchar', length: 255, nullable: true })
  managerName?: string;


  @Column({name: "Has_Super", type: 'boolean',  default: false })
  hasSuper?: boolean;

  @Column({name: "Has_Diesel", type: 'boolean',  default: false })
  hasDiesel?: boolean;

  @Column({name: "Has_Gas", type: 'boolean', default: false })
  hasGas?: boolean;

  @Column({name: "Has_Electric_Charging", type: 'boolean',  default: false })
  hasElectricCharging?: boolean;

  @Column({name: "Number_Of_Charging_Points", type: "int", nullable: true })
  numberOfChargingPoints?: number;

  @Column({name: "Charging_Power_Kw", type: "decimal", precision: 10, scale: 2, nullable: true })
  chargingPowerKw?: number;

  @Column({ nullable: true })
  fuelTypes?: string;
  // Example: Super,Diesel,Gas
  @Column({name: "Super_Price", type: "decimal", precision: 10, scale: 2, nullable: true })
    superPrice?: number;
    @Column({name: "Diesel_Price", type: "decimal", precision: 10, scale: 2, nullable: true })
    dieselPrice?: number;
    @Column({name: "Gas_Price", type: "decimal", precision: 10, scale: 2, nullable: true })
    gasPrice?: number;


  @Column({name:"Last_Updated", type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
    lastUpdated?: string;

 @Column({ name: 'Status', type: 'varchar', length: 45, default: 'Active' })
    status?: string;

    @Column({ name: 'CreatedBy', type: 'varchar', length: 45, default: null })
    createdBy?: string;

    @Column({ name: 'UpdatedBy', type: 'varchar', length: 45, default: null })
    updatedBy?: string;
}