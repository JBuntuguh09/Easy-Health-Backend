// otp.controller.ts

import {
  Body,
  Controller,
  Post,
  Delete,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OtpService } from './otp.service';
import { OTPType } from 'src/common/enum/enums.enum';
import { GenerateNewOtpDto, ValidateOtpDto } from './dto/create-otp.dto';

@Controller('otp')
export class OtpController {
  constructor(private readonly otpService: OtpService) {}

  /* Example: generate OTP */
  @Post('generate')
  async generateOtp(@Body() body: { user: any; type: OTPType }) {
    // Never return the code/token itself: it must only reach the user's inbox/phone
    await this.otpService.generateOtp(body.user, body.type);
    return { message: 'OTP generated successfully' };
  }

  /* Example: validate OTP */
  @Post('validate')
  async validateOtp(@Body() body: { personId: number; token: string }) {
    const valid = await this.otpService.validateOtp(body.personId, body.token);

    return { valid };
  }

  /* Delete user OTPs */
  @Delete(':userId')
  async deleteOtp(@Param('userId') userId: number) {
    return this.otpService.deleteByUserId(userId);
  }

  @Post('generateAndSend')
  @HttpCode(HttpStatus.OK)
  async generateOtpAndSend(@Body() dto: GenerateNewOtpDto) {
    await this.otpService.generateOtpAndSend(dto.type || OTPType.OTP, {
      email: dto.email,
      phone: dto.phone,
    });

    return {
      success: true,
      message: 'OTP sent successfully',
    };
  }

  @Post('validateNew')
  @HttpCode(HttpStatus.OK)
  async validateNewOtp(@Body() dto: ValidateOtpDto) {
    await this.otpService.validateNewOtp(dto);

    return {
      success: true,
      message: 'OTP verified successfully',
    };
  }
}
