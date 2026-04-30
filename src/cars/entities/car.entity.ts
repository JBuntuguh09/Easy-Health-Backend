import { User } from "src/auth/entities/user.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity('cars')
export class Car {

    @PrimaryGeneratedColumn({name:'Car_Id', type:'bigint'})
    id?: number;

    @Column({name:'Name', type:'varchar', length:400, nullable:true})
    name?: string;

    @Column({name:'Make', type:'varchar', length:100, nullable:true})
    make?: string;

    @Column({name:'Model', type:'varchar', length:100, nullable:true})
    model?: string;

    @Column({name:'Year', type:'int', nullable:true})
    year?: number;

    @Column({name:'Color', type:'varchar', length:50, nullable:true})
    color?: string;

    @Column({name:'Fuel_Type', type:'varchar', length:30, nullable:true})
    fuelType?: string;

    @ManyToOne(() => User, user => user.cars, {nullable: true, onDelete:'CASCADE'})
    @JoinColumn({ name: "User_Id" })
    user?: User;

     @Column({ name: 'Status', type: 'varchar', length: 45, default: 'Active' })
     status?: string;

     @Column({ name: 'CreatedBy', type: 'varchar', length: 45, default: null })
     createdBy?: string;

     @Column({ name: 'UpdatedBy', type: 'varchar', length: 45, default: null })
     updatedBy?: string;

     @Column({ name: 'CreatedDatetime', type: 'timestamp', default: () => "CURRENT_TIMESTAMP" })
     createdDatetime?: Date;

     @Column({ name: 'UpdatedDatetime', type: 'timestamp', default: () => "CURRENT_TIMESTAMP", onUpdate: "CURRENT_TIMESTAMP" })
     updatedDatetime?: Date;

}
