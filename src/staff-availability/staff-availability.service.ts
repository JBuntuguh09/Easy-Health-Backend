import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { NON_BLOCKING_APPOINTMENT_STATUSES } from 'src/appointment/appointment.constants';
import { Appointment } from 'src/appointment/entities/appointment.entity';
import { User } from 'src/auth/entities/user.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import {
  AppointmentTypeEnum,
  ConsultationModeEnum as Mode,
  StaffAvailabilityTypeEnum as T,
  StaffScheduleTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import {
  addDays,
  atTime,
  dayOfWeek,
  formatInterval,
  Interval,
  intervalContains,
  intervalsOverlap,
  patternContains,
  patternsOverlap,
  TimePattern,
  todayIso,
  toMinutes,
  wholeDays,
} from 'src/common/utils/schedule-time';
import { Staff } from 'src/staff/entities/staff.entity';
import { StaffSchedule } from 'src/staff-schedule/entities/staff-schedule.entity';
import { StaffScheduleService } from 'src/staff-schedule/staff-schedule.service';
import {
  AvailableSlotsQueryDto,
  CreateStaffAvailabilityDto,
  FilterStaffAvailabilityDto,
} from './dto/create-staff-availability.dto';
import { UpdateStaffAvailabilityDto } from './dto/update-staff-availability.dto';
import { StaffAvailability } from './entities/staff-availability.entity';

const MS_PER_MINUTE = 60_000;

interface Session extends Interval {
  availability: StaffAvailability;
}

export interface SessionSlots extends Record<string, unknown> {
  booked: number;
  full: boolean;
  unavailableReason?: string;
  slots: { start: Date; end: Date; remaining: number }[];
}

@Injectable()
export class StaffAvailabilityService {
  constructor(
    @InjectRepository(StaffAvailability)
    private readonly availabilityRepo: Repository<StaffAvailability>,
    @InjectRepository(StaffSchedule)
    private readonly scheduleRepo: Repository<StaffSchedule>,
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    @InjectRepository(Staff) private readonly staffRepo: Repository<Staff>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    private readonly staffScheduleService: StaffScheduleService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateStaffAvailabilityDto, user?: User) {
    await this.assertStaffExists(dto.staffId);
    const organizationId = await this.resolveOrganization(
      dto.branchId,
      dto.organizationId,
    );

    const availability = this.availabilityRepo.create({
      ...dto,
      organizationId,
      availabilityType: dto.availabilityType ?? T.RECURRING,
      status: dto.status ?? StatusType.Active,
      createdBy: dto.createdBy ?? this.actor(user),
    });
    await this.validate(availability);

    const { id } = await this.availabilityRepo.save(availability);
    return this.findOne(id as number);
  }

  // ================= FIND =================
  async findAll(filter: FilterStaffAvailabilityDto) {
    const {
      staffId,
      staffScheduleId,
      availabilityType,
      dayOfWeek: day,
      appointmentType,
      consultationMode,
      allowWalkIns,
      fromDate,
      toDate,
      department,
      branchId,
      organizationId,
      status,
      page,
      limit,
    } = filter;

    const query = this.availabilityRepo
      .createQueryBuilder('availability')
      .leftJoinAndSelect('availability.staff', 'staff')
      .leftJoinAndSelect('staff.person', 'person')
      .leftJoinAndSelect('availability.branch', 'branch');

    if (staffId) query.andWhere('availability.staffId = :staffId', { staffId });
    if (staffScheduleId)
      query.andWhere('availability.staffScheduleId = :staffScheduleId', {
        staffScheduleId,
      });
    if (availabilityType)
      query.andWhere('availability.availabilityType = :availabilityType', {
        availabilityType,
      });
    if (day !== undefined)
      query.andWhere('availability.dayOfWeek = :day', { day });
    if (appointmentType)
      query.andWhere(
        '(:appointmentType = ANY(availability.appointmentTypes) OR cardinality(availability.appointmentTypes) = 0)',
        { appointmentType },
      );
    if (consultationMode)
      query.andWhere('availability.consultationMode IN (:mode, :both)', {
        mode: consultationMode,
        both: Mode.BOTH,
      });
    if (allowWalkIns !== undefined)
      query.andWhere('availability.allowWalkIns = :allowWalkIns', {
        allowWalkIns,
      });
    if (department)
      query.andWhere('availability.department ILIKE :department', {
        department,
      });

    if (branchId) {
      query.andWhere('availability.branchId = :branchId', { branchId });
    } else if (organizationId) {
      query.andWhere('availability.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (fromDate || toDate) {
      query.andWhere(
        `((availability.availabilityType = :recurring AND availability.effectiveFrom <= :to AND (availability.effectiveTo IS NULL OR availability.effectiveTo >= :from))
          OR (availability.availabilityType = :specific AND availability.date BETWEEN :from AND :to))`,
        {
          from: fromDate ?? '0001-01-01',
          to: toDate ?? '9999-12-31',
          recurring: T.RECURRING,
          specific: T.SPECIFIC_DATE,
        },
      );
    }

    if (status && status !== StatusType.All)
      query.andWhere('availability.status = :status', { status });

    query
      .orderBy('availability.staffId', 'ASC')
      .addOrderBy('availability.dayOfWeek', 'ASC', 'NULLS LAST')
      .addOrderBy('availability.date', 'ASC', 'NULLS FIRST')
      .addOrderBy('availability.startTime', 'ASC');

    if (page && limit) {
      query.skip((page - 1) * limit).take(limit);
      const [data, total] = await query.getManyAndCount();
      return { data, total, page, limit, lastPage: Math.ceil(total / limit) };
    }

    const data = await query.getMany();
    return { data, total: data.length };
  }

  async findOne(id: number) {
    const availability = await this.availabilityRepo.findOne({
      where: { id },
      relations: ['staff', 'staffSchedule', 'branch'],
    });
    if (!availability)
      throw new NotFoundException(`Staff availability with ID ${id} not found`);
    return availability;
  }

  // ================= SLOTS =================
  /**
   * Free appointment slots on a date: each session's slots, minus time off,
   * booked appointments, full sessions, the minimum-notice window and dates
   * beyond the booking window.
   */
  async slots(query: AvailableSlotsQueryDto) {
    const sessions = await this.sessionsOn(query.date, query);
    const staffIds = [...new Set(sessions.map((s) => s.availability.staffId!))];
    if (!staffIds.length) return { date: query.date, staff: [] };

    const [timeOff, booked] = await Promise.all([
      this.staffScheduleService.getTimeOff(query.date, query.date, staffIds),
      this.bookedAppointments(staffIds, wholeDays(query.date)),
    ]);

    const now = Date.now();
    const today = todayIso();
    const byStaff = new Map<number, SessionSlots[]>();

    for (const session of sessions) {
      const a = session.availability;
      const staffTimeOff = timeOff.filter((t) => t.staffId === a.staffId);
      // Whole session covered by time off → skip it
      if (staffTimeOff.some((t) => intervalContains(t, session))) continue;

      const staffBooked = booked.filter((b) => b.staffId === a.staffId);
      const sessionCount = staffBooked.filter((b) =>
        intervalsOverlap(this.interval(b), session),
      ).length;
      const sessionFull =
        a.maxAppointments !== null &&
        a.maxAppointments !== undefined &&
        sessionCount >= a.maxAppointments;

      const beyondWindow =
        query.date > addDays(today, a.bookingWindowDays ?? 30);
      const earliest = now + (a.minNoticeHours ?? 0) * 60 * MS_PER_MINUTE;

      const slots =
        sessionFull || beyondWindow
          ? []
          : this.generateSlots(session)
              .filter((slot) => slot.start.getTime() >= earliest)
              .filter(
                (slot) => !staffTimeOff.some((t) => intervalsOverlap(t, slot)),
              )
              .map((slot) => {
                const taken = staffBooked.filter((b) =>
                  intervalsOverlap(this.interval(b), slot),
                ).length;
                return {
                  start: slot.start,
                  end: slot.end,
                  remaining: (a.maxPerSlot ?? 1) - taken,
                };
              })
              .filter((slot) => slot.remaining > 0);

      const entry = {
        ...this.describeSession(session),
        booked: sessionCount,
        full: sessionFull,
        unavailableReason: beyondWindow
          ? `Bookings open ${a.bookingWindowDays} days ahead`
          : sessionFull
            ? 'Session is fully booked'
            : undefined,
        slots,
      };
      byStaff.set(a.staffId!, [...(byStaff.get(a.staffId!) ?? []), entry]);
    }

    return {
      date: query.date,
      staff: [...byStaff.entries()].map(([staffId, staffSessions]) => ({
        staffId,
        staff: sessions.find((s) => s.availability.staffId === staffId)
          ?.availability.staff,
        sessions: staffSessions,
        freeSlots: staffSessions.reduce((n, s) => n + s.slots.length, 0),
      })),
    };
  }

  // ================= FOR APPOINTMENTS =================
  /**
   * Checks that an appointment fits the staff member's consultation hours.
   * Returns the matching session, or null when the staff member has no
   * availability set up (bookings are then unrestricted, apart from time
   * off).
   */
  async assertBookable(opts: {
    staffId: number;
    start: Date;
    end: Date;
    appointmentType?: AppointmentTypeEnum;
    isVirtual?: boolean;
    excludeAppointmentIds?: number[];
  }): Promise<StaffAvailability | null> {
    const { staffId, start, end, appointmentType, isVirtual } = opts;
    const interval = { start, end };

    await this.staffScheduleService.assertNotOnTimeOff(staffId, interval);

    const hasAvailability = await this.availabilityRepo.exists({
      where: { staffId, status: StatusType.Active },
    });
    if (!hasAvailability) return null;

    const date = start.toISOString().slice(0, 10);
    const sessions = await this.sessionsOn(date, { staffId });
    const session = sessions.find((s) => intervalContains(s, interval));

    if (!session) {
      const hours = sessions
        .map((s) => `${s.availability.startTime}–${s.availability.endTime}`)
        .join(', ');
      throw new ConflictException(
        `Outside staff ${staffId}'s consultation hours on ${date}` +
          (hours ? ` (available: ${hours})` : ' (no sessions that day)'),
      );
    }

    const a = session.availability;
    if (
      appointmentType &&
      a.appointmentTypes?.length &&
      !a.appointmentTypes.includes(appointmentType)
    )
      throw new BadRequestException(
        `This session only accepts: ${a.appointmentTypes.join(', ')}`,
      );
    if (isVirtual === true && a.consultationMode === Mode.IN_PERSON)
      throw new BadRequestException('This session is in-person only');
    if (isVirtual === false && a.consultationMode === Mode.VIRTUAL)
      throw new BadRequestException('This session is virtual only');

    if (a.maxAppointments) {
      const booked = (await this.bookedAppointments([staffId], session)).filter(
        (b) => !opts.excludeAppointmentIds?.includes(b.id!),
      );
      if (booked.length >= a.maxAppointments)
        throw new ConflictException(
          `Session ${formatInterval(session)} is fully booked (${a.maxAppointments} appointments)`,
        );
    }

    return a;
  }

  // ================= UPDATE / DELETE =================
  async update(id: number, dto: UpdateStaffAvailabilityDto, user?: User) {
    const availability = await this.findOne(id);

    const changes: Partial<StaffAvailability> = { ...dto };
    if (dto.branchId !== undefined || dto.organizationId !== undefined) {
      changes.organizationId = await this.resolveOrganization(
        dto.branchId ?? availability.branchId,
        dto.organizationId ?? availability.organizationId,
      );
    }

    Object.assign(availability, changes, { updatedBy: this.actor(user) });
    delete availability.staff;
    delete availability.staffSchedule;
    delete availability.branch;
    await this.validate(availability);

    await this.availabilityRepo.save(availability);
    return this.findOne(id);
  }

  async remove(id: number) {
    const availability = await this.findOne(id);
    await this.availabilityRepo.remove(availability);
    return { message: `Staff availability ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  /** Per-type rules, shift containment and overlap with other sessions. */
  private async validate(a: StaffAvailability) {
    if (a.availabilityType === T.SPECIFIC_DATE) {
      if (!a.date)
        throw new BadRequestException('date is required for Specific Date');
      a.dayOfWeek = null as unknown as undefined;
      a.effectiveFrom = null as unknown as undefined;
      a.effectiveTo = null as unknown as undefined;
    } else {
      if (a.dayOfWeek === undefined || a.dayOfWeek === null)
        throw new BadRequestException('dayOfWeek is required for Recurring');
      a.effectiveFrom ??= todayIso();
      if (a.effectiveTo && a.effectiveTo < a.effectiveFrom)
        throw new BadRequestException(
          'effectiveTo cannot be before effectiveFrom',
        );
      a.date = null as unknown as undefined;
    }

    const length = toMinutes(a.endTime!) - toMinutes(a.startTime!);
    if (length <= 0)
      throw new BadRequestException(
        'endTime must be after startTime (sessions cannot run past midnight)',
      );
    if ((a.slotDurationMinutes ?? 30) > length)
      throw new BadRequestException(
        `slotDurationMinutes (${a.slotDurationMinutes}) is longer than the session (${length} min)`,
      );
    if (a.consultationMode === Mode.IN_PERSON)
      a.meetingLink = null as unknown as undefined;

    // Must sit inside the linked shift
    if (a.staffScheduleId) {
      const shift = await this.scheduleRepo.findOne({
        where: { id: a.staffScheduleId },
      });
      if (!shift)
        throw new NotFoundException(
          `Staff schedule ${a.staffScheduleId} not found`,
        );
      if (shift.staffId !== a.staffId)
        throw new BadRequestException(
          `Schedule ${shift.id} belongs to a different staff member`,
        );
      if (shift.scheduleType === StaffScheduleTypeEnum.TIME_OFF)
        throw new BadRequestException(
          'Consultation hours cannot be linked to time off',
        );
      const shiftPattern: TimePattern = {
        recurring: shift.scheduleType === StaffScheduleTypeEnum.RECURRING,
        dayOfWeek: shift.dayOfWeek,
        effectiveFrom: shift.effectiveFrom,
        effectiveTo: shift.effectiveTo,
        date: shift.date,
        startTime: shift.startTime!,
        endTime: shift.endTime!,
      };
      if (!patternContains(shiftPattern, this.toPattern(a)))
        throw new BadRequestException(
          `These hours fall outside shift ${shift.id} (${shift.startTime}–${shift.endTime}${shift.effectiveTo ? ` until ${shift.effectiveTo}` : ''})`,
        );
    }

    if (a.status && a.status !== String(StatusType.Active)) return;

    // Specific-date sessions replace recurring ones on their date, so only
    // sessions of the same type can clash
    const others = (
      await this.availabilityRepo.find({
        where: {
          staffId: a.staffId,
          availabilityType: a.availabilityType,
          status: StatusType.Active,
          ...(a.id ? { id: Not(a.id) } : {}),
        },
      })
    ).filter((o) => patternsOverlap(this.toPattern(a), this.toPattern(o)));
    if (others.length)
      throw new ConflictException(
        `Overlaps existing availability ${others[0].id} (${others[0].startTime}–${others[0].endTime})`,
      );
  }

  /**
   * Active sessions on a date. If a staff member has any Specific Date
   * session that day, it replaces their recurring sessions for the day.
   */
  private async sessionsOn(
    date: string,
    filter: Partial<AvailableSlotsQueryDto> = {},
  ): Promise<Session[]> {
    const query = this.availabilityRepo
      .createQueryBuilder('availability')
      .leftJoinAndSelect('availability.staff', 'staff')
      .leftJoinAndSelect('staff.person', 'person')
      .where('availability.status = :active', { active: StatusType.Active })
      .andWhere(
        `((availability.availabilityType = :recurring AND availability.dayOfWeek = :dow AND availability.effectiveFrom <= :date AND (availability.effectiveTo IS NULL OR availability.effectiveTo >= :date))
          OR (availability.availabilityType = :specific AND availability.date = :date))`,
        {
          recurring: T.RECURRING,
          specific: T.SPECIFIC_DATE,
          dow: dayOfWeek(date),
          date,
        },
      );

    if (filter.staffId)
      query.andWhere('availability.staffId = :staffId', {
        staffId: filter.staffId,
      });
    if (filter.branchId)
      query.andWhere('availability.branchId = :branchId', {
        branchId: filter.branchId,
      });
    if (filter.department)
      query.andWhere('availability.department ILIKE :department', {
        department: filter.department,
      });
    if (filter.appointmentType)
      query.andWhere(
        '(:appointmentType = ANY(availability.appointmentTypes) OR cardinality(availability.appointmentTypes) = 0)',
        { appointmentType: filter.appointmentType },
      );
    if (filter.consultationMode)
      query.andWhere('availability.consultationMode IN (:mode, :both)', {
        mode: filter.consultationMode,
        both: Mode.BOTH,
      });

    const all = await query.orderBy('availability.startTime', 'ASC').getMany();

    const overridden = new Set(
      all
        .filter((a) => a.availabilityType === T.SPECIFIC_DATE)
        .map((a) => a.staffId),
    );

    return all
      .filter(
        (a) =>
          a.availabilityType === T.SPECIFIC_DATE || !overridden.has(a.staffId),
      )
      .map((availability) => ({
        availability,
        start: atTime(date, availability.startTime!),
        end: atTime(date, availability.endTime!),
      }));
  }

  private generateSlots(session: Session): Interval[] {
    const a = session.availability;
    const slotMs = (a.slotDurationMinutes ?? 30) * MS_PER_MINUTE;
    const stepMs = slotMs + (a.bufferMinutes ?? 0) * MS_PER_MINUTE;
    const slots: Interval[] = [];
    for (
      let t = session.start.getTime();
      t + slotMs <= session.end.getTime();
      t += stepMs
    ) {
      slots.push({ start: new Date(t), end: new Date(t + slotMs) });
    }
    return slots;
  }

  private bookedAppointments(staffIds: number[], window: Interval) {
    return this.appointmentRepo
      .createQueryBuilder('appointment')
      .select([
        'appointment.id',
        'appointment.staffId',
        'appointment.startTime',
        'appointment.endTime',
      ])
      .where('appointment.staffId IN (:...staffIds)', { staffIds })
      .andWhere('appointment.startTime < :end', { end: window.end })
      .andWhere('appointment.endTime > :start', { start: window.start })
      .andWhere('appointment.appointmentStatus NOT IN (:...nonBlocking)', {
        nonBlocking: NON_BLOCKING_APPOINTMENT_STATUSES,
      })
      .andWhere('appointment.status = :active', { active: StatusType.Active })
      .getMany();
  }

  private interval(appointment: Appointment): Interval {
    return { start: appointment.startTime!, end: appointment.endTime! };
  }

  private describeSession(session: Session) {
    const a = session.availability;
    return {
      availabilityId: a.id,
      start: session.start,
      end: session.end,
      slotDurationMinutes: a.slotDurationMinutes,
      maxPerSlot: a.maxPerSlot,
      maxAppointments: a.maxAppointments,
      appointmentTypes: a.appointmentTypes,
      consultationMode: a.consultationMode,
      consultationFee: a.consultationFee,
      allowWalkIns: a.allowWalkIns,
      department: a.department,
      room: a.room,
      publicNote: a.publicNote,
    };
  }

  private toPattern(a: StaffAvailability): TimePattern {
    return {
      recurring: a.availabilityType !== T.SPECIFIC_DATE,
      dayOfWeek: a.dayOfWeek,
      effectiveFrom: a.effectiveFrom,
      effectiveTo: a.effectiveTo,
      date: a.date,
      startTime: a.startTime!,
      endTime: a.endTime!,
    };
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
