import { CategoryTypeEnum, StatusType } from 'src/common/enum/enums.enum';
import { Organization } from 'src/organization/entities/organization.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Groups drugs, lab tests, services, supplies … per organization.
 * Categories can be nested (e.g. Drug › Antibiotics › Penicillins).
 */
@Entity()
@Index(['organizationId', 'categoryType', 'parentId', 'name'], { unique: true })
export class Category {
  @PrimaryGeneratedColumn({ name: 'Category_Id', type: 'int' })
  id?: number;

  @Column({ name: 'Category_Code', type: 'varchar', length: 50, unique: true })
  code?: string;

  @Column({ name: 'Name', type: 'varchar', length: 150 })
  name?: string;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description?: string;

  /** What kind of items this category holds */
  @Column({
    name: 'Category_Type',
    type: 'varchar',
    length: 50,
    enum: CategoryTypeEnum,
    default: CategoryTypeEnum.OTHER,
  })
  categoryType?: CategoryTypeEnum;

  // ---------- Hierarchy ----------
  @ManyToOne(() => Category, (category) => category.children, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'Parent_Id' })
  parent?: Category;

  @Column({ name: 'Parent_Id', type: 'int', nullable: true })
  parentId?: number;

  @OneToMany(() => Category, (category) => category.parent)
  children?: Category[];

  // ---------- Display ----------
  @Column({ name: 'Sort_Order', type: 'int', default: 0 })
  sortOrder?: number;

  /** Hex colour for UI badges, e.g. #2E86DE */
  @Column({ name: 'Color', type: 'varchar', length: 7, nullable: true })
  color?: string;

  /** Icon name used by the frontend */
  @Column({ name: 'Icon', type: 'varchar', length: 50, nullable: true })
  icon?: string;

  // ---------- Scope ----------
  @ManyToOne(() => Organization, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'Organization_Id' })
  organization?: Organization;

  /** Null = global category available to every organization */
  @Column({ name: 'Organization_Id', type: 'int', nullable: true })
  organizationId?: number;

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
