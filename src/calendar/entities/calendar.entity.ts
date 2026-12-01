import { CalendarEventType } from 'src/common/enum/enums.enum';

import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('calendars')
export class Calendar {
  @PrimaryGeneratedColumn({ name: 'Calendar_Id', type: 'int' })
  id?: number;

  @Column({ length: 300, name: 'Title' })
  title?: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'Event_Date', type: 'timestamp' })
  eventDate?: string;

  @Column({ name: 'Start_Time', type: 'time', nullable: true })
  startTime?: string;

  @Column({ name: 'End_Time', type: 'time', nullable: true })
  endTime?: string;

  @Column({ name: 'Location', length: 300, nullable: true })
  location?: string;

  @Column({
    type: 'enum',
    enum: CalendarEventType,
    default: CalendarEventType.EVENT,
  })
  eventType?: CalendarEventType;

  @Column({ nullable: true })
  termId?: number;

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
