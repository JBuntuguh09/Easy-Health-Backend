import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, QueryFailedError, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { User } from './entities/user.entity';
import { Otp } from 'src/otp/entities/otp.entity';
import { Role } from 'src/role/entities/role.entity';
import { PersonService } from 'src/person/person.service';
import { PatientService } from 'src/patient/patient.service';
import { StaffService } from 'src/staff/staff.service';
import { EmailService } from 'src/email/email.service';
import { OtpService } from 'src/otp/otp.service';
import { ConfigService } from '@nestjs/config';

import {
  GetUsersDto,
  LoginDto,
  RegisterDto,
  UpdateUserRegisterDto,
  GetUserQueryDto,
  ResendResetPasswordDTO,
  ResetPasswordDTO,
} from './dto/create-auth.dto';

import { OTPType, StatusType } from 'src/common/enum/enums.enum';
import { SendEmailDTO } from 'src/email/dto/create-email.dto';
import { RequestOtp } from './dto/create-auth.dto';
import { Person } from 'src/person/entities/person.entity';
import { fullName, toPersonEntity } from 'src/person/person.mapper';
import { generateSixCharPassword } from 'src/common/utils/Interface';
import { ChannelEnum } from 'src/message/dto/create-message.dto';
import { newUser, ResendMess } from 'src/common/template/messages';
import { MessageService } from 'src/message/message.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Otp)
    private readonly otpRepository: Repository<Otp>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,

    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,

    private readonly personService: PersonService,
    private readonly patientService: PatientService,
    private readonly staffService: StaffService,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
    private readonly otpService: OtpService,
    private readonly configService: ConfigService,
    private readonly messageService: MessageService,
  ) {}

  /** --------------------- VALIDATE USER --------------------- */
  async validateUser(username: string, pass: string) {
    const user = await this.findByUsername(username);
    if (user && user.password && (await bcrypt.compare(pass, user.password))) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  /** --------------------- LOGIN --------------------- */
  async login(loginDto: LoginDto) {
    const user = await this.findByUsername(loginDto.username || '');

    if (!user) throw new UnauthorizedException('Invalid credentials');
    if (!user.password) throw new UnauthorizedException('Invalid credentials');

    if (user.status !== String(StatusType.Active)) {
      throw new UnauthorizedException(
        'This user has been deactivated. Please contact you administrator for further details',
      );
    }

    const isValid = await bcrypt.compare(
      loginDto.password || '',
      user.password,
    );
    if (!isValid) throw new UnauthorizedException('Invalid credentials');

    return {
      access_token: this.generateAccessToken(user),
      user,
    };
  }

  /** --------------------- CREATE USER --------------------- */
  async create(
    dto: RegisterDto,
    actor?: User,
  ): Promise<{
    success: boolean;
    message: string;
    user: User;
    access_token: string;
  }> {
    const {
      username,
      email,
      password,
      roleId,
      personId,
      patient,
      staff,
      ...personFields
    } = dto;
    const by = actor?.username ?? 'System';

    try {
      // ---------- Validation ----------
      const existing = await this.userRepository.findOne({
        where: [{ email }, { username }],
      });
      if (existing) {
        throw new BadRequestException(
          existing.username === username
            ? 'Username already exists'
            : 'Email already exists',
        );
      }

      if (personId) {
        const personHasUser = await this.userRepository.exists({
          where: { person: { id: personId } },
        });
        if (personHasUser) {
          throw new BadRequestException(
            'This person already has a user account',
          );
        }
      }

      // Only check when a phone number was actually sent; an undefined
      // filter would match every user that has a person.
      if (personFields.phoneNumber) {
        const phoneTaken = await this.userRepository.exists({
          where: {
            person: {
              phoneNumber: personFields.phoneNumber,
              ...(personId ? { id: Not(personId) } : {}),
            },
          },
        });
        if (phoneTaken) {
          throw new BadRequestException(
            'Phone number is being used by another user',
          );
        }
      }

      if (roleId) {
        const roleExists = await this.roleRepo.exists({
          where: { id: roleId },
        });
        if (!roleExists) {
          throw new NotFoundException(`Role with ID ${roleId} not found`);
        }
      }

      // ---------- Persist person + user atomically ----------
      const plainPassword = password ?? generateSixCharPassword();
      const hashedPassword = await bcrypt.hash(plainPassword, 10);

      const { userId, person } = await this.dataSource.transaction(
        async (manager) => {
          const personRepo = manager.getRepository(Person);
          const userRepo = manager.getRepository(User);

          let person: Person;
          if (personId) {
            const existingPerson = await personRepo.findOneBy({ id: personId });
            if (!existingPerson) {
              throw new NotFoundException(
                `Person with ID ${personId} not found`,
              );
            }
            // Only overwrite fields that were actually sent
            const changes = Object.fromEntries(
              Object.entries(
                toPersonEntity(personFields, { updatedBy: by }),
              ).filter(([, value]) => value !== undefined),
            );
            person = await personRepo.save({
              ...existingPerson,
              ...changes,
              email,
            });
          } else {
            person = await personRepo.save(
              personRepo.create({
                ...toPersonEntity(personFields, { createdBy: by }),
                email,
              }),
            );
          }

          // Optional profiles, in the same transaction as the user
          if (patient) {
            await this.patientService.createForPerson(
              patient,
              person,
              by,
              manager,
            );
          }
          if (staff) {
            await this.staffService.createForPerson(staff, person, by, manager);
          }

          const user = await userRepo.save(
            userRepo.create({
              username,
              email,
              password: hashedPassword,
              status: personFields.status ?? StatusType.Active,
              role: roleId ? ({ id: roleId } as Role) : undefined,
              person: { id: person.id },
              createdBy: by,
            }),
          );

          return { userId: user.id, person };
        },
      );

      // Reload without the password hash
      const savedUser = await this.findOne(userId);

      // ---------- Welcome email (account exists even if this fails) ----------
      let emailNote = '';
      try {
        const name = fullName(person);
        const html = newUser(name, username, email, plainPassword);
        const emailDto: SendEmailDTO = {
          recipient: [email],
          subject: 'Welcome. Your Account Details!',
          title: 'New Login Details',
          html,
          text: `Welcome, ${person.firstName ?? username}!`,
          message: html,
          fromUserId: actor?.id ?? savedUser.id,
          recipientName: name || username,
          recipientAddress: email,
          channel: ChannelEnum.EMAIL,
          messageType: 'User Account Registration',
        };
        await this.emailService.sendEmail(emailDto, actor ?? savedUser);
      } catch (mailError) {
        this.logger.error(
          `Welcome email to ${email} failed`,
          mailError instanceof Error ? mailError.stack : String(mailError),
        );
        emailNote = ', but the welcome email could not be sent';
      }

      return {
        success: true,
        message: `User created successfully${emailNote}`,
        user: savedUser,
        access_token: this.generateAccessToken(savedUser),
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;

      // Postgres unique constraint (race with the checks above)
      if (error instanceof QueryFailedError) {
        const driverError = (
          error as QueryFailedError & {
            driverError?: { code?: string; detail?: string };
          }
        ).driverError;
        if (driverError?.code === '23505') {
          const detail = (driverError.detail ?? '').toLowerCase();
          if (detail.includes('email'))
            throw new BadRequestException('Email already exists');
          if (detail.includes('username'))
            throw new BadRequestException('Username already exists');
          if (detail.includes('phone'))
            throw new BadRequestException('Phone number already exists');
          throw new BadRequestException('User already exists');
        }
      }

      this.logger.error(
        'Failed to create user',
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException('Failed to create new user');
    }
  }

  /** --------------------- GET ALL USERS --------------------- */
  async getAll(query: GetUsersDto) {
    const { page, limit, assemblyId, departmentId, roleId, search } = query;

    const qb = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.person', 'person')
      .leftJoinAndSelect('user.role', 'role');

    if (assemblyId)
      qb.andWhere('person.assemblyId = :assemblyId', {
        assemblyId: Number(assemblyId),
      });
    if (departmentId)
      qb.andWhere('user.departmentId = :departmentId', {
        departmentId: Number(departmentId),
      });
    if (roleId) qb.andWhere('role.id = :roleId', { roleId: Number(roleId) });
    if (search) {
      qb.andWhere(
        `(
          user.username ILIKE :search
          OR user.email ILIKE :search
          OR person.firstName ILIKE :search
          OR person.lastName ILIKE :search
          OR CONCAT(person.firstName, ' ', person.lastName) ILIKE :search
        )`,
        { search: `%${search}%` },
      );
    }

    qb.orderBy('user.createdDatetime', 'DESC');

    if (!page || !limit) {
      const data = await qb.getMany();
      return { message: 'User list', total: data.length, data };
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    const skip = (pageNumber - 1) * limitNumber;

    const [data, total] = await qb
      .skip(skip)
      .take(limitNumber)
      .getManyAndCount();

    return {
      message: 'User list',
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPages: Math.ceil(total / limitNumber),
      data,
    };
  }

  /** --------------------- FIND ONE USER --------------------- */
  async findOne(id: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: [
        'person',
        'person.image',
        'person.patient',
        'person.staff',
        'role',
      ],
    });
    if (!user) throw new NotFoundException(`User with ID ${id} not found`);
    return user;
  }

  /** --------------------- FIND BY USERNAME --------------------- */
  async findByUsername(username: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: [{ email: username }, { username: username }],
      relations: [
        'person',
        'person.image',
        'person.patient',
        'person.staff',
        'role',
      ],
      select: [
        'id',
        'username',
        'email',
        'password',
        'role',
        'person',
        'role',
        'status',
        'createdBy',
        'hasLoggedInBefore',
        'firstLoginDateTime',
      ],
    });

    return user || null;
  }

  /** --------------------- UPDATE USER --------------------- */
  async updateUser(id: number, dto: UpdateUserRegisterDto) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: ['role', 'person'],
      select: [
        'id',
        'username',
        'email',
        'password',
        'role',
        'person',
        'role',
        'status',
        'createdBy',
        'password',
        'hasLoggedInBefore',
        'firstLoginDateTime',
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    /* =====================================================
       🔐 PASSWORD UPDATE (SAFE & OPTIONAL)
    ===================================================== */

    if (dto.newPassword) {
      if (!dto.currentPassword) {
        throw new BadRequestException(
          'Current password is required to change password',
        );
      }

      if (!user.password) {
        throw new BadRequestException('User has no password set');
      }

      const isValid = await bcrypt.compare(dto.currentPassword, user.password);

      if (!isValid) {
        throw new UnauthorizedException('Current password is incorrect');
      }

      user.password = await bcrypt.hash(dto.newPassword, 10);

      if (user.hasLoggedInBefore !== 'Yes') {
        user.hasLoggedInBefore = 'Yes';
        user.firstLoginDateTime = new Date();
      }
    }

    /* =====================================================
       UPDATE RELATIONS
    ===================================================== */

    if (dto.roleId) {
      const role = await this.roleRepo.findOneBy({ id: dto.roleId });
      if (!role) throw new NotFoundException('Role not found');
      user.role = role;
    }

    if (dto.personId) {
      const person = await this.personRepo.findOneBy({ id: dto.personId });
      if (!person) throw new NotFoundException('Person not found');

      Object.assign(person, {
        firstName: dto.firstName ?? person.firstName,
        middleName: dto.middleName ?? person.middleName,
        lastName: dto.lastName ?? person.lastName,
        phoneNumber: dto.phoneNumber ?? person.phoneNumber,
        email: dto.email ?? person.email,
        updatedBy: dto.updatedBy || 'System',
        updatedDatetime: new Date(),
      });

      await this.personRepo.save(person); // 🔥 THIS IS THE FIX

      user.person = person;
    }

    /* =====================================================
       UPDATE SCALAR FIELDS
    ===================================================== */

    Object.assign(user, {
      username: dto.username ?? user.username,
      email: dto.email ?? user.email,
      status: dto.status ?? user.status,
      updatedBy: dto.updatedBy,
      person: user.person,
    });

    return await this.userRepository.save(user);
  }

  /** --------------------- REMOVE USER --------------------- */
  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.remove(user);
  }

  /** --------------------- TOKEN GENERATORS --------------------- */
  private generateAccessToken(user: User): string {
    return this.jwtService.sign(
      { email: user.email, personId: user.person?.id || null, userId: user.id },
      { secret: process.env.API_SECRET, expiresIn: '60d' },
    );
  }

  private generateRefreshToken(user: User): string {
    return this.jwtService.sign(
      { userId: user.id },
      { secret: `refresh0909${process.env.API_SECRET}`, expiresIn: '60d' },
    );
  }

  /** --------------------- PASSWORD RESET & EMAIL --------------------- */
  async forgotPassword(requestOtp: RequestOtp) {
    const user = await this.userRepository.findOne({
      where: { email: requestOtp.email },
    });
    if (!user) throw new NotFoundException('User not found');

    return await this.emailVerification(user, OTPType.RESET_PASSWORD);
  }

  async sendOTP(number: string) {
    const person = await this.personRepo.findOneBy({ phoneNumber: number });
    if (!person) throw new NotFoundException('Person not found');

    const genOtp = await this.otpService.generateOtp(person, OTPType.OTP);
    const message = `Your OTP for IMMILAC Aflao Voter App is ${genOtp}. Do not share this code with anyone. It expires in 5 minutes.
`;
    return await this.messageService.sendSms(
      person.phoneNumber || '',
      person,
      message,
    );
  }

  async resetPassword(dto: ResetPasswordDTO): Promise<{ message: string }> {
    const userId = await this.otpService.validateResetPassword(dto.token || '');

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Prevent reusing old password
    if (user.password) {
      const same = await bcrypt.compare(dto.password || '', user.password);
      if (same) {
        throw new BadRequestException(
          'New password must be different from old password',
        );
      }
    }

    user.password = await bcrypt.hash(dto.password || 'newPass', 10);
    user.hasLoggedInBefore = 'No';
    user.firstLoginDateTime = new Date();

    await this.userRepository.save(user);

    // Invalidate OTP after use
    await this.otpRepository.delete({
      person: { id: user.person.id },
      type: OTPType.RESET_PASSWORD,
    });

    return { message: 'Password reset successfully' };
  }

  async emailVerification(user: User, type: OTPType) {
    const person = await this.personRepo.findOneBy({ user: user });
    if (!person) throw new NotFoundException('User not found');
    const token = await this.otpService.generateOtp(person, type);

    if (type === OTPType.OTP) {
      const emailDto: SendEmailDTO = {
        recipient: [user.email],
        subject: 'OTP for verification',
        html: `Welcome! Enter this OTP: <strong>${token}</strong> (expires in 5 mins)`,
        text: '',
        message: ``,
      };

      await this.emailService.sendEmail(emailDto, user);
      return { message: 'OTP sent' };
    }

    if (type === OTPType.RESET_PASSWORD) {
      const resetLink = `${this.configService.get<string>('RESET_PASSWORD_URL')}?token=${encodeURIComponent(token)}`;
      const emailDto: SendEmailDTO = {
        recipient: [user.email],
        subject: 'Password reset link',
        html: ResendMess(
          fullName(user?.person),
          user.username,
          user.email,
          user.password,
        ),
        text: '',
        message: `<a href="${resetLink}">Reset Password</a>`,
      };
      await this.emailService.sendEmail(emailDto, user);
      return { message: 'Reset link sent', otp: resetLink };
    }
  }

  async findByUserId(id: number) {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password, ...result } = user;
    return result;
  }

  async getUsers(filter: GetUserQueryDto) {
    const { assemblyId, roleId } = filter;

    const query = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.person', 'person')
      .leftJoinAndSelect('person.assembly', 'assembly')
      .leftJoinAndSelect('user.role', 'role')
      .where('user.status = :status', { status: 'Active' });

    if (assemblyId) {
      query.andWhere('assembly.id = :assemblyId', { assemblyId });
    }

    if (roleId) {
      query.andWhere('role.id = :roleId', { roleId });
    }

    return await query.getMany();
  }

  async resendResetPassword(dto: ResendResetPasswordDTO) {
    const user = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Optional: Clear old OTPs for security
    await this.otpRepository.delete({
      person: { id: user.person.id },
      type: OTPType.RESET_PASSWORD,
    });

    return await this.emailVerification(user, OTPType.RESET_PASSWORD);
  }

  async resendResetPassword2(dto: ResendResetPasswordDTO, userFrom: User) {
    const user = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const newPass = generateSixCharPassword();
    const encryptedPass = await bcrypt.hash(newPass, 10);

    const name = fullName(userFrom?.person) || userFrom.username || 'System';

    await this.userRepository.update(user.id, {
      password: encryptedPass,
      lastResetPasswordBy: name,
      lastResetPasswordDate: new Date(),
      lastResetPasswordById: userFrom.id,
      updatedBy: user.username,
    });

    const sendZDto: SendEmailDTO = {
      recipient: [user.email],
      subject: 'Password Reset - New Temporary Password',
      title: 'Temporary Password',
      html: ResendMess(
        fullName(user?.person),
        user.username,
        user.email,
        newPass,
      ),
      text: `Your new temporary password is: ${newPass}`,
      message: `Temporary password: ${newPass}`,
      fromUserId: user.id,
      recipientName: fullName(user?.person),
      recipientAddress: user.email,
      channel: ChannelEnum.EMAIL,
      messageType: 'Password Reset',
    };

    await this.emailService.sendEmail(sendZDto, user);

    return {
      message: 'Successfully reset password',
    };
  }

  logout() {
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }
}
