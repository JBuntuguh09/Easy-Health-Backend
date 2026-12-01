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
  AppointmentStatusEnum as S,
  AppointmentTypeEnum,
  StatusType,
} from 'src/common/enum/enums.enum';
import { Patient } from 'src/patient/entities/patient.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import { StaffAvailabilityService } from 'src/staff-availability/staff-availability.service';
import { NON_BLOCKING_APPOINTMENT_STATUSES } from './appointment.constants';
import {
  CancelAppointmentDto,
  CreateAppointmentDto,
  FilterAppointmentDto,
  RescheduleAppointmentDto,
  UpdateAppointmentStatusDto,
} from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { Appointment } from './entities/appointment.entity';

const DEFAULT_DURATION_MINUTES = 30;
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
      isVirtual: dto.isVirtual,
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
      changes.isVirtual !== undefined
    ) {
      await this.assertSlotAvailable({
        staffId,
        patientId,
        start: times?.start ?? appointment.startTime!,
        end: times?.end ?? appointment.endTime!,
        appointmentType: changes.appointmentType ?? appointment.appointmentType,
        isVirtual: changes.isVirtual ?? appointment.isVirtual,
        excludeIds: [id],
      });
    }

    // Time fields are applied from `times` below (they need Date conversion)
    const rest: Partial<UpdateAppointmentDto> = { ...changes };
    delete rest.startTime;
    delete rest.endTime;
    delete rest.durationMinutes;
    Object.assign(appointment, rest, { updatedBy: this.actor(user) });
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
  }
}
