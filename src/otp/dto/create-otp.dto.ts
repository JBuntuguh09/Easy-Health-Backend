import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  Validate,
  ValidateIf,
} from 'class-validator';
import { OTPType } from 'src/common/enum/enums.enum';
import { EmailOrPhoneValidator } from 'src/common/utils/validators';
import { Person } from 'src/person/entities/person.entity';

export class CreateOtpDto {
  @IsString()
  @ApiPropertyOptional({ example: 'otp' })
  type?: OTPType;
}

export class GenerateOtpDto {
  @ApiPropertyOptional({
    example: OTPType.OTP,
    description: 'Type of OTP to generate (OTP or RESET_PASSWORD)',
    enum: OTPType,
  })
  @IsEnum(OTPType)
  type?: OTPType;

  @IsString()
  @ApiPropertyOptional({
    example: 1,
    description: 'person to generate OTP for',
  })
  personId?: Person;
}

//@Validate(EmailOrPhoneValidator)
export class GenerateNewOtpDto {
  @ApiPropertyOptional({
    example: OTPType.OTP,
    description: 'Type of OTP to generate (OTP or RESET_PASSWORD)',
  })
  @IsEnum(OTPType)
  type?: OTPType;

  @ValidateIf((o) => !o.phone)
  @ApiPropertyOptional({
    example: 'user@example.com',
    description: 'Email address of the user',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ValidateIf((o) => !o.email)
  @ApiPropertyOptional({
    example: '+1234567890',
    description: 'Phone number of the user',
  })
  @IsOptional()
  @IsString()
  phone?: string;
}

export class ValidateOtpDto {
  @IsString()
  @Length(6, 6)
  otp?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  phone?: string;
}
