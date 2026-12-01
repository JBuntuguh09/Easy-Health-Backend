import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, EntityManager, Repository } from 'typeorm';
import { User } from 'src/auth/entities/user.entity';
import { Branch } from 'src/branch/entities/branch.entity';
import { CodeCountersService } from 'src/code-counters/code-counters.service';
import { StatusType } from 'src/common/enum/enums.enum';
import { Person } from 'src/person/entities/person.entity';
import { toPersonEntity } from 'src/person/person.mapper';
import {
  CreatePatientDto,
  FilterPatientDto,
  PatientProfileDto,
} from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { Patient } from './entities/patient.entity';

@Injectable()
export class PatientService {
  constructor(
    @InjectRepository(Patient)
    private readonly patientRepo: Repository<Patient>,
    @InjectRepository(Branch) private readonly branchRepo: Repository<Branch>,
    private readonly codeCounter: CodeCountersService,
  ) {}

  // ================= CREATE =================
  async create(dto: CreatePatientDto, user?: User) {
    const createdBy =
      dto.createdBy ?? user?.username ?? user?.id?.toString() ?? 'system';
    const { person, ...profile } = dto;

    // Person is saved through the cascade on the relation
    const { id } = await this.createForPerson(
      profile,
      toPersonEntity(person, { createdBy }),
      createdBy,
    );
    return this.findOne(id as number);
  }

  /**
   * Creates the patient record for a person. `person` may be an existing
   * (saved) person or a new one (saved via cascade). Pass `manager` to run
   * inside a caller's transaction.
   */
  async createForPerson(
    dto: PatientProfileDto,
    person: Person,
    createdBy: string,
    manager?: EntityManager,
  ): Promise<Patient> {
    const repo = manager?.getRepository(Patient) ?? this.patientRepo;

    if (person.id) {
      const alreadyPatient = await repo.exists({
        where: { person: { id: person.id } },
      });
      if (alreadyPatient) {
        throw new BadRequestException(
          `Person ${person.id} is already registered as a patient`,
        );
      }
    }

    // Patient no longer stores organization/branch; branchId only scopes
    // the folder-number counter.
    const fields: Partial<PatientProfileDto> = { ...dto };
    delete fields.organizationId;
    delete fields.branchId;

    return repo.save(
      repo.create({
        ...this.withDates(fields),
        code:
          dto.code ?? (await this.codeCounter.generate('PAT', 6, dto.branchId)),
        status: dto.status ?? StatusType.Active,
        createdBy,
        person,
      }),
    );
  }

  // ================= FIND ALL =================
  async findAll(filter: FilterPatientDto) {
    const {
      search,
      bloodGroup,
      gender,
      insuranceProvider,
      status,
      startDate,
      endDate,
      page,
      limit,
    } = filter;

    const query = this.patientRepo
      .createQueryBuilder('patient')
      .leftJoinAndSelect('patient.person', 'person');

    if (search) {
      query.andWhere(
        new Brackets((qb) => {
          qb.where('patient.code ILIKE :search')
            .orWhere('patient.insuranceNumber ILIKE :search')
            .orWhere('person.firstName ILIKE :search')
            .orWhere('person.middleName ILIKE :search')
            .orWhere('person.lastName ILIKE :search')
            .orWhere('person.email ILIKE :search')
            .orWhere('person.phoneNumber ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }

    if (bloodGroup)
      query.andWhere('patient.bloodGroup = :bloodGroup', { bloodGroup });
    if (gender) query.andWhere('person.gender ILIKE :gender', { gender });
    if (insuranceProvider)
      query.andWhere('patient.insuranceProvider ILIKE :insuranceProvider', {
        insuranceProvider,
      });
    if (status && status !== StatusType.All)
      query.andWhere('patient.status = :status', { status });
    if (startDate)
      query.andWhere('patient.registrationDate >= :startDate', { startDate });
    if (endDate)
      query.andWhere('patient.registrationDate <= :endDate', { endDate });

    query.orderBy('patient.id', 'DESC');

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
    const patient = await this.patientRepo.findOne({
      where: { id },
      relations: ['person'],
    });
    if (!patient)
      throw new NotFoundException(`Patient with ID ${id} not found`);
    return patient;
  }

  async findByCode(code: string) {
    const patient = await this.patientRepo.findOne({
      where: { code },
      relations: ['person'],
    });
    if (!patient)
      throw new NotFoundException(`Patient with code ${code} not found`);
    return patient;
  }

  // ================= UPDATE =================
  async update(id: number, dto: UpdatePatientDto, user?: User) {
    const patient = await this.findOne(id);
    const updatedBy = user?.username ?? user?.id?.toString() ?? 'system';
    const { person, ...rest } = dto;
    delete rest.createdBy;
    delete rest.code; // folder number is immutable

    // if (dto.branchId !== undefined || dto.organizationId !== undefined) {
    //   rest.organizationId = await this.resolveOrganization(
    //     dto.branchId ?? patient.branchId,
    //     dto.organizationId ?? patient.organizationId,
    //   );
    // }

    Object.assign(patient, this.withDates(rest), { updatedBy });
    // let the *_Id columns drive the FKs

    if (person) {
      patient.person = {
        ...patient.person,
        ...toPersonEntity(person, { updatedBy }),
      };
    }

    await this.patientRepo.save(patient);
    return this.findOne(id);
  }

  // ================= DELETE =================
  async remove(id: number) {
    const patient = await this.findOne(id);
    await this.patientRepo.remove(patient);
    return { message: `Patient ${id} deleted successfully` };
  }

  // ================= HELPERS =================
  /**
   * When a branch is given, the organization is taken from it, and a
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

  /** Copies DTO fields onto a Patient shape, parsing ISO date strings. */
  private withDates(dto: Omit<UpdatePatientDto, 'person'>): Partial<Patient> {
    const { registrationDate, insuranceExpiryDate, dateOfDeath, ...rest } = dto;
    const out: Partial<Patient> = { ...rest };
    if (registrationDate !== undefined)
      out.registrationDate = this.toDate(registrationDate);
    if (insuranceExpiryDate !== undefined)
      out.insuranceExpiryDate = this.toDate(insuranceExpiryDate);
    if (dateOfDeath !== undefined) out.dateOfDeath = this.toDate(dateOfDeath);
    return out;
  }

  private toDate(value?: string | null) {
    return value ? new Date(value) : undefined;
  }
}
