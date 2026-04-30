import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsString } from "class-validator";
import { OTPType } from "src/common/enum/enums.enum";

export class CreateOtpDto {
    @IsString()
    @ApiPropertyOptional({example:'otp'})
    type?: OTPType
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
    description: 'ID of the person to generate OTP for',
  })
  personId?: number;
}