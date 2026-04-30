import { ActivityLog } from "src/activity-log/entities/activity-log.entity";
import { Car } from "src/cars/entities/car.entity";
import { Message } from "src/message/entities/message.entity";
import { Person } from "src/person/entities/person.entity";
import { Role } from "src/role/entities/role.entity";
import { 
  Column, Entity, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn,
  ManyToOne, OneToMany, OneToOne, JoinColumn 
} from "typeorm";



@Entity()
export class User {

  @PrimaryGeneratedColumn({ name: 'User_Id', type: 'int' })
  id!: number;

  @Column({ name: 'Username', unique: true, length: 50 })
  username!: string;

  @Column({ name: 'Email', unique: true, length: 100 })
  email!: string;

  @Column({ name: 'Password', length: 255, select: false })
  password!: string;

  @Column({ name: 'Level', default: "Driver" })
  level!: string;

  @Column({ name: 'Has_Logged_In_Before', default: "No" })
  hasLoggedInBefore!: string;

  @Column({ name: 'First_Login_Datetime', type: 'timestamp', nullable: true })
  firstLoginDateTime?: Date;

  @Column({ name: 'Status', default: 'Active' })
  status!: string;

  @Column({ name: "Last_Reset_Password_Date", type: "timestamp", nullable: true })
  lastResetPasswordDate?: Date;

  @Column({ name: "Last_Reset_Password_By", nullable: true })
  lastResetPasswordBy?: string;

  @Column({ name: "Last_Reset_Password_By_Id", nullable: true })
  lastResetPasswordById?: number;

  // 🔗 Relations
  @ManyToOne(() => Person, person => person.user)
  @JoinColumn({ name: "Person_Id" })
  person!: Person;

  @ManyToOne(() => Role, role => role.user)
  @JoinColumn({ name: "Role_Id" })
  role!: Role;

  @OneToMany(() => ActivityLog, activityLog => activityLog.user)
  activityLog?: ActivityLog[];

  @OneToMany(() => Car, car => car.user)
  cars?: Car[];

  @OneToMany(() => Message, message => message.fromUser)
  message?: Message[];

  // 🧾 Audit
  @Column({ name: 'CreatedBy', nullable: true })
  createdBy!: string;

  @Column({ name: 'UpdatedBy', nullable: true })
  updatedBy!: string;

  @CreateDateColumn({ name: 'CreatedDatetime' })
  createdDatetime!: Date;

  @UpdateDateColumn({ name: 'UpdatedDatetime' })
  updatedDatetime!: Date;
}
