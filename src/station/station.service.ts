import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Station } from './entities/station.entity';
import { CreateStationDto } from './dto/create-station.dto';
import { UpdateStationDto } from './dto/update-station.dto';

@Injectable()
export class StationService {
  constructor(
    @InjectRepository(Station)
    private readonly stationRepository: Repository<Station>,
  ) {}

  async create(dto: CreateStationDto) {
    const exists = await this.stationRepository.findOne({
      where: {
        name: dto.name,
      },
    });

    if (exists) {
      throw new ConflictException(
        'Station already exists',
      );
    }

    const station =
      this.stationRepository.create(dto);

    return await this.stationRepository.save(
      station,
    );
  }

  async findAll() {
    return await this.stationRepository.find({
      relations: ['branches'],
      order: {
        id: 'DESC',
      },
    });
  }

  async findOne(id: number) {
    const station =
      await this.stationRepository.findOne({
        where: { id },
        relations: ['branches'],
      });

    if (!station) {
      throw new NotFoundException(
        `Station ${id} not found`,
      );
    }

    return station;
  }

  async update(
    id: number,
    dto: UpdateStationDto,
  ) {
    const station = await this.findOne(id);

    Object.assign(station, dto);

    return await this.stationRepository.save(
      station,
    );
  }

  async remove(id: number) {
    const station = await this.findOne(id);

    await this.stationRepository.remove(
      station,
    );

    return {
      success: true,
      message: 'Station deleted successfully',
    };
  }
}