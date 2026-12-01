import { Ledger } from 'src/ledger/entities/ledger.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class LedgerItem {
  @PrimaryGeneratedColumn({
    name: 'Ledger_Item_Id',
    type: 'int',
  })
  id?: number;

  @Column({ name: 'Item_Name', type: 'varchar', length: 300 })
  itemName?: string;

  @Column({ name: 'Type', type: 'varchar', length: 300 })
  type?: string;

  @Column({
    name: 'Amount',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: 0,
  })
  amount?: number;

  @Column({ name: 'Priority', type: 'int', default: 0 })
  priority?: number;

  @ManyToOne(() => Ledger, (ledger) => ledger.ledgerItems, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'Ledger_Id' })
  ledger?: Ledger;

  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

  @Column({ name: 'Branch_Id', type: 'int', nullable: true })
  branchId?: number;

  @Column({ name: 'Status', type: 'varchar', length: 45, default: 'Active' })
  status?: string;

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
