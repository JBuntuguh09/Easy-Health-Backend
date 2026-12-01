import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { User } from 'src/auth/entities/user.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { Category } from 'src/category/entities/category.entity';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import {
  CategoryTypeEnum,
  LabResultTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import {
  CreateLabTestListDto,
  FilterLabTestListDto,
  LabTestParameterDto,
} from './dto/create-lab-test-list.dto';
import { UpdateLabTestListDto } from './dto/update-lab-test-list.dto';
import { LabTestList, LabTestParameter } from './entities/lab-test-list.entity';

type ReferenceRange = NonNullable<LabTestParameter['referenceRanges']>[number];

@Injectable()
export class LabTestListService {
  constructor(
    @InjectRepository(LabTestList)
    private readonly labTestRepo: Repository<LabTestList>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateLabTestListDto, user?: User) {
    const organizationId = await this.resolveOrganization(
      dto.branchId,
      dto.organizationId,
    );
    if (dto.categoryId)
      await this.assertCategoryUsable(dto.categoryId, organizationId);

    const name = dto.name.trim();
    await this.assertNameAvailable(name, organizationId, dto.branchId ?? null);

    const labTest = this.labTestRepo.create({
      ...dto,
      name,
      organizationId: organizationId ?? undefined,
      ...this.normalise(dto),
      code:
        dto.code ?? (await this.codeCounter.generate('LAB', 6, dto.branchId)),
      status: dto.status ?? StatusType.Active,
      createdBy: dto.createdBy ?? this.actor(user),
    });

    const { id } = await this.labTestRepo.save(labTest);
    return this.findOne(id as number);
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterLabTestListDto) {
    const {
      search,
      categoryId,
      labSection,
      specimenType,
      requiresFasting,
      insuranceCovered,
      minPrice,
      maxPrice,
      organizationId,
      branchId,
      status,
      page,
      limit,
    } = filter;

    const query = this.labTestRepo
      .createQueryBuilder('labTest')
      .leftJoinAndSelect('labTest.category', 'category');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('labTest.code ILIKE :search')
            .orWhere('labTest.name ILIKE :search')
            .orWhere('labTest.shortName ILIKE :search')
            .orWhere('labTest.description ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }
    if (categoryId)
      query.andWhere('labTest.categoryId = :categoryId', { categoryId });
    if (labSection)
      query.andWhere('labTest.labSection = :labSection', { labSection });
    if (specimenType)
      query.andWhere('labTest.specimenType = :specimenType', { specimenType });
    if (requiresFasting !== undefined)
      query.andWhere('labTest.requiresFasting = :requiresFasting', {
        requiresFasting,
      });
    if (insuranceCovered !== undefined)
      query.andWhere('labTest.insuranceCovered = :insuranceCovered', {
        insuranceCovered,
      });
    if (minPrice !== undefined)
      query.andWhere('labTest.price >= :minPrice', { minPrice });
    if (maxPrice !== undefined)
      query.andWhere('labTest.price <= :maxPrice', { maxPrice });

    // A branch sees its own tests plus organization-wide ones (no branch)
    if (branchId) {
      const branchOrgId = await this.resolveOrganization(branchId);
      query.andWhere(
        new Brackets((qb) => {
          qb.where('labTest.branchId = :branchId', { branchId }).orWhere(
            'labTest.branchId IS NULL AND labTest.organizationId = :branchOrgId',
            { branchOrgId },
          );
        }),
      );
    } else if (organizationId) {
      query.andWhere('labTest.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (status && status !== StatusType.All)
      query.andWhere('labTest.status = :status', { status });

    query.orderBy('labTest.sortOrder', 'ASC').addOrderBy('labTest.name', 'ASC');

    if (page && limit) {
      query.skip((page - 1) * limit).take(limit);
      const [data, total] = await query.getManyAndCount();
      return { data, total, page, limit, lastPage: Math.ceil(total / limit) };
    }

    const data = await query.getMany();
    return { data, total: data.length };
  }

  // ================= FIND ONE =================
  async findOne(id: number) {
    const labTest = await this.labTestRepo.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!labTest)
      throw new NotFoundException(`Lab test with ID ${id} not found`);
    return labTest;
  }

  async findByCode(code: string) {
    const labTest = await this.labTestRepo.findOne({
      where: { code },
      relations: ['category'],
    });
    if (!labTest)
      throw new NotFoundException(`Lab test with code ${code} not found`);
    return labTest;
  }

  /**
   * The test's parameters, each with the single reference range that applies
   * to a patient of this gender/age (for result entry and flagging).
   */
  async referenceRanges(id: number, gender?: string, ageYears?: number) {
    const labTest = await this.findOne(id);
    return {
      id: labTest.id,
      code: labTest.code,
      name: labTest.name,
      parameters: (labTest.parameters ?? []).map((parameter) => ({
        name: parameter.name,
        unit: parameter.unit,
        resultType: parameter.resultType,
        options: parameter.options,
        referenceRange: this.pickReferenceRange(parameter, gender, ageYears),
      })),
    };
  }

  /**
   * Most specific matching range wins: exact gender over "All", and an age
   * band over an open one. Exposed for the LabTest (results) module.
   */
  pickReferenceRange(
    parameter: LabTestParameter,
    gender?: string,
    ageYears?: number,
  ): ReferenceRange | null {
    const wanted = gender?.toLowerCase();
    const candidates = (parameter.referenceRanges ?? []).filter((range) => {
      const rangeGender = (range.gender ?? 'All').toLowerCase();
      if (rangeGender !== 'all' && wanted && rangeGender !== wanted)
        return false;
      if (rangeGender !== 'all' && !wanted) return false;
      if (ageYears !== undefined) {
        if (range.ageMinYears !== undefined && ageYears < range.ageMinYears)
          return false;
        if (range.ageMaxYears !== undefined && ageYears > range.ageMaxYears)
          return false;
      }
      return true;
    });

    const score = (range: ReferenceRange) =>
      ((range.gender ?? 'All') !== 'All' ? 2 : 0) +
      (range.ageMinYears !== undefined || range.ageMaxYears !== undefined
        ? 1
        : 0);

    return candidates.sort((a, b) => score(b) - score(a))[0] ?? null;
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdateLabTestListDto, user?: User) {
    const labTest = await this.findOne(id);

    let organizationId = labTest.organizationId ?? null;
    const branchId =
      dto.branchId !== undefined ? dto.branchId : labTest.branchId;
    if (dto.branchId !== undefined || dto.organizationId !== undefined) {
      organizationId =
        (await this.resolveOrganization(
          branchId ?? undefined,
          dto.organizationId ?? labTest.organizationId,
        )) ?? null;
    }

    const categoryId =
      dto.categoryId !== undefined ? dto.categoryId : labTest.categoryId;
    if (
      categoryId &&
      (categoryId !== labTest.categoryId ||
        organizationId !== (labTest.organizationId ?? null))
    ) {
      await this.assertCategoryUsable(categoryId, organizationId);
    }

    const name = dto.name?.trim() ?? labTest.name!;
    await this.assertNameAvailable(name, organizationId, branchId ?? null, id);

    // Normalise against the merged state so partial updates stay consistent
    const merged = { ...labTest, ...dto };
    Object.assign(labTest, dto, this.normalise(merged), {
      name,
      organizationId,
      updatedBy: this.actor(user),
    });
    delete labTest.category; // let categoryId drive the FK

    await this.labTestRepo.save(labTest);
    return this.findOne(id);
  }

  // ================= DELETE =================
  async remove(id: number) {
    const labTest = await this.findOne(id);
    await this.labTestRepo.remove(labTest);
    return { message: `Lab test ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  /**
   * Keeps related fields consistent and validates parameters:
   * - fastingHours implies requiresFasting; no fasting clears the hours
   * - insurancePrice implies insuranceCovered; not covered clears the price
   */
  private normalise(input: {
    requiresFasting?: boolean;
    fastingHours?: number | null;
    insuranceCovered?: boolean;
    insurancePrice?: number | null;
    parameters?: LabTestParameterDto[] | LabTestParameter[];
  }): Partial<LabTestList> {
    const out: Partial<LabTestList> = {};

    if (input.fastingHours) out.requiresFasting = true;
    else if (input.requiresFasting === false)
      out.fastingHours = null as unknown as undefined;

    if (input.insurancePrice !== undefined && input.insurancePrice !== null)
      out.insuranceCovered = true;
    else if (input.insuranceCovered === false)
      out.insurancePrice = null as unknown as undefined;

    if (input.parameters)
      out.parameters = this.validateParameters(input.parameters);

    return out;
  }

  private validateParameters(
    parameters: (LabTestParameterDto | LabTestParameter)[],
  ): LabTestParameter[] {
    const seen = new Set<string>();

    return parameters
      .map((parameter, index) => {
        const name = parameter.name.trim();
        const key = name.toLowerCase();
        if (seen.has(key))
          throw new BadRequestException(`Duplicate parameter "${name}"`);
        seen.add(key);

        (parameter.referenceRanges ?? []).forEach((range, r) => {
          const where = `Parameter "${name}", range ${r + 1}`;
          if (
            range.min !== undefined &&
            range.max !== undefined &&
            range.min > range.max
          )
            throw new BadRequestException(`${where}: min is greater than max`);
          if (
            range.ageMinYears !== undefined &&
            range.ageMaxYears !== undefined &&
            range.ageMinYears > range.ageMaxYears
          )
            throw new BadRequestException(
              `${where}: ageMinYears is greater than ageMaxYears`,
            );
          if (
            parameter.resultType === LabResultTypeEnum.NUMERIC &&
            range.min === undefined &&
            range.max === undefined &&
            !range.text
          )
            throw new BadRequestException(
              `${where}: a numeric range needs min, max or text`,
            );
        });

        return {
          ...parameter,
          name,
          // options only make sense for Options results
          options:
            parameter.resultType === LabResultTypeEnum.OPTIONS
              ? parameter.options
              : undefined,
          sortOrder: parameter.sortOrder ?? index + 1,
        };
      })
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }

  /** Category must exist, be a Lab Test category, and be global or same-org. */
  private async assertCategoryUsable(
    categoryId: number,
    organizationId: number | null | undefined,
  ) {
    const category = await this.categoryRepo.findOne({
      where: { id: categoryId },
    });
    if (!category)
      throw new NotFoundException(`Category with ID ${categoryId} not found`);
    if (category.categoryType !== CategoryTypeEnum.LAB_TEST)
      throw new BadRequestException(
        `Category "${category.name}" is a ${category.categoryType} category, not ${CategoryTypeEnum.LAB_TEST}`,
      );
    if (
      category.organizationId &&
      category.organizationId !== (organizationId ?? null)
    )
      throw new BadRequestException(
        `Category "${category.name}" belongs to a different organization`,
      );
  }

  /**
   * Case-insensitive, per organization + branch. Done here because the DB
   * unique index treats NULL organization/branch values as distinct.
   */
  private async assertNameAvailable(
    name: string,
    organizationId: number | null | undefined,
    branchId: number | null,
    excludeId?: number,
  ) {
    const query = this.labTestRepo
      .createQueryBuilder('labTest')
      .where('LOWER(labTest.name) = LOWER(:name)', { name });

    if (organizationId)
      query.andWhere('labTest.organizationId = :organizationId', {
        organizationId,
      });
    else query.andWhere('labTest.organizationId IS NULL');

    if (branchId) query.andWhere('labTest.branchId = :branchId', { branchId });
    else query.andWhere('labTest.branchId IS NULL');

    if (excludeId) query.andWhere('labTest.id != :excludeId', { excludeId });

    if (await query.getExists())
      throw new ConflictException(
        `A lab test named "${name}" already exists here`,
      );
  }

  /**
   * When a branch is given, the organization comes from it, and a
   * mismatching organizationId is rejected.
   */
  private async resolveOrganization(
    branchId?: number,
    organizationId?: number,
  ) {
    if (!branchId) return organizationId;

    const branch = await this.branchRepo.findOne({ where: { id: branchId } });
    if (!branch)
      throw new NotFoundException(`Branch with ID ${branchId} not found`);
    if (organizationId && organizationId !== branch.organizationId)
      throw new BadRequestException(
        `Branch ${branchId} does not belong to organization ${organizationId}`,
      );
    return branch.organizationId;
  }
}
