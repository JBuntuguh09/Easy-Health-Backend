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
import { MeetingChannelEnum, StatusType } from 'src/common/enum/enums.enum';
import {
  CreateMeetingModeDto,
  FilterMeetingModeDto,
} from './dto/create-meeting-mode.dto';
import { UpdateMeetingModeDto } from './dto/update-meeting-mode.dto';
import { MeetingMode } from './entities/meeting-mode.entity';

/** Fixed display order for the channels */
const CHANNEL_ORDER = Object.values(MeetingChannelEnum);

@Injectable()
export class MeetingModeService {
  constructor(
    @InjectRepository(MeetingMode)
    private readonly meetingModeRepo: Repository<MeetingMode>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateMeetingModeDto, user?: User) {
    await this.assertNameFree(dto.name);
    if (dto.code) await this.assertCodeFree(dto.code);

    const saved = await this.meetingModeRepo.save(
      this.meetingModeRepo.create({
        ...dto,
        code: dto.code ?? (await this.codeCounter.generate('MTM', 6)),
        status: dto.status ?? StatusType.Active,
        createdBy: dto.createdBy ?? this.actor(user),
      }),
    );
    return this.findOne(saved.id as number);
  }

  /** Creates a record for every channel that doesn't have one yet. */
  async seed(user?: User) {
    const existing = await this.meetingModeRepo.find({ select: ['name'] });
    const have = new Set(existing.map((m) => m.name));
    const createdBy = this.actor(user);

    const created: MeetingMode[] = [];
    for (const name of CHANNEL_ORDER) {
      if (have.has(name)) continue;
      // One at a time so codes are handed out in order
      created.push(
        await this.meetingModeRepo.save(
          this.meetingModeRepo.create({
            name,
            code: await this.codeCounter.generate('MTM', 6),
            status: StatusType.Active,
            createdBy,
          }),
        ),
      );
    }
    return { created, total: created.length };
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterMeetingModeDto) {
    const { search, status, page, limit } = filter;

    const query = this.meetingModeRepo
      .createQueryBuilder('mode')
      .loadRelationCountAndMap('mode.staffCount', 'mode.staff');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('mode.code ILIKE :search')
            .orWhere('mode.name ILIKE :search')
            .orWhere('mode.description ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }
    if (status && status !== StatusType.All)
      query.andWhere('mode.status = :status', { status });

    query.orderBy('mode.id', 'ASC');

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
    const mode = await this.meetingModeRepo
      .createQueryBuilder('mode')
      .loadRelationCountAndMap('mode.staffCount', 'mode.staff')
      .where('mode.id = :id', { id })
      .getOne();
    if (!mode)
      throw new NotFoundException(`Meeting mode with ID ${id} not found`);
    return mode;
  }

  /** Staff who offer this mode. */
  async findStaff(id: number) {
    const mode = await this.meetingModeRepo.findOne({
      where: { id },
      relations: ['staff', 'staff.person'],
    });
    if (!mode)
      throw new NotFoundException(`Meeting mode with ID ${id} not found`);
    const data = mode.staff ?? [];
    return { data, total: data.length };
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdateMeetingModeDto, user?: User) {
    const mode = await this.findOne(id);
    if (dto.name && dto.name !== mode.name)
      await this.assertNameFree(dto.name, id);

    await this.meetingModeRepo.update(id, {
      ...dto,
      updatedBy: this.actor(user),
    });
    return this.findOne(id);
  }

  // ================= DELETE =================
  async remove(id: number) {
    const mode = (await this.findOne(id)) as MeetingMode & {
      staffCount?: number;
    };
    // Deleting would silently drop it from every staff member's profile
    if (mode.staffCount) {
      throw new BadRequestException(
        `${mode.name} is offered by ${mode.staffCount} staff member(s); remove it from them or set it Inactive instead`,
      );
    }
    await this.meetingModeRepo.delete(id);
    return { message: `Meeting mode ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  private async assertNameFree(name: MeetingChannelEnum, exceptId?: number) {
    const existing = await this.meetingModeRepo.findOne({ where: { name } });
    if (existing && existing.id !== exceptId)
      throw new ConflictException(
        `Meeting mode "${name}" already exists (ID ${existing.id})`,
      );
  }

  private async assertCodeFree(code: string) {
    const exists = await this.meetingModeRepo.exists({ where: { code } });
    if (exists)
      throw new ConflictException(`Meeting mode code ${code} is already used`);
  }
}
