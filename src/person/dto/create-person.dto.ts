import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { IsDateString, IsNumber, Min } from 'class-validator';
import { StatusType } from 'src/common/enum/enums.enum';

export class CreatePersonDto {
  @ApiPropertyOptional({
    example: 'PSN-0005',
  })
  @IsOptional()
  @IsString()
  code?: string;

  @ApiPropertyOptional({
    example: 'MR',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({
    example: 'Kwame',
  })
  @IsOptional()
  @IsString()
  firstName?: string;

  @ApiPropertyOptional({
    example: 'Kofi',
  })
  @IsOptional()
  @IsString()
  middleName?: string;

  @ApiPropertyOptional({
    example: 'Mensah',
  })
  @IsOptional()
  @IsString()
  lastName?: string;

  @ApiPropertyOptional({
    example: 'kwame.mensah@gmail.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    example: '+233241234567',
  })
  @IsOptional()
  @IsString()
  phoneNumber?: string;

  @ApiPropertyOptional({
    example: '+233201234567',
  })
  @IsOptional()
  @IsString()
  phoneNumber2?: string;

  @ApiPropertyOptional({
    example: 'Accra Ghana',
  })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({
    example: 'Accra',
  })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({
    example: 'Greater Accra',
  })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({
    example: 'Ghana',
  })
  @IsOptional()
  @IsString()
  country?: string;

  @ApiPropertyOptional({
    example: 'GA-123-4567',
  })
  @IsOptional()
  @IsString()
  digitalAddress?: string;

  @ApiPropertyOptional({
    example: 'Near Accra Mall',
  })
  @IsOptional()
  @IsString()
  nearestLandmark?: string;

  @ApiPropertyOptional({
    example: 'Christian',
  })
  @IsOptional()
  @IsString()
  religion?: string;

  @ApiPropertyOptional({
    example: 'Male',
    enum: ['Male', 'Female'],
  })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({
    example: '2005-05-20',
  })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: Date;

  @ApiPropertyOptional({
    example: 'Ghanaian',
  })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({
    example: 'Married',
  })
  @IsOptional()
  @IsString()
  maritalStatus?: string;

  // @ApiPropertyOptional({
  //   example:"Teacher",
  // })
  // @IsOptional()
  // @IsString()
  // occupation?: string;

  @ApiPropertyOptional({
    example: 'GHA-123456789',
  })
  @IsOptional()
  @IsString()
  nationalId?: string;

  @ApiPropertyOptional({
    example: false,
  })
  @IsOptional()
  verifyIdentity?: boolean;

  @ApiPropertyOptional({
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  imageId?: number;

  @ApiPropertyOptional({
    example: StatusType.Active,
  })
  @IsOptional()
  @IsEnum(StatusType)
  status?: StatusType;

  @ApiPropertyOptional({
    example: 'admin',
  })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({
    example: 'admin',
  })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}
export class UpdatePersonDto extends PartialType(CreatePersonDto) {}

export class InsertBulkDTO {
  @ApiProperty({ example: 'JACK' })
  @IsString()
  FIRSTNAME?: string;

  @ApiProperty({ example: 'JACK' })
  @IsString()
  MIDDLENAME?: string;

  @ApiProperty({ example: 'JACK' })
  @IsString()
  LASTNAME?: string;

  @ApiProperty({ example: '0542555678' })
  @IsString()
  CONTACT?: string;

  @ApiProperty({ example: '027727277' })
  @IsString()
  CONTACT_2?: string;

  @ApiProperty({ example: 'FEMALE' })
  @IsString()
  GENDER?: string;
}

export class FindPersonDto {
  /**
   * Search by first name only
   * Example: ?firstName=Faith
   */
  @IsOptional()
  @IsString()
  firstName?: string;

  /**
   * Search by last name only
   * Example: ?lastName=Antwi
   */
  @IsOptional()
  @IsString()
  lastName?: string;

  /**
   * Global search:
   * firstName OR lastName OR full name
   * Example: ?search=faith antwi
   */
  @IsOptional()
  @IsString()
  search?: string;

  /**
   * Search phoneNumber OR phoneNumber2
   * Example: ?phone=0244
   */
  @IsOptional()
  @IsString()
  phone?: string;

  /**
   * Search by email
   * Example: ?email=test@gmail.com
   */
  @IsOptional()
  @IsString()
  email?: string;

  /**
   * Filter by organization
   * Example: ?organizationId=1
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  organizationId?: number;

  /**
   * Pagination page number
   * Example: ?page=1
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  /**
   * Records per page
   * Example: ?limit=20
   */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;
}
