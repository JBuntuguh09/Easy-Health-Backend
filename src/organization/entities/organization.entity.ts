import { Message } from 'src/message/entities/message.entity';
import { PermissionsList } from 'src/permissions-list/entities/permissions-list.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { Role } from 'src/role/entities/role.entity';

import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Organization {
  @PrimaryGeneratedColumn({ name: 'Organization_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Name', type: 'varchar', length: 300, nullable: false })
  name?: string;

  @Column({ name: 'Description', type: 'text', nullable: true, default: null })
  description?: string;

  @OneToMany(() => Role, (role) => role.organization)
  role?: Role[];

  @OneToMany(
    () => PermissionsList,
    (permissionsList) => permissionsList.organization,
  )
  permissionsList?: PermissionsList[];

  @OneToMany(() => Message, (message) => message.organization)
  message?: Message[];

  @ManyToMany(() => Staff, (staff) => staff.organizations)
  staff?: Staff[];

  @OneToMany(() => Branch, (branch) => branch.organization)
  branches?: Branch[];

  @Column({ name: 'Status', type: 'varchar', length: 45, default: 'Active' })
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
