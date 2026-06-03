import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Otp } from './entities/otp.entity';
import { MoreThan, Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { OTPType } from 'src/common/enum/enums.enum';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import { User } from 'src/auth/entities/user.entity';
import { Person } from 'src/person/entities/person.entity';
import axios from 'axios';
import { ValidateOtpDto } from './dto/create-otp.dto';

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(Otp)
    private readonly otpRepository: Repository<Otp>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

    private readonly baseUrl = process.env.ARKESAL_BASE_URL || "https://sms.arkesel.com/sms/api?action=send-sms";
    private readonly apiKey = process.env.ARKESAL_API_KEY;

  /* ================= GENERATE OTP ================= */
  async generateOtp(person: Person, type: OTPType) {
  
    if (type === OTPType.OTP) {
      const otp = crypto.randomInt(100000, 999999).toString();
      const hashedOtp = await bcrypt.hash(otp, 10);

      const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

      const existing = await this.otpRepository.findOne({
        where: { person: { id: person.id }, type },
      });
      if (existing && (existing?.expiresAt || new Date()) > new Date()) {
        throw new BadRequestException(
          'An OTP has already been sent. Please wait before requesting a new one.',
        );
      }
      if(existing?.repeats && existing.repeats >= 2) {
        throw new BadRequestException(
          'You have exceeded the maximum number of OTP requests. Please contact admin or electoral commission for manual sign up.',
        );
      }

      if (existing) {
        existing.token = hashedOtp;
        existing.expiresAt = expiresAt;
        existing.repeats = (existing.repeats ?? 0) + 1;
        await this.otpRepository.save(existing);
      } else {
        await this.otpRepository.save(
          this.otpRepository.create({
            person,
            token: hashedOtp,
            type,
            expiresAt,
          }),
        );
      }

      return {
        message: 'OTP generated successfully'
      };
    }

    if (type === OTPType.RESET_PASSWORD) {
      return this.jwtService.sign(
        { id: person.id, email: person.email },
        {
          secret: this.configService.get<string>('JWT_RESET_SECRET'),
          expiresIn: '15m',
        },
      );
    }

    throw new BadRequestException('Invalid OTP type');
  }

  /* ================= VALIDATE OTP ================= */
  async validateOtp(
    personId: number,
    token: string,
    type: OTPType = OTPType.OTP,
  ): Promise<boolean> {
    const validToken = await this.otpRepository.findOne({
      where: {
        person: { id: personId },
        type,
        expiresAt: MoreThan(new Date()),
      },
    });

    if (!validToken) {
      throw new BadRequestException(
        'OTP has expired. Request a new one.',
      );
    }

    const matches = await bcrypt.compare(token, validToken.token || "");

    if (!matches) {
      throw new BadRequestException('Invalid OTP. Please try again.');
    }

    return true;
  }

  /* ================= RESET TOKEN ================= */
  async validateResetPassword(token: string): Promise<number> {
    try {
      const decoded = await this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_RESET_SECRET'),
      });

      return decoded.id;
    } catch (error: any) {
      if (error?.name === 'TokenExpiredError') {
        throw new BadRequestException(
          'Reset token expired. Request a new one.',
        );
      }

      throw new BadRequestException('Invalid reset token.');
    }
  }

  /* ================= DELETE OTP ================= */
  async deleteByUserId(userId: number): Promise<string> {
    await this.otpRepository.delete({
      person: { id: userId },
    });

    return `Successfully deleted OTP(s) for user ${userId}`;
  }


   async generateOtpAndSend(
  type: OTPType,
  options: {
    phone?: string;
    email?: string;
  },
): Promise<{
  success: boolean;
  expiresIn: number;
}> {
  if (!options.phone && !options.email) {
    throw new BadRequestException(
      'Either phone or email is required',
    );
  }

  // Rate limiting (1 minute)
  const recentOtp = await this.otpRepository.findOne({
    where: [
      {
        phone: options.phone,
        type,
      },
      {
        email: options.email,
        type,
      },
    ],
    order: {
      createdOn: 'DESC',
    },
  });

  if (
    recentOtp &&
    recentOtp.createdOn &&
    Date.now() - new Date(recentOtp.createdOn).getTime() <
      60 * 1000
  ) {
    throw new BadRequestException(
      'Please wait before requesting another OTP',
    );
  }

  const otp = Math.floor(
    100000 + Math.random() * 900000,
  ).toString();

  const hashedOtp = await bcrypt.hash(otp, 10);

  const expiresAt = new Date(
    Date.now() + 5 * 60 * 1000,
  );

  await this.otpRepository
    .createQueryBuilder()
    .delete()
    .from(Otp)
    .where(
      '(phone = :phone OR email = :email) AND type = :type',
      {
        phone: options.phone,
        email: options.email,
        type,
      },
    )
    .execute();

  await this.otpRepository.save({
    phone: options.phone,
    email: options.email,
    token: hashedOtp,
    type,
    expiresAt,
    repeats: 0,
  });

  const message =
    `Your verification code is ${otp}. ` +
    `It expires in 5 minutes.`;

  const tasks: Promise<any>[] = [];

  if (options.phone) {
    tasks.push(
      this.sendSms(options.phone, message),
    );
  }

  if (options.email) {
    tasks.push(
      this.sendEmail(
        options.email,
        'Verification Code',
        message,
      ),
    );
  }

  await Promise.all(tasks);

  return {
    success: true,
    expiresIn: 300,
  };
}

  private async sendSms(phone: string, message: string): Promise<{ success: boolean; data?: any }> {
   
    try {
      const formattedPhone = this.formatPhone(phone);

      const data = {
        sender: "IMM-AFLAO",
        message,
        recipients: [formattedPhone],
      };
      const baseUrl = `https://sms.arkesel.com/sms/api?action=send-sms&api_key=${this.apiKey}&to=${phone}&from=SenderID&sms=${message}`
      const response = await axios.get(baseUrl,)

      return {
        success: true,
        data: response.data,
        
      };
    } catch (error: any) {
      console.log(error)
      console.error("SMS ERROR:", error?.response?.data || error.message);

      throw new InternalServerErrorException(
        "Failed to send SMS",
      );
    }
  }

  private async sendEmail(
    email: string,
    subject: string,
    body: string,
  ): Promise<void> {
    // Nodemailer or your mail service
    console.log(`Email sent to ${email}: ${body}`);
  }

    /* ================= FORMAT PHONE ================= */
  private formatPhone(phone: string | number): string {
    let p = String(phone).trim();

    // convert 055xxxx → 23355xxxx
    if (p.startsWith("0")) {
      p = "233" + p.substring(1);
    }

    return p;
  }

  async validateNewOtp(
  dto: ValidateOtpDto,
): Promise<boolean> {
  if (!dto.email && !dto.phone) {
    throw new BadRequestException(
      'Email or phone is required',
    );
  }

  const otpRecord = await this.otpRepository.findOne({
    where: [
      {
        email: dto.email,
      },
      {
        phone: dto.phone,
      },
    ],
    order: {
      createdOn: 'DESC',
    },
  });

  if (!otpRecord) {
    throw new BadRequestException(
      'OTP not found',
    );
  }

  // Check expiration
  if (
    otpRecord.expiresAt &&
    otpRecord.expiresAt < new Date()
  ) {
    await this.otpRepository.delete(
      otpRecord.id!,
    );

    throw new BadRequestException(
      'OTP has expired',
    );
  }
const MAX_ATTEMPTS = 3;

if (
  (otpRecord.repeats || 0) >= MAX_ATTEMPTS
) {
  await this.otpRepository.delete(
    otpRecord.id || 0,
  );

  throw new BadRequestException(
    'OTP exceeded maximum attempts'
  );
}
  const isValid = await bcrypt.compare(
    dto.otp || '',
    otpRecord.token || '',
  );

  if (!isValid) {
    // increment failed attempts
    await this.otpRepository.update(
      otpRecord.id!,
      {
        repeats:
          (otpRecord.repeats || 0) + 1,
      },
    );

    throw new BadRequestException(
      'Invalid OTP',
    );
  }

// OTP consumed
  await this.otpRepository.delete(
    otpRecord.id!,
  );

  return true;
}
}


