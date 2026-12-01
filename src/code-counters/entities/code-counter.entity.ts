import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

@Entity('code_counters')
@Unique(['prefix', 'year', 'branchId'])
export class CodeCounter {
  @PrimaryGeneratedColumn()
  id?: number;

  @Column()
  prefix?: string;

  @Column()
  year?: number;

  @Column({ default: null, nullable: true })
  branchId?: number;

  @Column({ default: 0 })
  lastNumber?: number;
}
