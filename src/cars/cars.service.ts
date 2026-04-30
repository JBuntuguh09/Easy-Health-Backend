import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Car } from './entities/car.entity';
import { User } from 'src/auth/entities/user.entity';
import { CreateCarDto } from './dto/create-car.dto';
import { UpdateCarDto } from './dto/update-car.dto';

@Injectable()
export class CarsService {

    constructor(
        @InjectRepository(Car)
        private readonly carRepo: Repository<Car>,

        @InjectRepository(User)
        private readonly userRepo: Repository<User>,
    ) {}

    async create(dto: CreateCarDto): Promise<Car> {
        let user: User | null = null;

        if (dto.userId) {
            user = await this.userRepo.findOne({ where: { id: dto.userId } });
            if (!user) throw new NotFoundException("User not found");
        }

        const car = this.carRepo.create({
            ...dto,
            user: {id: dto.userId}, // associate user by ID
        });

        return await this.carRepo.save(car);
    }

    async findAll(): Promise<Car[]> {
        return await this.carRepo.find({
            relations: ['user'], // 👈 include user
            order: { createdDatetime: 'DESC' }
        });
    }

    async findOne(id: number): Promise<Car> {
        const car = await this.carRepo.findOne({
            where: { id },
            relations: ['user']
        });

        if (!car) throw new NotFoundException("Car not found");
        return car;
    }

    async update(id: number, dto: UpdateCarDto): Promise<Car> {
        const car = await this.findOne(id);

        if (dto.userId) {
            const user = await this.userRepo.findOne({ where: { id: dto.userId } });
            if (!user) throw new NotFoundException("User not found");
            car.user = user;
        }

        Object.assign(car, dto);
        return await this.carRepo.save(car);
    }

    async remove(id: number): Promise<void> {
        const car = await this.findOne(id);
        await this.carRepo.remove(car);
    }
}