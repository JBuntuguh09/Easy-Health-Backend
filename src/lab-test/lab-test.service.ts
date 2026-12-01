import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager, In, Repository } from 'typeorm';
import { Appointment } from 'src/appointment/entities/appointment.entity';
import { User } from 'src/auth/entities/user.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import {
  LabResultFlagEnum as Flag,
  LabResultTypeEnum,
  LabTestStatusEnum as S,
  StatusType,
} from 'src/common/enum/enums.enum';
import {
  LabTestList,
  LabTestParameter,
} from 'src/lab-test-list/entities/lab-test-list.entity';
import { LabTestListService } from 'src/lab-test-list/lab-test-list.service';
import { Patient } from 'src/patient/entities/patient.entity';
import { Staff } from 'src/staff/entities/staff.entity';
import {
  CancelLabTestDto,
  CollectSampleDto,
  CreateLabTestDto,
  FilterLabTestDto,
  LabTestItemInputDto,
  ReceiveSampleDto,
  RecordResultsDto,
  RejectSampleDto,
  VerifyLabTestDto,
} from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { LabTestItem } from './entities/lab-test-item.entity';
import { LabTest, LabTestResult } from './entities/lab-test.entity';

/** Nothing can change once a test is in one of these states. */
const LOCKED: S[] = [S.VERIFIED, S.CANCELLED];

const RELATIONS = [
  'items',
  'items.labTestList',
  'patient',
  'patient.person',
  'appointment',
  'orderedBy',
  'collectedBy',
  'performedBy',
  'verifiedBy',
  'branch',
];

/** Relations removed before saving the order header. */
const HEADER_RELATIONS = [
  'items',
  'patient',
  'appointment',
  'orderedBy',
  'collectedBy',
  'performedBy',
  'verifiedBy',
  'branch',
] as const;

const PRIORITY_RANK = `CASE labTest.priority WHEN 'STAT' THEN 0 WHEN 'Urgent' THEN 1 ELSE 2 END`;

@Injectable()
export class LabTestService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(LabTest)
    private readonly labTestRepo: Repository<LabTest>,
    @InjectRepository(LabTestList)
    private readonly catalogueRepo: Repository<LabTestList>,
    @InjectRepository(Patient)
    private readonly patientRepo: Repository<Patient>,
    @InjectRepository(Staff) private readonly staffRepo: Repository<Staff>,
    @InjectRepository(Appointment)
    private readonly appointmentRepo: Repository<Appointment>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    private readonly labTestListService: LabTestListService,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= ORDER =================
  /** Orders one or more catalogue tests for a patient as a single order. */
  async create(dto: CreateLabTestDto, user?: User) {
    const createdBy = dto.createdBy ?? this.actor(user);

    await this.assertPatientExists(dto.patientId);
    if (dto.appointmentId)
      await this.assertAppointmentForPatient(dto.appointmentId, dto.patientId);
    if (dto.orderedById) await this.assertStaffExists(dto.orderedById);
    const organizationId = await this.resolveOrganization(
      dto.branchId,
      dto.organizationId,
    );

    const catalogue = await this.getOrderableTests(dto.tests);
    const items = dto.tests.map((input, i) =>
      this.buildItem(catalogue.get(input.labTestListId)!, input, {
        insurance: !!dto.insuranceApplied,
        sortOrder: i,
      }),
    );

    // Generated in its own counter transaction, so do it before ours
    const code =
      dto.code ?? (await this.codeCounter.generate('LBT', 6, dto.branchId));

    const fields: Partial<CreateLabTestDto> = { ...dto };
    delete fields.tests;

    const id = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(LabTest);
      const saved = await repo.save(
        repo.create({
          ...fields,
          organizationId,
          code,
          items,
          price: this.total(items),
          labTestStatus: S.ORDERED,
          orderedAt: new Date(),
          status: dto.status ?? StatusType.Active,
          createdBy,
        }),
      );
      return saved.id as number;
    });

    return this.findOne(id);
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterLabTestDto) {
    const {
      search,
      patientId,
      labTestListId,
      appointmentId,
      orderedById,
      labTestStatus,
      priority,
      billStatus,
      hasCriticalResult,
      branchId,
      organizationId,
      startDate,
      endDate,
      status,
      page,
      limit,
    } = filter;

    // Only many-to-one joins here, so there is one row per order
    const query = this.labTestRepo
      .createQueryBuilder('labTest')
      .leftJoin('labTest.patient', 'patient')
      .leftJoin('patient.person', 'patientPerson');

    if (search) {
      const itemMatch = query
        .subQuery()
        .select('1')
        .from(LabTestItem, 'searchItem')
        .where('searchItem.labTestId = labTest.id')
        .andWhere(
          '(searchItem.testName ILIKE :search OR searchItem.testCode ILIKE :search)',
        )
        .getQuery();

      query.andWhere(
        new Brackets((qb) => {
          qb.where('labTest.code ILIKE :search')
            .orWhere('labTest.sampleId ILIKE :search')
            .orWhere(`EXISTS ${itemMatch}`)
            .orWhere('patient.code ILIKE :search')
            .orWhere('patientPerson.firstName ILIKE :search')
            .orWhere('patientPerson.lastName ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }

    if (patientId)
      query.andWhere('labTest.patientId = :patientId', { patientId });
    if (labTestListId) {
      const hasTest = query
        .subQuery()
        .select('1')
        .from(LabTestItem, 'filterItem')
        .where('filterItem.labTestId = labTest.id')
        .andWhere('filterItem.labTestListId = :labTestListId')
        .getQuery();
      query.andWhere(`EXISTS ${hasTest}`, { labTestListId });
    }
    if (appointmentId)
      query.andWhere('labTest.appointmentId = :appointmentId', {
        appointmentId,
      });
    if (orderedById)
      query.andWhere('labTest.orderedById = :orderedById', { orderedById });
    if (labTestStatus)
      query.andWhere('labTest.labTestStatus = :labTestStatus', {
        labTestStatus,
      });
    if (priority) query.andWhere('labTest.priority = :priority', { priority });
    if (billStatus)
      query.andWhere('labTest.billStatus = :billStatus', { billStatus });
    if (hasCriticalResult !== undefined)
      query.andWhere('labTest.hasCriticalResult = :hasCriticalResult', {
        hasCriticalResult,
      });

    // Branch filter takes precedence over organization filter
    if (branchId) {
      query.andWhere('labTest.branchId = :branchId', { branchId });
    } else if (organizationId) {
      query.andWhere('labTest.organizationId = :organizationId', {
        organizationId,
      });
    }

    if (startDate)
      query.andWhere('labTest.orderedAt >= :startDate', {
        startDate: new Date(startDate),
      });
    if (endDate)
      query.andWhere('labTest.orderedAt < :endDate', {
        endDate: this.inclusiveEnd(endDate),
      });
    if (status && status !== StatusType.All)
      query.andWhere('labTest.status = :status', { status });

    // Lab work queue order: STAT first, then newest orders.
    // Fetch the page of ids first, then load the orders with their items.
    const paginate = !!(page && limit);
    const total = paginate ? await query.clone().getCount() : undefined;

    query
      .select('labTest.id', 'id')
      .addSelect(PRIORITY_RANK, 'priority_rank')
      .orderBy('priority_rank', 'ASC')
      .addOrderBy('labTest.orderedAt', 'DESC');
    if (paginate) query.offset((page - 1) * limit).limit(limit);

    const ids = (await query.getRawMany<{ id: number }>()).map((r) => r.id);
    const data = await this.loadInOrder(ids);

    if (paginate) {
      return {
        data,
        total: total!,
        page,
        limit,
        lastPage: Math.ceil(total! / limit),
      };
    }
    return { data, total: data.length };
  }

  // ================= FIND ONE =================
  async findOne(id: number) {
    const labTest = await this.labTestRepo.findOne({
      where: { id },
      relations: RELATIONS,
      order: { items: { sortOrder: 'ASC' } },
    });
    if (!labTest)
      throw new NotFoundException(`Lab test with ID ${id} not found`);
    return labTest;
  }

  async findByCode(code: string) {
    const labTest = await this.labTestRepo.findOne({
      where: { code },
      relations: RELATIONS,
      order: { items: { sortOrder: 'ASC' } },
    });
    if (!labTest)
      throw new NotFoundException(
        `Lab test with order number ${code} not found`,
      );
    return labTest;
  }

  // ================= UPDATE ORDER DETAILS =================
  async update(id: number, dto: UpdateLabTestDto, user?: User) {
    const labTest = await this.findOne(id);
    this.assertNotLocked(labTest);

    if (
      dto.appointmentId !== undefined &&
      dto.appointmentId !== labTest.appointmentId &&
      dto.appointmentId
    )
      await this.assertAppointmentForPatient(
        dto.appointmentId,
        labTest.patientId!,
      );
    if (dto.orderedById && dto.orderedById !== labTest.orderedById)
      await this.assertStaffExists(dto.orderedById);

    const { tests, ...rest } = dto;
    const changes: Partial<LabTest> = { ...rest };
    if (dto.branchId !== undefined || dto.organizationId !== undefined) {
      changes.organizationId = await this.resolveOrganization(
        dto.branchId ?? labTest.branchId,
        dto.organizationId ?? labTest.organizationId,
      );
    }

    const insurance = dto.insuranceApplied ?? !!labTest.insuranceApplied;
    const current = labTest.items ?? [];
    let items = current;
    let removed: LabTestItem[] = [];

    if (tests !== undefined) {
      // Tests can only change before the sample is taken
      this.assertStatusIn(labTest, [S.ORDERED], 'change the tests');

      const catalogue = await this.getOrderableTests(
        tests.filter(
          (t) => !current.some((i) => i.labTestListId === t.labTestListId),
        ),
      );
      items = tests.map((input, i) => {
        const existing = current.find(
          (item) => item.labTestListId === input.labTestListId,
        );
        if (!existing)
          return this.buildItem(catalogue.get(input.labTestListId)!, input, {
            insurance,
            sortOrder: i,
          });

        existing.sortOrder = i;
        if (input.price !== undefined) existing.price = input.price;
        else if (dto.insuranceApplied !== undefined)
          this.applyPrice(existing, existing.labTestList!, insurance);
        return existing;
      });
      removed = current.filter((i) => !items.includes(i));
    } else if (dto.insuranceApplied !== undefined) {
      // Re-price every test from the catalogue when insurance is toggled
      for (const item of items)
        this.applyPrice(item, item.labTestList!, insurance);
    }

    if (tests !== undefined || dto.insuranceApplied !== undefined)
      changes.price = this.total(items);

    return this.save(labTest, changes, user, { save: items, remove: removed });
  }

  // ================= SAMPLE =================
  async collect(id: number, dto: CollectSampleDto, user?: User) {
    const labTest = await this.findOne(id);
    // A rejected sample can be re-collected
    this.assertStatusIn(
      labTest,
      [S.ORDERED, S.SAMPLE_REJECTED],
      'collect a sample',
    );
    if (dto.collectedById) await this.assertStaffExists(dto.collectedById);

    const fasting = (labTest.items ?? []).filter(
      (i) => i.labTestList?.requiresFasting,
    );
    if (fasting.length && !(dto.fastingConfirmed ?? labTest.fastingConfirmed)) {
      const hours = Math.max(
        0,
        ...fasting.map((i) => i.labTestList?.fastingHours ?? 0),
      );
      throw new BadRequestException(
        `${fasting.map((i) => i.testName).join(', ')} ${fasting.length > 1 ? 'require' : 'requires'} fasting${hours ? ` (${hours} hours)` : ''}; confirm fasting before collecting`,
      );
    }

    return this.save(
      labTest,
      {
        labTestStatus: S.SAMPLE_COLLECTED,
        sampleId: dto.sampleId ?? labTest.sampleId,
        collectedById: dto.collectedById ?? labTest.collectedById,
        collectedAt: dto.collectedAt ? new Date(dto.collectedAt) : new Date(),
        fastingConfirmed: dto.fastingConfirmed ?? labTest.fastingConfirmed,
        rejectionReason: null as unknown as undefined,
        receivedAt: null as unknown as undefined,
        notes: this.appendNote(labTest.notes, dto.notes),
      },
      user,
    );
  }

  async receive(id: number, dto: ReceiveSampleDto, user?: User) {
    const labTest = await this.findOne(id);
    this.assertStatusIn(labTest, [S.SAMPLE_COLLECTED], 'receive the sample');

    const receivedAt = dto.receivedAt ? new Date(dto.receivedAt) : new Date();
    if (labTest.collectedAt && receivedAt < labTest.collectedAt)
      throw new BadRequestException(
        'receivedAt cannot be before the sample was collected',
      );

    return this.save(
      labTest,
      { labTestStatus: S.SAMPLE_RECEIVED, receivedAt },
      user,
    );
  }

  async rejectSample(id: number, dto: RejectSampleDto, user?: User) {
    const labTest = await this.findOne(id);
    this.assertStatusIn(
      labTest,
      [S.SAMPLE_COLLECTED, S.SAMPLE_RECEIVED],
      'reject the sample',
    );

    return this.save(
      labTest,
      {
        labTestStatus: S.SAMPLE_REJECTED,
        rejectionReason: dto.rejectionReason,
      },
      user,
    );
  }

  // ================= RESULTS =================
  /**
   * Saves (or amends) results. Each entry is matched to a test on the order
   * by labTestListId, or by parameter name when that is unambiguous.
   * Entries are merged by parameter name, so results can be entered in
   * several passes. Values are flagged against the reference range for the
   * patient's gender and age.
   */
  async recordResults(id: number, dto: RecordResultsDto, user?: User) {
    const labTest = await this.findOne(id);
    this.assertStatusIn(
      labTest,
      [S.SAMPLE_COLLECTED, S.SAMPLE_RECEIVED, S.IN_PROGRESS, S.COMPLETED],
      'record results',
    );
    if (dto.performedById) await this.assertStaffExists(dto.performedById);

    const items = labTest.items ?? [];
    const parametersOf = (item: LabTestItem) =>
      new Map(
        (item.labTestList?.parameters ?? []).map((p) => [
          p.name.trim().toLowerCase(),
          p,
        ]),
      );
    const params = new Map(items.map((item) => [item, parametersOf(item)]));
    const results = new Map(
      items.map((item) => [
        item,
        new Map<string, LabTestResult>(
          (item.results ?? []).map((r) => [r.parameterName.toLowerCase(), r]),
        ),
      ]),
    );
    const { gender, ageYears } = this.patientProfile(labTest.patient);
    const touched = new Set<LabTestItem>();
    const seen = new Set<string>();

    for (const entry of dto.results) {
      const key = entry.parameterName.trim().toLowerCase();
      const item = this.itemForEntry(
        items,
        params,
        entry.labTestListId,
        key,
        entry.parameterName,
      );
      const byName = params.get(item)!;

      if (seen.has(`${item.id}:${key}`))
        throw new BadRequestException(
          `Duplicate result for "${entry.parameterName}" on ${item.testName}`,
        );
      seen.add(`${item.id}:${key}`);

      const parameter = byName.get(key);
      if (byName.size && !parameter) {
        throw new BadRequestException(
          `"${entry.parameterName}" is not a parameter of ${item.testName} (expected: ${[
            ...byName.values(),
          ]
            .map((p) => p.name)
            .join(', ')})`,
        );
      }

      const value = entry.value.trim();
      this.assertValueMatchesType(parameter, value);

      const range = parameter
        ? this.labTestListService.pickReferenceRange(
            parameter,
            gender,
            ageYears,
          )
        : null;

      results.get(item)!.set(key, {
        parameterName: parameter?.name ?? entry.parameterName.trim(),
        value,
        unit: parameter?.unit,
        referenceRange: range
          ? { min: range.min, max: range.max, text: range.text }
          : null,
        flag: entry.flag ?? this.autoFlag(parameter, value, range),
        comment: entry.comment,
      });
      touched.add(item);
    }

    if (dto.complete) {
      const missing = items
        .map((item) => {
          const have = results.get(item)!;
          const names = [...params.get(item)!.values()]
            .filter((p) => !have.has(p.name.trim().toLowerCase()))
            .map((p) => p.name);
          // Tests without defined parameters need at least one result
          if (!params.get(item)!.size && !have.size) names.push('a result');
          return names.length ? `${item.testName}: ${names.join(', ')}` : '';
        })
        .filter(Boolean);
      if (missing.length)
        throw new BadRequestException(
          `Cannot complete; missing results for ${missing.join('; ')}`,
        );
    }

    for (const item of touched) {
      const byName = params.get(item)!;
      // Keep catalogue order
      item.results = [...results.get(item)!.values()].sort(
        (a, b) =>
          (byName.get(a.parameterName.toLowerCase())?.sortOrder ?? 0) -
          (byName.get(b.parameterName.toLowerCase())?.sortOrder ?? 0),
      );
      item.hasCriticalResult = item.results.some(
        (r) => r.flag === Flag.CRITICAL_LOW || r.flag === Flag.CRITICAL_HIGH,
      );
    }

    const now = new Date();
    return this.save(
      labTest,
      {
        hasCriticalResult: items.some((i) => i.hasCriticalResult),
        resultComment: dto.resultComment ?? labTest.resultComment,
        performedById: dto.performedById ?? labTest.performedById,
        // In-house labs may skip the separate receive step
        receivedAt: labTest.receivedAt ?? now,
        labTestStatus: dto.complete ? S.COMPLETED : S.IN_PROGRESS,
        completedAt: dto.complete ? now : (null as unknown as undefined),
      },
      user,
      { save: [...touched] },
    );
  }

  /** Which test on the order a result entry belongs to. */
  private itemForEntry(
    items: LabTestItem[],
    params: Map<LabTestItem, Map<string, LabTestParameter>>,
    labTestListId: number | undefined,
    key: string,
    parameterName: string,
  ): LabTestItem {
    if (labTestListId !== undefined) {
      const item = items.find((i) => i.labTestListId === labTestListId);
      if (!item)
        throw new BadRequestException(
          `Catalogue test ${labTestListId} is not on this order`,
        );
      return item;
    }

    const matches = items.filter((i) => params.get(i)!.has(key));
    if (matches.length === 1) return matches[0];
    if (matches.length > 1)
      throw new BadRequestException(
        `"${parameterName}" is on more than one test (${matches
          .map((i) => `${i.testName} = ${i.labTestListId}`)
          .join(', ')}); send labTestListId`,
      );

    // No parameter match: fall back to the only test, or the only
    // free-form test (one without defined parameters)
    if (items.length === 1) return items[0];
    const freeForm = items.filter((i) => !params.get(i)!.size);
    if (freeForm.length === 1) return freeForm[0];
    throw new BadRequestException(
      `"${parameterName}" is not a parameter of any test on this order; send labTestListId`,
    );
  }

  async verify(id: number, dto: VerifyLabTestDto, user?: User) {
    const labTest = await this.findOne(id);
    this.assertStatusIn(labTest, [S.COMPLETED], 'verify the results');

    if (dto.verifiedById) {
      await this.assertStaffExists(dto.verifiedById);
      if (dto.verifiedById === labTest.performedById)
        throw new BadRequestException(
          'Results must be verified by someone other than the person who performed the test',
        );
    }

    return this.save(
      labTest,
      {
        labTestStatus: S.VERIFIED,
        verifiedById: dto.verifiedById,
        verifiedAt: new Date(),
        resultComment: dto.resultComment ?? labTest.resultComment,
      },
      user,
    );
  }

  // ================= CANCEL / DELETE =================
  async cancel(id: number, dto: CancelLabTestDto, user?: User) {
    const labTest = await this.findOne(id);
    this.assertNotLocked(labTest);
    if (labTest.labTestStatus === S.COMPLETED)
      throw new BadRequestException(
        'A completed test cannot be cancelled; verify or amend it instead',
      );

    const by = this.actor(user);
    return this.save(
      labTest,
      {
        labTestStatus: S.CANCELLED,
        cancelledAt: new Date(),
        cancelledBy: by,
        cancellationReason: dto.cancellationReason,
      },
      user,
    );
  }

  async remove(id: number) {
    const labTest = await this.findOne(id);
    if (
      labTest.labTestStatus !== S.ORDERED &&
      labTest.labTestStatus !== S.CANCELLED
    )
      throw new BadRequestException(
        `Only ${S.ORDERED} or ${S.CANCELLED} tests can be deleted (this one is ${labTest.labTestStatus}); cancel it instead`,
      );
    await this.labTestRepo.remove(labTest);
    return { message: `Lab test ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  private actor(user?: User) {
    return user?.username ?? user?.id?.toString() ?? 'system';
  }

  private async save(
    labTest: LabTest,
    changes: Partial<LabTest>,
    user?: User,
    items?: { save?: LabTestItem[]; remove?: LabTestItem[] },
  ) {
    Object.assign(labTest, changes, { updatedBy: this.actor(user) });
    // Loaded relations would override the *_Id columns on save; items are
    // saved separately below
    for (const relation of HEADER_RELATIONS) delete labTest[relation];

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(LabTest).save(labTest);
      await this.saveItems(manager, labTest.id!, items);
    });
    return this.findOne(labTest.id!);
  }

  private async saveItems(
    manager: EntityManager,
    labTestId: number,
    items?: { save?: LabTestItem[]; remove?: LabTestItem[] },
  ) {
    const repo = manager.getRepository(LabTestItem);
    if (items?.remove?.length) await repo.remove(items.remove);
    if (items?.save?.length) {
      await repo.save(
        items.save.map((item) => {
          const copy = repo.create({ ...item, labTestId });
          delete copy.labTest;
          delete copy.labTestList;
          return copy;
        }),
      );
    }
  }

  /** Loads orders by id, keeping the given order. */
  private async loadInOrder(ids: number[]) {
    if (!ids.length) return [];
    const rows = await this.labTestRepo.find({
      where: { id: In(ids) },
      relations: [
        'items',
        'patient',
        'patient.person',
        'orderedBy',
        'orderedBy.person',
        'branch',
      ],
      order: { items: { sortOrder: 'ASC' } },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    return ids.map((id) => byId.get(id)!).filter(Boolean);
  }

  /** Snapshot of a catalogue test as an order item. */
  private buildItem(
    test: LabTestList,
    input: LabTestItemInputDto,
    opts: { insurance: boolean; sortOrder: number },
  ): LabTestItem {
    const item: LabTestItem = {
      labTestListId: test.id,
      labTestList: test,
      testName: test.name,
      testCode: test.code,
      specimenType: test.specimenType,
      results: [],
      hasCriticalResult: false,
      sortOrder: opts.sortOrder,
    };
    this.applyPrice(item, test, opts.insurance);
    if (input.price !== undefined) item.price = input.price;
    return item;
  }

  /** Insurance applies only when the catalogue test is covered and priced. */
  private applyPrice(item: LabTestItem, test: LabTestList, insurance: boolean) {
    item.insuranceApplied =
      insurance &&
      !!test.insuranceCovered &&
      test.insurancePrice !== null &&
      test.insurancePrice !== undefined;
    item.price = this.toAmount(
      item.insuranceApplied ? test.insurancePrice : test.price,
    );
  }

  private total(items: LabTestItem[]) {
    return items.reduce((sum, i) => sum + this.toAmount(i.price), 0);
  }

  private assertNotLocked(labTest: LabTest) {
    if (LOCKED.includes(labTest.labTestStatus ?? S.ORDERED))
      throw new BadRequestException(
        `Lab test is ${labTest.labTestStatus} and can no longer be changed`,
      );
  }

  private assertStatusIn(labTest: LabTest, allowed: S[], action: string) {
    const current = labTest.labTestStatus ?? S.ORDERED;
    if (!allowed.includes(current))
      throw new BadRequestException(
        `Cannot ${action} while the test is ${current} (allowed when: ${allowed.join(', ')})`,
      );
  }

  /** Decimal columns come back as strings; missing/invalid → 0. */
  private toAmount(value?: number | string | null) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  private appendNote(existing?: string, note?: string) {
    if (!note) return existing;
    return existing ? `${existing}\n${note}` : note;
  }

  /** Gender and age in whole years from the patient's person record. */
  private patientProfile(patient?: Patient) {
    const person = patient?.person;
    let ageYears: number | undefined;
    if (person?.dateOfBirth) {
      const dob = new Date(person.dateOfBirth);
      const now = new Date();
      ageYears = now.getFullYear() - dob.getFullYear();
      const birthdayPassed =
        now.getMonth() > dob.getMonth() ||
        (now.getMonth() === dob.getMonth() && now.getDate() >= dob.getDate());
      if (!birthdayPassed) ageYears -= 1;
    }
    return { gender: person?.gender ?? undefined, ageYears };
  }

  private assertValueMatchesType(
    parameter: LabTestParameter | undefined,
    value: string,
  ) {
    if (!parameter) return;
    if (
      parameter.resultType === LabResultTypeEnum.NUMERIC &&
      !Number.isFinite(Number(value))
    )
      throw new BadRequestException(
        `"${parameter.name}" expects a number, got "${value}"`,
      );
    if (
      parameter.resultType === LabResultTypeEnum.OPTIONS &&
      parameter.options?.length &&
      !parameter.options.some((o) => o.toLowerCase() === value.toLowerCase())
    )
      throw new BadRequestException(
        `"${parameter.name}" must be one of: ${parameter.options.join(', ')}`,
      );
  }

  /**
   * Numeric: below min → Low, above max → High.
   * Positive/Negative & Options: differs from the range text → Abnormal.
   * Critical flags have no thresholds in the catalogue, so they are only
   * set when sent explicitly.
   */
  private autoFlag(
    parameter: LabTestParameter | undefined,
    value: string,
    range: ReturnType<LabTestListService['pickReferenceRange']>,
  ): Flag | undefined {
    if (!parameter || !range) return undefined;

    if (parameter.resultType === LabResultTypeEnum.NUMERIC) {
      const n = Number(value);
      if (range.min !== undefined && n < range.min) return Flag.LOW;
      if (range.max !== undefined && n > range.max) return Flag.HIGH;
      if (range.min !== undefined || range.max !== undefined)
        return Flag.NORMAL;
      return undefined;
    }

    if (
      (parameter.resultType === LabResultTypeEnum.POSITIVE_NEGATIVE ||
        parameter.resultType === LabResultTypeEnum.OPTIONS) &&
      range.text
    ) {
      return value.toLowerCase() === range.text.trim().toLowerCase()
        ? Flag.NORMAL
        : Flag.ABNORMAL;
    }

    return undefined;
  }

  /** Loads catalogue tests by id; all must exist and be Active. */
  private async getOrderableTests(tests: LabTestItemInputDto[]) {
    const ids = tests.map((t) => t.labTestListId);
    const found = ids.length
      ? await this.catalogueRepo.find({ where: { id: In(ids) } })
      : [];
    const byId = new Map(found.map((t) => [t.id!, t]));

    const missing = ids.filter((id) => !byId.has(id));
    if (missing.length)
      throw new NotFoundException(
        `Lab test(s) not found in the catalogue: ${missing.join(', ')}`,
      );
    const inactive = found.filter(
      (t) => t.status !== String(StatusType.Active),
    );
    if (inactive.length)
      throw new BadRequestException(
        `Cannot be ordered (not active): ${inactive.map((t) => t.name).join(', ')}`,
      );
    return byId;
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

  private async assertAppointmentForPatient(
    appointmentId: number,
    patientId: number,
  ) {
    const appointment = await this.appointmentRepo.findOne({
      where: { id: appointmentId },
      select: ['id', 'patientId'],
    });
    if (!appointment)
      throw new NotFoundException(
        `Appointment with ID ${appointmentId} not found`,
      );
    if (appointment.patientId !== patientId)
      throw new BadRequestException(
        `Appointment ${appointmentId} belongs to a different patient`,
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

  /** "2026-11-30" → start of 2026-12-01, so the whole end day is included. */
  private inclusiveEnd(value: string) {
    const date = new Date(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value))
      date.setUTCDate(date.getUTCDate() + 1);
    return date;
  }
}
