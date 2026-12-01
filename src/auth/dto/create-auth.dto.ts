export class CreateAuthDto {}
import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { CreatePersonDto } from 'src/person/dto/create-person.dto';
import { PatientProfileDto } from 'src/patient/dto/create-patient.dto';
import { StaffProfileDto } from 'src/staff/dto/create-staff.dto';

export class CreateUserDto {
  @ApiProperty({ example: 'john_doe', description: 'Unique username' })
  @IsString()
  @IsNotEmpty()
  username?: string;

  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  email?: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(6)
  password?: string;

  @ApiProperty({ example: 'Admin', required: false })
  @IsOptional()
  @IsString()
  createdBy?: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}

/**
 * Creates a user account. Person fields (firstName, lastName, phoneNumber …)
 * are inherited from CreatePersonDto and sent flat in the same body.
 * Pass `personId` to attach the account to an existing person instead.
 */
export class RegisterDto extends OmitType(CreatePersonDto, ['email'] as const) {
  @ApiProperty({ example: 'john_doe', description: 'Unique username' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username!: string;

  // Replaces the optional person email: a user account must have one
  @ApiProperty({ example: 'john@example.com', description: 'Unique email' })
  @IsEmail()
  @MaxLength(100)
  email!: string;

  @ApiPropertyOptional({
    example: 'password123',
    description: 'A 6-character temporary password is generated when omitted',
  })
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  roleId?: number;

  @ApiPropertyOptional({
    example: 1,
    description: 'Attach the account to this existing person',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  personId?: number;

  @ApiPropertyOptional({
    type: () => PatientProfileDto,
    description: 'Also register this person as a patient',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => PatientProfileDto)
  patient?: PatientProfileDto;

  @ApiPropertyOptional({
    type: () => StaffProfileDto,
    description: 'Also create a staff record for this person',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => StaffProfileDto)
  staff?: StaffProfileDto;
}

export class LoginDto {
  @ApiProperty({ example: 'john_doe' })
  @IsString()
  @IsNotEmpty()
  username?: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty()
  password?: string;
}

export class UpdateUserRegisterDto extends PartialType(RegisterDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currentPassword?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(6)
  newPassword?: string;
}

export class GetUsersDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumberString()
  page?: string;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @IsNumberString()
  limit?: string;

  @ApiPropertyOptional({ example: 9 })
  @IsOptional()
  @IsNumberString()
  assemblyId?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumberString()
  departmentId?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumberString()
  roleId?: string;

  @ApiPropertyOptional({ example: 'jonathanbuntuguh@yahoo.com' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: 'Yes' })
  @IsOptional()
  @IsString()
  isCollector?: string = 'Yes';
}

export class GetUserQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  assemblyId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  roleId?: number;
}

export class RequestOtp {
  @IsEmail()
  email?: string;
}

export class ResendResetPasswordDTO {
  @IsEmail()
  email?: string;
}

export class SendOTPDTO {
  @ApiPropertyOptional({ example: '0548255903' })
  @IsOptional()
  phone?: string;
}

export class ResetPasswordDTO {
  @IsNotEmpty()
  token?: string;

  @MinLength(6)
  password?: string;
}
