import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager, Not, Repository } from 'typeorm';
import { User } from 'src/auth/entities/user.entity';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import { StatusType } from 'src/common/enum/enums.enum';
import { Organization } from 'src/organization/entities/organization.entity';
import { CreateBranchDto, FilterBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';
import { Branch } from './entities/branch.entity';

@Injectable()
export class BranchService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    @InjectRepository(Organization)
    private readonly organizationRepo: Repository<Organization>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateBranchDto, user?: User) {
    await this.assertOrganizationExists(dto.organizationId);

    const createdBy =
      dto.createdBy ?? user?.username ?? user?.id?.toString() ?? 'system';
    const code = dto.code ?? (await this.codeCounter.generate('BRN', 6));
    const { licenseExpiryDate, ...rest } = dto;

    const id = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Branch);

      const saved = await repo.save(
        repo.create({
          ...rest,
          code,
          licenseExpiryDate: this.toDate(licenseExpiryDate),
          status: dto.status ?? StatusType.Active,
          createdBy,
        }),
      );

      if (saved.isHeadOffice) {
        await this.clearOtherHeadOffices(manager, saved);
      }
      return saved.id!;
    });

    return this.findOne(id);
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterBranchDto) {
    const {
      search,
      organizationId,
      branchType,
      city,
      region,
      status,
      page,
      limit,
    } = filter;

    const query = this.branchRepo
      .createQueryBuilder('branch')
      .leftJoinAndSelect('branch.organization', 'organization');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('branch.code ILIKE :search')
            .orWhere('branch.name ILIKE :search')
            .orWhere('branch.city ILIKE :search')
            .orWhere('branch.region ILIKE :search')
            .orWhere('branch.email ILIKE :search')
            .orWhere('branch.phoneNumber ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }
    if (organizationId)
      query.andWhere('branch.organizationId = :organizationId', {
        organizationId,
      });
    if (branchType)
      query.andWhere('branch.branchType = :branchType', { branchType });
    if (city) query.andWhere('branch.city ILIKE :city', { city });
    if (region) query.andWhere('branch.region ILIKE :region', { region });
    if (status && status !== StatusType.All)
      query.andWhere('branch.status = :status', { status });

    query
      .orderBy('branch.isHeadOffice', 'DESC')
      .addOrderBy('branch.name', 'ASC');

    if (page && limit) {
      query.skip((page - 1) * limit).take(limit);
      const [data, total] = await query.getManyAndCount();
      return { data, total, page, limit, lastPage: Math.ceil(total / limit) };
    }

    const data = await query.getMany();
    return { data, total: data.length };
  }

  /** All branches of one organization. */
  async findByOrganization(organizationId: number) {
    await this.assertOrganizationExists(organizationId);
    return this.findAll({ organizationId });
  }

  // ================= FIND ONE =================
  async findOne(id: number) {
    const branch = await this.branchRepo.findOne({
      where: { id },
      relations: ['organization'],
    });
    if (!branch) throw new NotFoundException(`Branch with ID ${id} not found`);
    return branch;
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdateBranchDto, user?: User) {
    const branch = await this.findOne(id);

    if (
      dto.organizationId !== undefined &&
      dto.organizationId !== branch.organizationId
    ) {
      await this.assertOrganizationExists(dto.organizationId);
    }

    const { licenseExpiryDate, ...rest } = dto;
    delete rest.createdBy;

    Object.assign(branch, rest, {
      updatedBy: user?.username ?? user?.id?.toString() ?? 'system',
    });
    if (licenseExpiryDate !== undefined)
      branch.licenseExpiryDate = this.toDate(licenseExpiryDate);
    // let the organizationId column drive the FK
    delete branch.organization;

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(Branch).save(branch);
      if (branch.isHeadOffice) {
        await this.clearOtherHeadOffices(manager, branch);
      }
    });

    return this.findOne(id);
  }

  // ================= DELETE =================
  async remove(id: number) {
    const branch = await this.findOne(id);
    await this.branchRepo.remove(branch);
    return { message: `Branch ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private async assertOrganizationExists(organizationId: number) {
    const exists = await this.organizationRepo.exists({
      where: { id: organizationId },
    });
    if (!exists) {
      throw new NotFoundException(
        `Organization with ID ${organizationId} not found`,
      );
    }
  }

  private clearOtherHeadOffices(manager: EntityManager, branch: Branch) {
    return manager.getRepository(Branch).update(
      {
        organizationId: branch.organizationId,
        id: Not(branch.id!),
        isHeadOffice: true,
      },
      { isHeadOffice: false },
    );
  }

  private toDate(value?: string | Date | null) {
    return value ? new Date(value) : undefined;
  }
}
