import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, In, Repository } from 'typeorm';
import { User } from 'src/auth/entities/user.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import {
  StaffScheduleTypeEnum as T,
  StatusType,
} from 'src/common/enum/enums.enum';
import {
  addDays,
  durationMinutes,
  formatInterval,
  Interval,
  intervalsOverlap,
  occurrences,
  patternsOverlap,
  shiftInterval,
  TimePattern,
  todayIso,
  toMinutes,
  wholeDays,
} from 'src/common/utils/schedule-time';
import { Staff } from 'src/staff/entities/staff.entity';
import {
  CreateStaffScheduleDto,
  CreateWeeklyScheduleDto,
  FilterStaffScheduleDto,
  RosterQueryDto,
} from './dto/create-staff-schedule.dto';
import { UpdateStaffScheduleDto } from './dto/update-staff-schedule.dto';
import { StaffSchedule } from './entities/staff-schedule.entity';

const SHIFT_TYPES = [T.RECURRING, T.ONE_OFF];

export interface ShiftOccurrence extends Interval {
  scheduleId: number;
  staffId: number;
  date: string;
  breaks: Interval[];
  schedule: StaffSchedule;
}

export interface TimeOffInterval extends Interval {
  scheduleId: number;
  staffId: number;
  schedule: StaffSchedule;
}

@Injectable()
export class StaffScheduleService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(StaffSchedule)
    private readonly scheduleRepo: Repository<StaffSchedule>,
    @InjectRepository(Staff) private readonly staffRepo: Repository<Staff>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateStaffScheduleDto, user?: User) {
    await this.assertStaffExists(dto.staffId);
    const organizationId = await this.resolveOrganization(
      dto.branchId,
      dto.organizationId,
    );

    const schedule = this.scheduleRepo.create({
      ...dto,
      organizationId,
      scheduleType: dto.scheduleType ?? T.RECURRING,
      status: dto.status ?? StatusType.Active,
      createdBy: dto.createdBy ?? this.actor(user),
    });
    this.normalise(schedule);
    await this.assertNoClash(schedule, this.scheduleRepo);

    const { id } = await this.scheduleRepo.save(schedule);
    return this.findOne(id as number);
  }

  /**
   * Sets a weekly rota: one Recurring schedule per shift, all-or-nothing.
   * With replaceExisting, the staff member's current recurring shifts end
   * the day before the new rota starts (later ones are deactivated).
   */
  async createWeekly(dto: CreateWeeklyScheduleDto, user?: User) {
    await this.assertStaffExists(dto.staffId);
    const organizationId = await this.resolveOrganization(
      dto.branchId,
      dto.organizationId,
    );
    const effectiveFrom = dto.effectiveFrom ?? todayIso();
    const by = dto.createdBy ?? this.actor(user);

    const ids = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(StaffSchedule);

      if (dto.replaceExisting) {
        const current = await repo.find({
          where: {
            staffId: dto.staffId,
            scheduleType: T.RECURRING,
            status: StatusType.Active,
          },
        });
        for (const existing of current) {
          if (existing.effectiveTo && existing.effectiveTo < effectiveFrom)
            continue; // already ended
          if ((existing.effectiveFrom ?? '') >= effectiveFrom) {
            existing.status = StatusType.Inactive;
          } else {
            existing.effectiveTo = addDays(effectiveFrom, -1);
          }
          existing.updatedBy = by;
          await repo.save(existing);
        }
      }

      const { shifts, replaceExisting: _r, ...common } = dto;
      void _r;

      const created: number[] = [];
      for (const shift of shifts) {
        const schedule = repo.create({
          ...common,
          ...shift,
          organizationId,
          scheduleType: T.RECURRING,
          effectiveFrom,
          status: dto.status ?? StatusType.Active,
          createdBy: by,
        });
        this.normalise(schedule);
        // Checked against existing shifts and the ones saved above
        await this.assertNoClash(schedule, repo);
        const saved = await repo.save(schedule);
        created.push(saved.id as number);
      }
      return created;
    });

    const data = await this.scheduleRepo.find({
      where: { id: In(ids) },
      relations: ['staff', 'branch'],
      order: { dayOfWeek: 'ASC', startTime: 'ASC' },
    });
    return { data, total: data.length };
  }

  // ================= FIND =================
  async findAll(filter: FilterStaffScheduleDto) {
    const {
      staffId,
      scheduleType,
      shiftType,
      dayOfWeek,
      timeOffType,
      fromDate,
      toDate,
      department,
      branchId,
      organizationId,
      status,
      page,
      limit,
    } = filter;

    const query = this.scheduleRepo
      .createQueryBuilder('schedule')
      .leftJoinAndSelect('schedule.staff', 'staff')
      .leftJoinAndSelect('staff.person', 'person')
      .leftJoinAndSelect('schedule.branch', 'branch');

    if (staffId) query.andWhere('schedule.staffId = :staffId', { staffId });
    if (scheduleType)
      query.andWhere('schedule.scheduleType = :scheduleType', {
        scheduleType,
      });
    if (shiftType)
      query.andWhere('schedule.shiftType = :shiftType', { shiftType });
    if (dayOfWeek !== undefined)
      query.andWhere('schedule.dayOfWeek = :dayOfWeek', { dayOfWeek });
    if (timeOffType)
      query.andWhere('schedule.timeOffType = :timeOffType', { timeOffType });
    if (department)
      query.andWhere('schedule.department ILIKE :department', { department });

    if (branchId) {
      query.andWhere('schedule.branchId = :branchId', { branchId });
    } else if (organizationId) {
      query.andWhere('schedule.organizationId = :organizationId', {
        organizationId,
      });
    }

    // Schedules that apply at some point inside fromDate..toDate
    if (fromDate || toDate) {
      const from = fromDate ?? '0001-01-01';
      const to = toDate ?? '9999-12-31';
      query.andWhere(
        new Brackets((qb) => {
          qb.where(
            `(schedule.scheduleType = :recurring AND schedule.effectiveFrom <= :to AND (schedule.effectiveTo IS NULL OR schedule.effectiveTo >= :from))`,
          )
            .orWhere(
              `(schedule.scheduleType = :oneOff AND schedule.date BETWEEN :from AND :to)`,
            )
            .orWhere(
              `(schedule.scheduleType = :timeOff AND schedule.date <= :to AND COALESCE(schedule.endDate, schedule.date) >= :from)`,
            );
        }),
        {
          from,
          to,
          recurring: T.RECURRING,
          oneOff: T.ONE_OFF,
          timeOff: T.TIME_OFF,
        },
      );
    }

    if (status && status !== StatusType.All)
      query.andWhere('schedule.status = :status', { status });

    query
      .orderBy('schedule.staffId', 'ASC')
      .addOrderBy('schedule.dayOfWeek', 'ASC', 'NULLS LAST')
      .addOrderBy('schedule.date', 'ASC', 'NULLS FIRST')
      .addOrderBy('schedule.startTime', 'ASC');

    if (page && limit) {
      query.skip((page - 1) * limit).take(limit);
      const [data, total] = await query.getManyAndCount();
      return { data, total, page, limit, lastPage: Math.ceil(total / limit) };
    }

    const data = await query.getMany();
    return { data, total: data.length };
  }

  async findOne(id: number) {
    const schedule = await this.scheduleRepo.findOne({
      where: { id },
      relations: ['staff', 'branch'],
    });
    if (!schedule)
      throw new NotFoundException(`Staff schedule with ID ${id} not found`);
    return schedule;
  }

  /** Who is on duty on a date, with their shift times and anyone off. */
  async roster(query: RosterQueryDto) {
    const shifts = await this.getShifts(query.date, query.date, query);
    const staffIds = [...new Set(shifts.map((s) => s.staffId))];
    const timeOff = await this.getTimeOff(
      query.date,
      query.date,
      query.staffId ? [query.staffId] : undefined,
    );
    const day = wholeDays(query.date);

    const onDuty = shifts
      .map((shift) => ({
        shift,
        off: timeOff.filter(
          (t) => t.staffId === shift.staffId && intervalsOverlap(t, shift),
        ),
      }))
      // Fully covered by time off → not on duty
      .filter(
        ({ shift, off }) =>
          !off.some((t) => t.start <= shift.start && t.end >= shift.end),
      )
      .map(({ shift, off }) => ({
        staffId: shift.staffId,
        staff: shift.schedule.staff,
        scheduleId: shift.scheduleId,
        shiftType: shift.schedule.shiftType,
        department: shift.schedule.department,
        room: shift.schedule.room,
        start: shift.start,
        end: shift.end,
        breaks: shift.breaks,
        partialTimeOff: off.map((t) => ({ start: t.start, end: t.end })),
      }))
      .sort((a, b) => a.start.getTime() - b.start.getTime());

    const offToday = timeOff
      .filter((t) => intervalsOverlap(t, day))
      .filter((t) => !query.staffId || t.staffId === query.staffId)
      .map((t) => ({
        staffId: t.staffId,
        staff: t.schedule.staff,
        scheduleId: t.scheduleId,
        timeOffType: t.schedule.timeOffType,
        from: t.schedule.date,
        to: t.schedule.endDate,
        start: t.start,
        end: t.end,
        reason: t.schedule.timeOffReason,
      }));

    return {
      date: query.date,
      onDuty,
      timeOff: offToday,
      totalOnDuty: new Set(onDuty.map((d) => d.staffId)).size,
      totalScheduled: staffIds.length,
    };
  }

  // ================= UPDATE / DELETE =================
  async update(id: number, dto: UpdateStaffScheduleDto, user?: User) {
    const schedule = await this.findOne(id);

    const changes: Partial<StaffSchedule> = { ...dto };
    if (dto.branchId !== undefined || dto.organizationId !== undefined) {
      changes.organizationId = await this.resolveOrganization(
        dto.branchId ?? schedule.branchId,
        dto.organizationId ?? schedule.organizationId,
      );
    }

    Object.assign(schedule, changes, { updatedBy: this.actor(user) });
    delete schedule.staff;
    delete schedule.branch;
    this.normalise(schedule);
    await this.assertNoClash(schedule, this.scheduleRepo);

    await this.scheduleRepo.save(schedule);
    return this.findOne(id);
  }

  async remove(id: number) {
    const schedule = await this.findOne(id);
    await this.scheduleRepo.remove(schedule);
    return { message: `Staff schedule ${id} deleted successfully` };
  }

  // ================= QUERIES FOR OTHER MODULES =================
  /** Concrete shifts touching fromDate..toDate (overnight spill included). */
  async getShifts(
    fromDate: string,
    toDate: string,
    opts: {
      staffId?: number;
      staffIds?: number[];
      branchId?: number;
      department?: string;
    } = {},
  ): Promise<ShiftOccurrence[]> {
    const query = this.scheduleRepo
      .createQueryBuilder('schedule')
      .leftJoinAndSelect('schedule.staff', 'staff')
      .leftJoinAndSelect('staff.person', 'person')
      .where('schedule.status = :active', { active: StatusType.Active })
      .andWhere(
        new Brackets((qb) => {
          qb.where(
            `(schedule.scheduleType = :recurring AND schedule.effectiveFrom <= :to AND (schedule.effectiveTo IS NULL OR schedule.effectiveTo >= :from))`,
          ).orWhere(
            `(schedule.scheduleType = :oneOff AND schedule.date BETWEEN :from AND :to)`,
          );
        }),
        {
          // previous day for shifts that run past midnight
          from: addDays(fromDate, -1),
          to: toDate,
          recurring: T.RECURRING,
          oneOff: T.ONE_OFF,
        },
      );
    if (opts.staffId)
      query.andWhere('schedule.staffId = :staffId', { staffId: opts.staffId });
    if (opts.staffIds?.length)
      query.andWhere('schedule.staffId IN (:...staffIds)', {
        staffIds: opts.staffIds,
      });
    if (opts.branchId)
      query.andWhere('schedule.branchId = :branchId', {
        branchId: opts.branchId,
      });
    if (opts.department)
      query.andWhere('schedule.department ILIKE :department', {
        department: opts.department,
      });

    const window = wholeDays(fromDate, toDate);
    const schedules = await query.getMany();

    return schedules.flatMap((schedule) =>
      occurrences(this.toPattern(schedule), addDays(fromDate, -1), toDate)
        .filter((o) => intervalsOverlap(o, window))
        .map((o) => ({
          scheduleId: schedule.id!,
          staffId: schedule.staffId!,
          date: o.date,
          start: o.start,
          end: o.end,
          breaks: this.breakIntervals(schedule, o.date),
          schedule,
        })),
    );
  }

  /** Time off touching fromDate..toDate. */
  async getTimeOff(
    fromDate: string,
    toDate: string,
    staffIds?: number[],
  ): Promise<TimeOffInterval[]> {
    const query = this.scheduleRepo
      .createQueryBuilder('schedule')
      .leftJoinAndSelect('schedule.staff', 'staff')
      .leftJoinAndSelect('staff.person', 'person')
      .where('schedule.status = :active', { active: StatusType.Active })
      .andWhere('schedule.scheduleType = :timeOff', { timeOff: T.TIME_OFF })
      .andWhere('schedule.date <= :to', { to: toDate })
      .andWhere('COALESCE(schedule.endDate, schedule.date) >= :from', {
        from: fromDate,
      });
    if (staffIds?.length)
      query.andWhere('schedule.staffId IN (:...staffIds)', { staffIds });

    const schedules = await query.getMany();
    return schedules.map((schedule) => ({
      scheduleId: schedule.id!,
      staffId: schedule.staffId!,
      ...this.timeOffInterval(schedule),
      schedule,
    }));
  }

  /** Throws if the staff member has time off overlapping the interval. */
  async assertNotOnTimeOff(staffId: number, interval: Interval) {
    const from = interval.start.toISOString().slice(0, 10);
    const to = new Date(interval.end.getTime() - 1).toISOString().slice(0, 10);
    const clash = (await this.getTimeOff(from, to, [staffId])).find((t) =>
      intervalsOverlap(t, interval),
    );
    if (clash)
      throw new ConflictException(
        `Staff ${staffId} is on ${clash.schedule.timeOffType ?? 'time off'} (${formatInterval(clash)})`,
      );
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  /** Validates per type and clears fields that don't apply. */
  private normalise(s: StaffSchedule) {
    const type = s.scheduleType ?? T.RECURRING;

    if (type === T.RECURRING) {
      if (s.dayOfWeek === undefined || s.dayOfWeek === null)
        throw new BadRequestException(
          'dayOfWeek is required for Recurring schedules',
        );
      s.effectiveFrom ??= todayIso();
      if (s.effectiveTo && s.effectiveTo < s.effectiveFrom)
        throw new BadRequestException(
          'effectiveTo cannot be before effectiveFrom',
        );
      s.date = null as unknown as undefined;
      s.endDate = null as unknown as undefined;
    } else {
      if (!s.date)
        throw new BadRequestException(`date is required for ${type} schedules`);
      s.dayOfWeek = null as unknown as undefined;
      s.effectiveFrom = null as unknown as undefined;
      s.effectiveTo = null as unknown as undefined;
    }

    if (type === T.TIME_OFF) {
      if (!s.timeOffType)
        throw new BadRequestException('timeOffType is required for Time Off');
      s.endDate ??= s.date;
      if (s.endDate! < s.date!)
        throw new BadRequestException('endDate cannot be before date');

      const hasStart = !!s.startTime;
      const hasEnd = !!s.endTime;
      if (hasStart !== hasEnd)
        throw new BadRequestException(
          'Give both startTime and endTime for partial-day time off, or neither for whole days',
        );
      if (hasStart && s.endDate !== s.date)
        throw new BadRequestException(
          'Partial-day time off (with times) must be a single day',
        );
      if (hasStart && toMinutes(s.endTime!) <= toMinutes(s.startTime!))
        throw new BadRequestException('endTime must be after startTime');
      s.breakStart = null as unknown as undefined;
      s.breakEnd = null as unknown as undefined;
      s.shiftType = null as unknown as undefined;
      return;
    }

    // Shifts
    s.endDate = null as unknown as undefined;
    s.timeOffType = null as unknown as undefined;
    s.timeOffReason = null as unknown as undefined;
    if (!s.startTime || !s.endTime)
      throw new BadRequestException(
        'startTime and endTime are required for shifts',
      );
    if (s.startTime === s.endTime)
      throw new BadRequestException('startTime and endTime cannot be equal');

    if (!!s.breakStart !== !!s.breakEnd)
      throw new BadRequestException(
        'Give both breakStart and breakEnd, or neither',
      );
    if (s.breakStart && s.breakEnd) {
      // Minutes from shift start, so night shifts work too
      const rel = (t: string) =>
        (toMinutes(t) - toMinutes(s.startTime!) + 1440) % 1440;
      const length = durationMinutes(s.startTime, s.endTime);
      const bs = rel(s.breakStart);
      const be = rel(s.breakEnd);
      if (!(bs < be && be <= length))
        throw new BadRequestException('The break must fall inside the shift');
    }
  }

  /**
   * Shifts may not overlap the staff member's other shifts; time off may
   * not overlap other time off. (Time off over a shift is allowed — it
   * takes precedence.)
   */
  private async assertNoClash(
    schedule: StaffSchedule,
    repo: Repository<StaffSchedule>,
  ) {
    // Inactive schedules don't occupy time
    if (schedule.status && schedule.status !== String(StatusType.Active))
      return;

    const isTimeOff = schedule.scheduleType === T.TIME_OFF;
    const others = (
      await repo.find({
        where: {
          staffId: schedule.staffId,
          status: StatusType.Active,
          scheduleType: isTimeOff ? T.TIME_OFF : In(SHIFT_TYPES),
        },
      })
    ).filter((o) => o.id !== schedule.id);

    for (const other of others) {
      const clash = isTimeOff
        ? intervalsOverlap(
            this.timeOffInterval(schedule),
            this.timeOffInterval(other),
          )
        : patternsOverlap(this.toPattern(schedule), this.toPattern(other));
      if (clash)
        throw new ConflictException(
          `Overlaps existing ${other.scheduleType} schedule ${other.id} (${this.describe(other)})`,
        );
    }
  }

  private toPattern(s: StaffSchedule): TimePattern {
    return {
      recurring: s.scheduleType === T.RECURRING,
      dayOfWeek: s.dayOfWeek,
      effectiveFrom: s.effectiveFrom,
      effectiveTo: s.effectiveTo,
      date: s.date,
      startTime: s.startTime!,
      endTime: s.endTime!,
    };
  }

  private timeOffInterval(s: StaffSchedule): Interval {
    if (s.startTime && s.endTime)
      return shiftInterval(s.date!, s.startTime, s.endTime);
    return wholeDays(s.date!, s.endDate ?? s.date!);
  }

  private breakIntervals(s: StaffSchedule, date: string): Interval[] {
    if (!s.breakStart || !s.breakEnd || !s.startTime) return [];
    // A break earlier in the day than the shift start is after midnight
    const breakDate =
      toMinutes(s.breakStart) < toMinutes(s.startTime)
        ? addDays(date, 1)
        : date;
    return [shiftInterval(breakDate, s.breakStart, s.breakEnd)];
  }

  private describe(s: StaffSchedule) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    if (s.scheduleType === T.RECURRING)
      return `${days[s.dayOfWeek ?? 0]} ${s.startTime}–${s.endTime} from ${s.effectiveFrom}${s.effectiveTo ? ` to ${s.effectiveTo}` : ''}`;
    if (s.scheduleType === T.ONE_OFF)
      return `${s.date} ${s.startTime}–${s.endTime}`;
    return formatInterval(this.timeOffInterval(s));
  }

  private async assertStaffExists(staffId: number) {
    const exists = await this.staffRepo.exists({ where: { id: staffId } });
    if (!exists)
      throw new NotFoundException(`Staff with ID ${staffId} not found`);
  }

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
