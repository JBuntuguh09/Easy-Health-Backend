import { MeetingChannelEnum, StatusType } from 'src/common/enum/enums.enum';
import { Staff } from 'src/staff/entities/staff.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * The ways a consultation can take place (In Person, Video, Audio Call …).
 * One row per channel, shared by all staff.
 */
@Entity()
@Index(['name'], { unique: true })
export class MeetingMode {
  @PrimaryGeneratedColumn({ name: 'Meeting_Mode_Id', type: 'int' })
  id?: number;

  @Column({
    name: 'Meeting_Mode_Code',
    type: 'varchar',
    length: 50,
    unique: true,
  })
  code?: string;

  @Column({
    name: 'Name',
    type: 'varchar',
    length: 30,
    enum: MeetingChannelEnum,
    default: MeetingChannelEnum.AUDIO,
  }) 
  name?: MeetingChannelEnum;

  @Column({ name: 'Description', type: 'text', nullable: true })
  description?: string;

  /** Staff who offer this mode (join table Staff_Meeting_Mode) */
  @ManyToMany(() => Staff, (staff) => staff.meetingModes)
  staff?: Staff[];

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
