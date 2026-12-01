import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { User } from 'src/auth/entities/user.entity';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import { CategoryTypeEnum, StatusType } from 'src/common/enum/enums.enum';
import { Organization } from 'src/organization/entities/organization.entity';
import {
  CreateCategoryDto,
  FilterCategoryDto,
} from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';

export type CategoryNode = Category & { children: CategoryNode[] };

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Organization)
    private readonly organizationRepo: Repository<Organization>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateCategoryDto, user?: User) {
    const organizationId = dto.organizationId ?? null;
    if (organizationId) await this.assertOrganizationExists(organizationId);

    const parent = dto.parentId ? await this.getParent(dto.parentId) : null;
    if (parent) this.assertParentInScope(parent, organizationId);

    const categoryType = this.resolveType(dto.categoryType, parent);
    const name = dto.name.trim();

    await this.assertNameAvailable({
      name,
      categoryType,
      parentId: parent?.id ?? null,
      organizationId,
    });

    const category = this.categoryRepo.create({
      ...dto,
      name,
      categoryType,
      parentId: parent?.id,
      organizationId: organizationId ?? undefined,
      code: dto.code ?? (await this.codeCounter.generate('CAT', 6)),
      status: dto.status ?? StatusType.Active,
      createdBy: dto.createdBy ?? this.actor(user),
    });

    const { id } = await this.categoryRepo.save(category);
    return this.findOne(id as number);
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterCategoryDto) {
    const {
      search,
      categoryType,
      parentId,
      rootOnly,
      organizationId,
      status,
      page,
      limit,
    } = filter;

    const query = this.categoryRepo
      .createQueryBuilder('category')
      .leftJoinAndSelect('category.parent', 'parent')
      .loadRelationCountAndMap('category.childCount', 'category.children');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('category.code ILIKE :search')
            .orWhere('category.name ILIKE :search')
            .orWhere('category.description ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }
    if (categoryType)
      query.andWhere('category.categoryType = :categoryType', { categoryType });
    if (parentId) {
      query.andWhere('category.parentId = :parentId', { parentId });
    } else if (rootOnly) {
      query.andWhere('category.parentId IS NULL');
    }
    this.applyOrganizationScope(query, organizationId);
    if (status && status !== StatusType.All)
      query.andWhere('category.status = :status', { status });

    query
      .orderBy('category.sortOrder', 'ASC')
      .addOrderBy('category.name', 'ASC');

    if (page && limit) {
      query.skip((page - 1) * limit).take(limit);
      const [data, total] = await query.getManyAndCount();
      return { data, total, page, limit, lastPage: Math.ceil(total / limit) };
    }

    const data = await query.getMany();
    return { data, total: data.length };
  }

  /**
   * Nested tree of categories. Defaults to active ones; global categories are
   * included alongside the organization's own.
   */
  async tree(
    filter: Pick<
      FilterCategoryDto,
      'categoryType' | 'organizationId' | 'status'
    >,
  ) {
    const query = this.categoryRepo.createQueryBuilder('category');

    if (filter.categoryType)
      query.andWhere('category.categoryType = :categoryType', {
        categoryType: filter.categoryType,
      });
    this.applyOrganizationScope(query, filter.organizationId);

    const status = filter.status ?? StatusType.Active;
    if (status !== StatusType.All)
      query.andWhere('category.status = :status', { status });

    const categories = await query
      .orderBy('category.sortOrder', 'ASC')
      .addOrderBy('category.name', 'ASC')
      .getMany();

    return this.buildTree(categories);
  }

  // ================= FIND ONE =================
  async findOne(id: number) {
    const category = await this.categoryRepo.findOne({
      where: { id },
      relations: ['parent', 'children', 'organization'],
      order: { children: { sortOrder: 'ASC', name: 'ASC' } },
    });
    if (!category)
      throw new NotFoundException(`Category with ID ${id} not found`);
    return category;
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdateCategoryDto, user?: User) {
    const category = await this.findOne(id);
    const hasChildren = (category.children?.length ?? 0) > 0;

    // ---- Organization ----
    let organizationId = category.organizationId ?? null;
    if (dto.organizationId !== undefined) {
      const next = dto.organizationId ?? null;
      if (next !== organizationId) {
        if (hasChildren)
          throw new BadRequestException(
            'Cannot move a category with sub-categories to another organization',
          );
        if (next) await this.assertOrganizationExists(next);
        organizationId = next;
      }
    }

    // ---- Parent (null moves it to the top level) ----
    let parent: Category | null = category.parent ?? null;
    if (dto.parentId !== undefined) {
      parent = dto.parentId ? await this.getParent(dto.parentId) : null;
      if (parent) await this.assertNoCycle(id, parent);
    }
    if (parent) this.assertParentInScope(parent, organizationId);

    // ---- Type ----
    let categoryType = category.categoryType ?? CategoryTypeEnum.OTHER;
    if (dto.categoryType !== undefined && dto.categoryType !== categoryType) {
      if (hasChildren)
        throw new BadRequestException(
          'Cannot change the type of a category that has sub-categories',
        );
      categoryType = dto.categoryType;
    }
    if (parent && parent.categoryType !== categoryType) {
      if (dto.categoryType !== undefined || hasChildren)
        throw new BadRequestException(
          `Category type must match its parent (${parent.categoryType})`,
        );
      categoryType = parent.categoryType!; // follow the new parent
    }

    // ---- Name ----
    const name = dto.name?.trim() ?? category.name!;
    await this.assertNameAvailable({
      name,
      categoryType,
      parentId: parent?.id ?? null,
      organizationId,
      excludeId: id,
    });

    Object.assign(category, dto, {
      name,
      categoryType,
      parentId: parent?.id ?? null,
      organizationId,
      updatedBy: this.actor(user),
    });
    // let the *_Id columns drive the FKs
    delete category.parent;
    delete category.children;
    delete category.organization;

    await this.categoryRepo.save(category);
    return this.findOne(id);
  }

  // ================= DELETE =================
  async remove(id: number) {
    const category = await this.findOne(id);
    if (category.children?.length) {
      throw new BadRequestException(
        `Category has ${category.children.length} sub-categor${category.children.length === 1 ? 'y' : 'ies'}; move or delete them first`,
      );
    }
    await this.categoryRepo.remove(category);
    return { message: `Category ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  private async assertOrganizationExists(organizationId: number) {
    const exists = await this.organizationRepo.exists({
      where: { id: organizationId },
    });
    if (!exists)
      throw new NotFoundException(
        `Organization with ID ${organizationId} not found`,
      );
  }

  private async getParent(parentId: number) {
    const parent = await this.categoryRepo.findOne({ where: { id: parentId } });
    if (!parent)
      throw new NotFoundException(`Parent category ${parentId} not found`);
    return parent;
  }

  /** A child may sit under a global parent or a parent of its own organization. */
  private assertParentInScope(parent: Category, organizationId: number | null) {
    const parentOrg = parent.organizationId ?? null;
    if (parentOrg !== null && parentOrg !== organizationId) {
      throw new BadRequestException(
        `Parent category ${parent.id} belongs to a different organization`,
      );
    }
  }

  /** Sub-categories inherit their parent's type and must not contradict it. */
  private resolveType(
    requested: CategoryTypeEnum | undefined,
    parent: Category | null,
  ) {
    if (!parent) return requested ?? CategoryTypeEnum.OTHER;
    if (requested && requested !== parent.categoryType) {
      throw new BadRequestException(
        `Category type must match its parent (${parent.categoryType})`,
      );
    }
    return parent.categoryType!;
  }

  /** Walks up from the new parent; reaching `id` means a loop. */
  private async assertNoCycle(id: number, newParent: Category) {
    if (newParent.id === id)
      throw new BadRequestException('A category cannot be its own parent');

    let currentId = newParent.parentId ?? null;
    const seen = new Set<number>([newParent.id!]);
    while (currentId !== null) {
      if (currentId === id)
        throw new BadRequestException(
          'Cannot move a category under one of its own sub-categories',
        );
      if (seen.has(currentId)) break; // existing bad data; stop walking
      seen.add(currentId);
      const ancestor = await this.categoryRepo.findOne({
        where: { id: currentId },
        select: ['id', 'parentId'],
      });
      currentId = ancestor?.parentId ?? null;
    }
  }

  /**
   * Case-insensitive uniqueness per level. Done here because the DB unique
   * index treats NULL parent/organization values as distinct.
   */
  private async assertNameAvailable(opts: {
    name: string;
    categoryType: CategoryTypeEnum;
    parentId: number | null;
    organizationId: number | null;
    excludeId?: number;
  }) {
    const query = this.categoryRepo
      .createQueryBuilder('category')
      .where('LOWER(category.name) = LOWER(:name)', { name: opts.name })
      .andWhere('category.categoryType = :categoryType', {
        categoryType: opts.categoryType,
      });

    if (opts.parentId === null) query.andWhere('category.parentId IS NULL');
    else
      query.andWhere('category.parentId = :parentId', {
        parentId: opts.parentId,
      });

    if (opts.organizationId === null)
      query.andWhere('category.organizationId IS NULL');
    else
      query.andWhere('category.organizationId = :organizationId', {
        organizationId: opts.organizationId,
      });

    if (opts.excludeId)
      query.andWhere('category.id != :excludeId', {
        excludeId: opts.excludeId,
      });

    if (await query.getExists()) {
      throw new ConflictException(
        `A ${opts.categoryType} category named "${opts.name}" already exists at this level`,
      );
    }
  }

  /** Organization's own categories plus global (organization-less) ones. */
  private applyOrganizationScope(
    query: ReturnType<Repository<Category>['createQueryBuilder']>,
    organizationId?: number,
  ) {
    if (organizationId) {
      query.andWhere(
        '(category.organizationId = :organizationId OR category.organizationId IS NULL)',
        { organizationId },
      );
    }
  }

  private buildTree(categories: Category[]): CategoryNode[] {
    const nodes = new Map<number, CategoryNode>();
    for (const category of categories) {
      nodes.set(category.id!, { ...category, children: [] });
    }

    const roots: CategoryNode[] = [];
    for (const node of nodes.values()) {
      const parent = node.parentId ? nodes.get(node.parentId) : undefined;
      // A child whose parent was filtered out is shown at the top level
      if (parent) parent.children.push(node);
      else roots.push(node);
    }
    return roots;
  }
}
