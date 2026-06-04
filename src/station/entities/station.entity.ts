import { StationBranch } from 'src/station-branch/entities/station-branch.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum StationType {
  FUEL = 'FUEL',
  GAS = 'GAS',
  ELECTRIC = 'ELECTRIC',
}

@Entity('stations')
export class Station {
  @PrimaryGeneratedColumn({ name: 'Station_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Name', type: 'varchar', length: 200, unique: true })
  name?: string;

  @Column({
    name: 'Station_Type',
    type: 'enum',
    enum: StationType,

  })
  type?: StationType;

  @Column({name:"Logo" , type: "text", nullable: true })
  logo?: string;

  @Column({name:"Website" , type: "varchar", length: 300, nullable: true })
  website?: string;

  @Column({name:"Support_Email", type: "varchar", length: 255, nullable: true })
  supportEmail?: string;

  @Column({name:"Support_Phone", type: "varchar", length: 20, nullable: true })
  supportPhone?: string;

 @Column({ name: 'Status', type: 'varchar', length: 45, default: 'Active' })
    status?: string;

    @Column({ name: 'CreatedBy', type: 'varchar', length: 45, default: null })
    createdBy?: string;

    @Column({ name: 'UpdatedBy', type: 'varchar', length: 45, default: null })
    updatedBy?: string;

  @OneToMany(
    () => StationBranch,
    (branch) => branch.station,
    { cascade: true },
  )
  branches?: StationBranch[];

//    @OneToMany(() => User, user => user.person, {nullable: true, onDelete:'CASCADE'})
//       user?: User[];

//   @OneToMany(
//     () => StationBranch,
//     (branch) => branch.station,
//     { cascade: true },
//   )
//   branches?: StationBranch[];

}