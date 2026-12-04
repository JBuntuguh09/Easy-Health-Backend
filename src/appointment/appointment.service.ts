import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager, Repository } from 'typeorm';
import { User } from 'src/auth/entities/user.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import {
  AppointmentContactTypeEnum,
  AppointmentStatusEnum as S,
  AppointmentTypeEnum,
  ConsultationModeEnum,
  StaffTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { addDays, todayIso, toIsoDate } from 'src/common/utils/schedule-time';
import { Patient } from 'src/patient/entities/patient.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { StaffAvailabilityService } from 'src/staff-availability/staff-availability.service';
import { NON_BLOCKING_APPOINTMENT_STATUSES } from './appointment.constants';
import {
  CancelAppointmentDto,
  CreateAppointmentDto,
  FilterAppointmentDto,
  QuickAppointmentDto,
  RescheduleAppointmentDto,
  UpdateAppointmentStatusDto,
} from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { Appointment } from './entities/appointment.entity';

const DEFAULT_DURATION_MINUTES = 30;
/** Doctors tried before giving up when bookings race for the same slot */
const MAX_QUICK_ATTEMPTS = 5;
const MINUTE_MS = 60_000;

/** States that no longer occupy a time slot. */
const NON_BLOCKING = NON_BLOCKING_APPOINTMENT_STATUSES;

/** States from which nothing else can happen. */
const FINAL: S[] = [S.COMPLETED, S.CANCELLED, S.NO_SHOW, S.RESCHEDULED];

/**
 * Allowed workflow moves. CANCELLED and RESCHEDULED are reached only through
 * their dedicated endpoints (they need a reason / create a new appointment).
 */
const TRANSITIONS: Record<S, S[]> = {
  [S.SCHEDULED]: [S.CONFIRMED, S.CHECKED_IN, S.NO_SHOW],
  [S.CONFIRMED]: [S.CHECKED_IN, S.NO_SHOW],
  [S.CHECKED_IN]: [S.IN_PROGRESS, S.COMPLETED],
  [S.IN_PROGRESS]: [S.COMPLETED],
  [S.COMPLETED]: [],
  [S.CANCELLED]: [],
  [S.NO_SHOW]: [],
  [S.RESCHEDULED]: [],
};

const RELATIONS = [
  'patient',
  'patient.person',
  'staff',
  'staff.person',
  'branch',
  'rescheduledFrom',
  'relatedAppointment',
  'relatedAppointments',
];

@Injectable()
export class AppointmentService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    @InjectRepository(Patient)
    private readonly patientRepo: Repository<Patient>,
    @InjectRepository(Staff) private readonly staffRepo: Repository<Staff>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    private readonly codeCounter: CodeCountersService,
    private readonly staffAvailabilityService: StaffAvailabilityService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreateAppointmentDto, user?: User) {
    const createdBy = dto.createdBy ?? this.actor(user);

    await this.assertPatientExists(dto.patientId);
    if (dto.staffId) await this.assertStaffExists(dto.staffId);
    if (dto.relatedAppointmentId)
      await this.assertRelatedAppointment(
        dto.relatedAppointmentId,
        dto.patientId,
      );
    const contact = await this.resolveContact(dto.patientId, dto);
    const organizationId = await this.resolveOrganization(
      dto.branchId,
      dto.organizationId,
    );

    const { start, end, durationMinutes } = this.resolveTimes(
      dto.startTime,
      dto.endTime,
      dto.durationMinutes,
    );
    await this.assertSlotAvailable({
      staffId: dto.staffId,
      patientId: dto.patientId,
      start,
      end,
      appointmentType: dto.appointmentType,
      isVirtual: contact.isVirtual,
    });

    // Only allow creating in a "starting" state
    const appointmentStatus = dto.appointmentStatus ?? S.SCHEDULED;
    if (![S.SCHEDULED, S.CONFIRMED].includes(appointmentStatus)) {
      throw new BadRequestException(
        `A new appointment must be ${S.SCHEDULED} or ${S.CONFIRMED}`,
      );
    }

    const appointment = this.appointmentRepo.create({
      ...dto,
      ...contact,
      organizationId,
      code:
        dto.code ?? (await this.codeCounter.generate('APT', 6, dto.branchId)),
      startTime: start,
      endTime: end,
      durationMinutes,
      appointmentStatus,
      status: dto.status ?? StatusType.Active,
      createdBy,
    });

    const { id } = await this.appointmentRepo.save(appointment);
    return this.findOne(id as number);
  }

  // ================= QUICK BOOKING =================
  /**
   * bookEmpty = true: books with no staff (startTime defaults to now).
   * Otherwise finds the doctors free at startTime (or, without one, at the
   * earliest free slot in the search window) and assigns one at random.
   */
  async quickCreate(dto: QuickAppointmentDto, user?: User) {
    const { bookEmpty, fromDate, searchDays, staffType, startTime, ...rest } =
      dto;

    if (bookEmpty) {
      const appointment = await this.create(
        {
          ...rest,
          startTime: startTime ?? new Date().toISOString(),
        },
        user,
      );
      return { appointment, assigned: false, candidates: 0 };
    }

    const preferred = startTime ? new Date(startTime) : undefined;
    const days = preferred
      ? [toIsoDate(preferred)]
      : Array.from({ length: searchDays ?? 7 }, (_, i) =>
          addDays(fromDate ?? todayIso(), i),
        );

    for (const date of days) {
      const options = await this.freeStaffOn(date, dto, preferred);
      if (!options) continue;

      const errors: string[] = [];
      for (const staffId of this.shuffle(options.staffIds).slice(
        0,
        MAX_QUICK_ATTEMPTS,
      )) {
        try {
          const appointment = await this.create(
            {
              ...rest,
              staffId,
              startTime: options.start.toISOString(),
              durationMinutes: rest.durationMinutes ?? options.slotMinutes,
            },
            user,
          );
          return {
            appointment,
            assigned: true,
            candidates: options.staffIds.length,
          };
        } catch (error) {
          // Someone else took the slot meanwhile: try the next doctor
          if (!(error instanceof ConflictException)) throw error;
          errors.push(error.message);
        }
      }
      if (preferred)
        throw new ConflictException(
          `Could not book any available ${staffType ?? StaffTypeEnum.DOCTOR}: ${errors.join('; ')}`,
        );
    }

    const kind = (staffType ?? StaffTypeEnum.DOCTOR).toLowerCase();
    throw new NotFoundException(
      preferred
        ? `No ${kind} is available at ${preferred.toISOString()}; try another time or set bookEmpty to true`
        : `No ${kind} has a free slot between ${days[0]} and ${days[days.length - 1]}; widen searchDays or set bookEmpty to true`,
    );
  }

  /**
   * Staff of the requested type who are free on `date`: at `preferred` if
   * given, otherwise at the earliest free slot of the day.
   */
  private async freeStaffOn(
    date: string,
    dto: QuickAppointmentDto,
    preferred?: Date,
  ) {
    const { staff } = await this.staffAvailabilityService.slots({
      date,
      branchId: dto.branchId,
      department: dto.department,
      appointmentType: dto.appointmentType,
      consultationMode:
        (dto.isVirtual ?? (dto.contactType ? true : undefined)) === undefined
          ? undefined
          : (dto.isVirtual ?? true)
            ? ConsultationModeEnum.VIRTUAL
            : ConsultationModeEnum.IN_PERSON,
    });

    const wanted = dto.staffType ?? StaffTypeEnum.DOCTOR;
    const free = staff
      .filter(
        (s) =>
          s.staff?.staffType === wanted &&
          s.staff?.status === String(StatusType.Active),
      )
      .flatMap((s) =>
        s.sessions.flatMap((session) =>
          session.slots.map((slot) => ({ staffId: s.staffId, ...slot })),
        ),
      )
      .filter((slot) =>
        preferred
          ? slot.start <= preferred && preferred < slot.end
          : slot.start.getTime() >= Date.now(),
      );
    if (!free.length) return null;

    const start =
      preferred ?? new Date(Math.min(...free.map((s) => s.start.getTime())));
    const atStart = free.filter((s) =>
      preferred ? true : s.start.getTime() === start.getTime(),
    );
    const first = atStart[0];
    return {
      start,
      slotMinutes: Math.round(
        (first.end.getTime() - first.start.getTime()) / MINUTE_MS,
      ),
      staffIds: [...new Set(atStart.map((s) => s.staffId))],
    };
  }

  /** Fisher–Yates shuffle (returns a new array). */
  private shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterAppointmentDto) {
    const {
      search,
      patientId,
      staffId,
      branchId,
      organizationId,
      department,
      appointmentStatus,
      appointmentType,
      priority,
      isVirtual,
      contactType,
      relatedAppointmentId,
      startDate,
      endDate,
      status,
      page,
      limit,
    } = filter;

    const query = this.appointmentRepo
      .createQueryBuilder('appointment')
      .leftJoinAndSelect('appointment.patient', 'patient')
      .leftJoinAndSelect('patient.person', 'patientPerson')
      .leftJoinAndSelect('appointment.staff', 'staff')
      .leftJoinAndSelect('staff.person', 'staffPerson')
      .leftJoinAndSelect('appointment.branch', 'branch');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('appointment.code ILIKE :search')
            .orWhere('appointment.reason ILIKE :search')
            .orWhere('patient.code ILIKE :search')
            .orWhere('patientPerson.firstName ILIKE :search')
            .orWhere('patientPerson.lastName ILIKE :search')
            .orWhere('patientPerson.phoneNumber ILIKE :search')
            .orWhere('staffPerson.firstName ILIKE :search')
            .orWhere('staffPerson.lastName ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }

    if (patientId)
      query.andWhere('appointment.patientId = :patientId', { patientId });
    if (staffId) query.andWhere('appointment.staffId = :staffId', { staffId });

    // Branch filter takes precedence over organization filter
    if (branchId) {
      query.andWhere('appointment.branchId = :branchId', { branchId });
    } else if (organizationId) {
      query.andWhere('appointment.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (department)
      query.andWhere('appointment.department ILIKE :department', {
        department,
      });
    if (appointmentStatus)
      query.andWhere('appointment.appointmentStatus = :appointmentStatus', {
        appointmentStatus,
      });
    if (appointmentType)
      query.andWhere('appointment.appointmentType = :appointmentType', {
        appointmentType,
      });
    if (priority)
      query.andWhere('appointment.priority = :priority', { priority });
    if (isVirtual !== undefined)
      query.andWhere('appointment.isVirtual = :isVirtual', { isVirtual });
    if (contactType)
      query.andWhere('appointment.contactType = :contactType', {
        contactType,
      });
    if (relatedAppointmentId)
      query.andWhere(
        'appointment.relatedAppointmentId = :relatedAppointmentId',
        {
          relatedAppointmentId,
        },
      );
    if (startDate)
      query.andWhere('appointment.startTime >= :startDate', {
        startDate: new Date(startDate),
      });
    if (endDate)
      query.andWhere('appointment.startTime < :endDate', {
        endDate: this.inclusiveEnd(endDate),
      });
    if (status && status !== StatusType.All)
      query.andWhere('appointment.status = :status', { status });

    query.orderBy('appointment.startTime', 'DESC');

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
    const appointment = await this.appointmentRepo.findOne({
      where: { id },
      relations: RELATIONS,
    });
    if (!appointment)
      throw new NotFoundException(`Appointment with ID ${id} not found`);
    return appointment;
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdateAppointmentDto, user?: User) {
    const appointment = await this.findOne(id);
    this.assertNotFinal(appointment);

    const { appointmentStatus, ...changes } = dto;

    if (
      changes.patientId !== undefined &&
      changes.patientId !== appointment.patientId
    )
      await this.assertPatientExists(changes.patientId);
    if (changes.staffId && changes.staffId !== appointment.staffId)
      await this.assertStaffExists(changes.staffId);

    // Related appointment: re-check when it or the patient changes; null unlinks
    const relatedAppointmentId =
      changes.relatedAppointmentId !== undefined
        ? changes.relatedAppointmentId
        : appointment.relatedAppointmentId;
    if (
      relatedAppointmentId &&
      (changes.relatedAppointmentId !== undefined ||
        changes.patientId !== undefined)
    ) {
      await this.assertRelatedAppointment(
        relatedAppointmentId,
        changes.patientId ?? appointment.patientId!,
        id,
      );
    }

    // Contact: merge with what is stored, then normalise
    let contact: Awaited<ReturnType<typeof this.resolveContact>> | undefined;
    if (
      changes.isVirtual !== undefined ||
      changes.contactType !== undefined ||
      changes.contactPhone !== undefined ||
      changes.patientId !== undefined
    ) {
      const goingInPerson = changes.isVirtual === false;
      contact = await this.resolveContact(
        changes.patientId ?? appointment.patientId!,
        {
          isVirtual:
            changes.isVirtual ??
            (changes.contactType ? true : appointment.isVirtual),
          contactType: goingInPerson
            ? changes.contactType
            : (changes.contactType ?? appointment.contactType ?? undefined),
          contactPhone:
            changes.contactPhone ?? appointment.contactPhone ?? undefined,
        },
      );
    }

    if (
      changes.branchId !== undefined ||
      changes.organizationId !== undefined
    ) {
      changes.organizationId = await this.resolveOrganization(
        changes.branchId ?? appointment.branchId,
        changes.organizationId ?? appointment.organizationId,
      );
    }

    // Recalculate the slot if any time field changed
    const timesChanged =
      changes.startTime !== undefined ||
      changes.endTime !== undefined ||
      changes.durationMinutes !== undefined;

    let times: { start: Date; end: Date; durationMinutes: number } | undefined;
    if (timesChanged) {
      times = this.resolveTimes(
        changes.startTime ?? appointment.startTime!,
        // a new start without a new end keeps the duration, not the old end
        changes.endTime ??
          (changes.startTime !== undefined ||
          changes.durationMinutes !== undefined
            ? undefined
            : appointment.endTime),
        changes.durationMinutes ?? appointment.durationMinutes,
      );
    }

    const staffId = changes.staffId ?? appointment.staffId;
    const patientId = changes.patientId ?? appointment.patientId!;
    if (
      timesChanged ||
      changes.staffId !== undefined ||
      changes.patientId !== undefined ||
      changes.appointmentType !== undefined ||
      contact !== undefined
    ) {
      await this.assertSlotAvailable({
        staffId,
        patientId,
        start: times?.start ?? appointment.startTime!,
        end: times?.end ?? appointment.endTime!,
        appointmentType: changes.appointmentType ?? appointment.appointmentType,
        isVirtual: contact?.isVirtual ?? appointment.isVirtual,
        excludeIds: [id],
      });
    }

    // Time fields are applied from `times` below (they need Date conversion)
    const rest: Partial<UpdateAppointmentDto> = { ...changes };
    delete rest.startTime;
    delete rest.endTime;
    delete rest.durationMinutes;
    Object.assign(appointment, rest, contact ?? {}, {
      relatedAppointmentId,
      updatedBy: this.actor(user),
    });
    if (times) {
      appointment.startTime = times.start;
      appointment.endTime = times.end;
      appointment.durationMinutes = times.durationMinutes;
    }
    if (
      appointmentStatus &&
      appointmentStatus !== appointment.appointmentStatus
    ) {
      this.applyStatus(appointment, appointmentStatus);
    }

    // let the *_Id columns drive the FKs
    this.detachRelations(appointment);
    await this.appointmentRepo.save(appointment);
    return this.findOne(id);
  }

  // ================= STATUS =================
  async updateStatus(id: number, dto: UpdateAppointmentStatusDto, user?: User) {
    const appointment = await this.findOne(id);
    this.applyStatus(appointment, dto.appointmentStatus);

    if (dto.notes) {
      appointment.notes = appointment.notes
        ? `${appointment.notes}\n${dto.notes}`
        : dto.notes;
    }
    appointment.updatedBy = this.actor(user);

    this.detachRelations(appointment);
    await this.appointmentRepo.save(appointment);
    return this.findOne(id);
  }

  async cancel(id: number, dto: CancelAppointmentDto, user?: User) {
    const appointment = await this.findOne(id);
    this.assertNotFinal(appointment);
    if (appointment.appointmentStatus === S.IN_PROGRESS) {
      throw new BadRequestException(
        'An appointment in progress cannot be cancelled; complete it instead',
      );
    }

    const by = this.actor(user);
    Object.assign(appointment, {
      appointmentStatus: S.CANCELLED,
      cancelledAt: new Date(),
      cancelledBy: by,
      cancellationReason: dto.cancellationReason,
      updatedBy: by,
    });

    this.detachRelations(appointment);
    await this.appointmentRepo.save(appointment);
    return this.findOne(id);
  }

  /**
   * Marks the appointment as RESCHEDULED and creates a new one for the new
   * slot, linked back through `rescheduledFromId`.
   */
  async reschedule(id: number, dto: RescheduleAppointmentDto, user?: User) {
    const original = await this.findOne(id);
    if (
      ![S.SCHEDULED, S.CONFIRMED].includes(
        original.appointmentStatus ?? S.SCHEDULED,
      )
    ) {
      throw new BadRequestException(
        `Only ${S.SCHEDULED} or ${S.CONFIRMED} appointments can be rescheduled (this one is ${original.appointmentStatus})`,
      );
    }

    const staffId = dto.staffId ?? original.staffId;
    if (dto.staffId && dto.staffId !== original.staffId)
      await this.assertStaffExists(dto.staffId);

    const { start, end, durationMinutes } = this.resolveTimes(
      dto.startTime,
      dto.endTime,
      original.durationMinutes,
    );
    await this.assertSlotAvailable({
      staffId,
      patientId: original.patientId!,
      start,
      end,
      appointmentType: original.appointmentType,
      isVirtual: original.isVirtual,
      excludeIds: [id],
    });

    const by = this.actor(user);
    const code = await this.codeCounter.generate('APT', 6, original.branchId);

    const newId = await this.dataSource.transaction(
      async (manager: EntityManager) => {
        const repo = manager.getRepository(Appointment);

        await repo.update(id, {
          appointmentStatus: S.RESCHEDULED,
          updatedBy: by,
        });

        const created = await repo.save(
          repo.create({
            code,
            patientId: original.patientId,
            staffId,
            branchId: original.branchId,
            organizationId: original.organizationId,
            department: original.department,
            room: original.room,
            appointmentType: original.appointmentType,
            priority: original.priority,
            reason: dto.reason ?? original.reason,
            symptoms: original.symptoms,
            notes: original.notes,
            isVirtual: original.isVirtual,
            meetingLink: original.meetingLink,
            contactType: original.contactType,
            contactPhone: original.contactPhone,
            relatedAppointmentId: original.relatedAppointmentId,
            startTime: start,
            endTime: end,
            durationMinutes,
            appointmentStatus: S.SCHEDULED,
            rescheduledFromId: id,
            status: StatusType.Active,
            createdBy: by,
          }),
        );
        return created.id as number;
      },
    );

    return this.findOne(newId);
  }

  // ================= DELETE =================
  async remove(id: number) {
    const appointment = await this.findOne(id);
    await this.appointmentRepo.remove(appointment);
    return { message: `Appointment ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  /**
   * Works out start/end/duration. An explicit end wins over duration;
   * otherwise end = start + duration.
   */
  private resolveTimes(
    startInput: string | Date,
    endInput?: string | Date,
    durationInput?: number,
  ) {
    const start = new Date(startInput);
    if (Number.isNaN(start.getTime()))
      throw new BadRequestException('startTime is not a valid date');

    let end: Date;
    let durationMinutes: number;
    if (endInput) {
      end = new Date(endInput);
      if (Number.isNaN(end.getTime()))
        throw new BadRequestException('endTime is not a valid date');
      durationMinutes = Math.round(
        (end.getTime() - start.getTime()) / MINUTE_MS,
      );
    } else {
      durationMinutes = durationInput ?? DEFAULT_DURATION_MINUTES;
      end = new Date(start.getTime() + durationMinutes * MINUTE_MS);
    }

    if (end <= start)
      throw new BadRequestException('endTime must be after startTime');

    return { start, end, durationMinutes };
  }

  /**
   * Rejects a booking the staff member or patient can't take:
   * - staff on time off, or outside their consultation hours (when they have
   *   availability set up), wrong appointment type / mode, or session full
   * - overlapping an active appointment of the staff member (up to the
   *   session's maxPerSlot for group sessions) or of the patient
   */
  private async assertSlotAvailable(opts: {
    staffId?: number;
    patientId: number;
    start: Date;
    end: Date;
    appointmentType?: AppointmentTypeEnum;
    isVirtual?: boolean;
    excludeIds?: number[];
  }) {
    const { staffId, patientId, start, end, excludeIds = [] } = opts;

    const findClashes = (column: 'staffId' | 'patientId', value: number) => {
      const qb = this.appointmentRepo
        .createQueryBuilder('a')
        .where(`a.${column} = :value`, { value })
        .andWhere('a.startTime < :end', { end })
        .andWhere('a.endTime > :start', { start })
        .andWhere('a.appointmentStatus NOT IN (:...nonBlocking)', {
          nonBlocking: NON_BLOCKING,
        })
        .andWhere('a.status = :active', { active: StatusType.Active });
      if (excludeIds.length)
        qb.andWhere('a.id NOT IN (:...excludeIds)', { excludeIds });
      return qb.orderBy('a.startTime', 'ASC').getMany();
    };

    const describe = (a: Appointment) =>
      `${a.code} (${a.startTime?.toISOString()} – ${a.endTime?.toISOString()})`;

    if (staffId) {
      const session = await this.staffAvailabilityService.assertBookable({
        staffId,
        start,
        end,
        appointmentType: opts.appointmentType,
        isVirtual: opts.isVirtual,
        excludeAppointmentIds: excludeIds,
      });
      const capacity = session?.maxPerSlot ?? 1;

      const clashes = await findClashes('staffId', staffId);
      if (clashes.length >= capacity)
        throw new ConflictException(
          capacity > 1
            ? `This group slot is full (${capacity} patients)`
            : `Staff ${staffId} already has appointment ${describe(clashes[0])} in this time slot`,
        );
    }

    const [clash] = await findClashes('patientId', patientId);
    if (clash)
      throw new ConflictException(
        `Patient ${patientId} already has appointment ${describe(clash)} in this time slot`,
      );
  }

  /** Validates a workflow move and stamps the matching timestamp. */
  private applyStatus(appointment: Appointment, next: S) {
    const current = appointment.appointmentStatus ?? S.SCHEDULED;
    if (current === next) return;

    if (next === S.CANCELLED)
      throw new BadRequestException(
        'Use PATCH /appointment/:id/cancel to cancel an appointment',
      );
    if (next === S.RESCHEDULED)
      throw new BadRequestException(
        'Use POST /appointment/:id/reschedule to reschedule an appointment',
      );
    if (!TRANSITIONS[current].includes(next)) {
      const allowed = TRANSITIONS[current];
      throw new BadRequestException(
        `Cannot move an appointment from ${current} to ${next}` +
          (allowed.length ? ` (allowed: ${allowed.join(', ')})` : ''),
      );
    }

    appointment.appointmentStatus = next;
    const now = new Date();
    if (next === S.CHECKED_IN) appointment.checkedInAt = now;
    if (next === S.COMPLETED) {
      appointment.completedAt = now;
      appointment.checkedInAt ??= now;
    }
  }

  private assertNotFinal(appointment: Appointment) {
    if (FINAL.includes(appointment.appointmentStatus ?? S.SCHEDULED)) {
      throw new BadRequestException(
        `Appointment is ${appointment.appointmentStatus} and can no longer be changed`,
      );
    }
  }

  private async assertPatientExists(patientId: number) {
    const exists = await this.patientRepo.exists({ where: { id: patientId } });
    if (!exists)
      throw new NotFoundException(`Patient with ID ${patientId} not found`);
  }

  /** The related appointment must exist, be another one, and be the same patient's. */
  private async assertRelatedAppointment(
    relatedId: number,
    patientId: number,
    selfId?: number,
  ) {
    if (selfId !== undefined && relatedId === selfId)
      throw new BadRequestException(
        'An appointment cannot be related to itself',
      );
    const related = await this.appointmentRepo.findOne({
      where: { id: relatedId },
      select: { id: true, patientId: true },
    });
    if (!related)
      throw new NotFoundException(
        `Related appointment with ID ${relatedId} not found`,
      );
    if (related.patientId !== patientId)
      throw new BadRequestException(
        `Related appointment ${relatedId} belongs to a different patient`,
      );
  }

  /**
   * contactType implies a virtual appointment; virtual without a type means
   * Video; in person clears the type. Audio calls need a phone number and fall
   * back to the patient's own.
   */
  private async resolveContact(
    patientId: number,
    input: {
      isVirtual?: boolean;
      contactType?: AppointmentContactTypeEnum;
      contactPhone?: string;
    },
  ) {
    if (input.contactType && input.isVirtual === false)
      throw new BadRequestException(
        'contactType is only for virtual appointments; drop it or set isVirtual to true',
      );

    const isVirtual = input.isVirtual ?? !!input.contactType;
    const contactType = isVirtual
      ? (input.contactType ?? AppointmentContactTypeEnum.VIDEO)
      : null;
    let contactPhone = input.contactPhone ?? null;

    if (contactType === AppointmentContactTypeEnum.AUDIO && !contactPhone) {
      const patient = await this.patientRepo.findOne({
        where: { id: patientId },
        relations: ['person'],
      });
      contactPhone =
        patient?.person?.phoneNumber ?? patient?.person?.phoneNumber2 ?? null;
      if (!contactPhone)
        throw new BadRequestException(
          'An Audio Call needs a contactPhone; the patient has no phone number on file',
        );
    }

    return { isVirtual, contactType, contactPhone };
  }

  private async assertStaffExists(staffId: number) {
    const exists = await this.staffRepo.exists({ where: { id: staffId } });
    if (!exists)
      throw new NotFoundException(`Staff with ID ${staffId} not found`);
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
    if (organizationId && organizationId !== branch.organizationId) {
      throw new BadRequestException(
        `Branch ${branchId} does not belong to organization ${organizationId}`,
      );
    }
    return branch.organizationId;
  }

  /** "2026-12-31" → start of 2027-01-01, so the whole end day is included. */
  private inclusiveEnd(value: string) {
    const date = new Date(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value))
      date.setUTCDate(date.getUTCDate() + 1);
    return date;
  }

  /** Loaded relations would override the *_Id columns on save. */
  private detachRelations(appointment: Appointment) {
    delete appointment.patient;
    delete appointment.staff;
    delete appointment.branch;
    delete appointment.rescheduledFrom;
    delete appointment.relatedAppointment;
    delete appointment.relatedAppointments;
  }
}
