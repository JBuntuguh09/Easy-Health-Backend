import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { StationBranch } from './entities/station-branch.entity';
import { CreateStationBranchDto, NearbyFuelDto } from './dto/create-station-branch.dto';
import { UpdateStationBranchDto } from './dto/update-station-branch.dto';

@Injectable()
export class StationBranchService {
  constructor(
    @InjectRepository(StationBranch)
    private readonly stationBranchRepository: Repository<StationBranch>,
  ) {}

  async create(dto: CreateStationBranchDto) {
    const branch = this.stationBranchRepository.create({
      ...dto,
      station: { id: dto.stationId },
      lastUpdated: new Date().toISOString(),
    });

    return await this.stationBranchRepository.save(branch);
  }

  async findAll(
  query: {
    search?: string;
    page?: number;
    limit?: number;
    status?: string;
    startDate?: string;
    endDate?: string;
  },
) {
  const {
    search,
    page,
    limit,
    status,
    startDate,
    endDate,
  } = query;

  const qb = this.stationBranchRepository
    .createQueryBuilder('branch')
    .leftJoinAndSelect('branch.station', 'station');

  if (search) {
    qb.andWhere(
      `
      (
        branch.branchName ILIKE :search
        OR branch.city ILIKE :search
        OR branch.region ILIKE :search
        OR branch.country ILIKE :search
        OR station.name ILIKE :search
      )
    `,
      {
        search: `%${search}%`,
      },
    );
  }

  if (status) {
    qb.andWhere('branch.status = :status', {
      status,
    });
  }

  if (startDate) {
    qb.andWhere(
      'DATE(branch.lastUpdated) >= :startDate',
      {
        startDate,
      },
    );
  }

  if (endDate) {
    qb.andWhere(
      'DATE(branch.lastUpdated) <= :endDate',
      {
        endDate,
      },
    );
  }

  qb.orderBy('branch.id', 'DESC');

  // Pagination only if both are provided
  if (page && limit) {
    qb.skip((page - 1) * limit);
    qb.take(limit);
  }

  const [data, total] = await qb.getManyAndCount();

  return {
    success: true,
    total,
    page: page || null,
    limit: limit || null,
    data,
  };
}

  async findOne(id: number) {
    const branch = await this.stationBranchRepository.findOne({
      where: { id },
      relations: ['station'],
    });

    if (!branch) {
      throw new NotFoundException(
        `Station branch ${id} not found`,
      );
    }

    return branch;
  }

  async findByStation(stationId: number) {
    return await this.stationBranchRepository.find({
      where: { stationId },
      relations: ['station'],
    });
  }

  async update(
    id: number,
    dto: UpdateStationBranchDto,
  ) {
    const branch = await this.findOne(id);

    Object.assign(branch, dto);

    branch.lastUpdated = new Date().toISOString();

    return await this.stationBranchRepository.save(branch);
  }

  async remove(id: number) {
    const branch = await this.findOne(id);

    await this.stationBranchRepository.remove(branch);

    return {
      success: true,
      message: 'Branch deleted successfully',
    };
  }

  async findNearestBranches(
  latitude: number,
  longitude: number,
  limit = 10,
) {
  const branches =
    await this.stationBranchRepository
      .createQueryBuilder('branch')
      .leftJoinAndSelect('branch.station', 'station')
      .where('branch.latitude IS NOT NULL')
      .andWhere('branch.longitude IS NOT NULL')
      .addSelect(
        `
        (
          6371 * acos(
            cos(radians(:latitude))
            * cos(radians(branch.latitude))
            * cos(radians(branch.longitude) - radians(:longitude))
            + sin(radians(:latitude))
            * sin(radians(branch.latitude))
          )
        )
      `,
        'distance',
      )
      .setParameters({
        latitude,
        longitude,
      })
      .orderBy('distance', 'ASC')
      .limit(limit)
      .getRawAndEntities();

  return branches.entities.map(
    (branch, index) => ({
      ...branch,
      distanceKm: Number(
        branches.raw[index].distance,
      ).toFixed(2),
    }),
  );
}


async getNearestCheapest(dto: NearbyFuelDto) {
  const {
    latitude,
    longitude,
    type = 'super',
    limit,
  } = dto;

  let priceColumn = 'branch.superPrice';

  switch (type?.toLowerCase()) {
    case 'diesel':
      priceColumn = 'branch.dieselPrice';
      break;

    case 'gas':
      priceColumn = 'branch.gasPrice';
      break;
    
      case 'super':
      priceColumn = 'branch.superPrice';
      break;

    default:
      priceColumn = 'branch.superPrice';
  }

  const results = await this.stationBranchRepository
    .createQueryBuilder('branch')
    .leftJoinAndSelect('branch.station', 'station')

    .addSelect(
      `
      (
        6371 *
        acos(
          cos(radians(:latitude))
          * cos(radians(branch.latitude))
          * cos(
              radians(branch.longitude)
              - radians(:longitude)
            )
          + sin(radians(:latitude))
          * sin(radians(branch.latitude))
        )
      )
      `,
      'distance',
    )

    .where('branch.status = :status', {
      status: 'Active',
    })

    .andWhere(`${priceColumn} IS NOT NULL`)

    .setParameters({
      latitude,
      longitude,
    })

    .orderBy(priceColumn, 'ASC')
    .addOrderBy('distance', 'ASC')

    .limit(limit)

    .getRawAndEntities();

  return results.entities.map((branch, index) => ({
    ...branch,
    distanceKm: Number(
      results.raw[index].distance,
    ).toFixed(2),
    price:
      type === 'diesel'
        ? branch.dieselPrice
        : type === 'gas'
        ? branch.gasPrice
          : type === 'super'
        ? branch.superPrice
        : branch.superPrice,
  }));
}

}