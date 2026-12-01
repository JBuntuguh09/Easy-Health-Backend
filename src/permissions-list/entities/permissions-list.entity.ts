import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Permission } from 'src/permissions/entities/permission.entity';
import { Role } from 'src/role/entities/role.entity';
import { Organization } from 'src/organization/entities/organization.entity';

@Unique('UQ_PERMISSION_ASSEMBLY', [
  'name',
  'componentPath',
  'crudType',
  'organization',
])
@Entity({ name: 'Permissions_List' })
export class PermissionsList {
  @PrimaryGeneratedColumn({ name: 'Permission_List_Id', type: 'int' })
  id?: number;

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

  @ManyToOne(() => Organization, (organization) => organization.permissionsList)
  @JoinColumn({ name: 'Organization_Id' })
  organization?: Organization;

  @Column({
    name: 'Status',
    type: 'varchar',
    length: 25,
    default: 'Active',
  })
  status?: string;

  @Column({ name: 'CreatedBy', type: 'varchar', length: 45, nullable: true })
  createdBy?: string;

  @Column({ name: 'UpdatedBy', type: 'varchar', length: 45, nullable: true })
  updatedBy?: string;

  @CreateDateColumn({ name: 'CreatedDatetime', type: 'timestamp' })
  createdDatetime?: Date;

  @UpdateDateColumn({ name: 'UpdatedDatetime', type: 'timestamp' })
  updatedDatetime?: Date;
}
