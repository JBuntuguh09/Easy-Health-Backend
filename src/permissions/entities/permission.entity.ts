import { PermissionsList } from 'src/permissions-list/entities/permissions-list.entity';
import { Role } from 'src/role/entities/role.entity';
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

@Index(['role', 'permissionListId'], { unique: true })
@Entity()
export class Permission {
  @PrimaryGeneratedColumn({ name: 'Permission_Id', type: 'int' })
  id?: number;

  @ManyToOne(() => Role, (role) => role.permission, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'Role_Id' })
  role?: Role;

  @Column({ name: 'Permission_List_Id', type: 'int' })
  permissionListId?: number;

  @Column({ name: 'Name', type: 'varchar', length: 100 })
  name?: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description?: string;

  @Column({
    name: 'Component_Name',
    type: 'varchar',
    length: 100,
    default: 'Home',
  })
  componentName?: string;

  @Column({
    name: 'Component_Type',
    type: 'varchar',
    length: 25,
    default: 'Page',
  })
  componentType?: string;

  @Column({
    name: 'Component_Path',
    type: 'varchar',
    length: 300,
    default: 'home',
  })
  componentPath?: string;

  @Column({
    name: 'CRUD_Type',
    type: 'varchar',
    length: 25,
    default: 'GET',
  })
  crudType?: string;

  @Column({
    name: 'Status',
    type: 'varchar',
    length: 25,
    nullable: false,
    default: 'Active',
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
