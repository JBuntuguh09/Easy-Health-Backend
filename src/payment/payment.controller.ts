import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { PaymentService } from './payment.service';
import { CreatePaymentDto, PaymentFilterDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import { User } from 'src/auth/entities/user.entity';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  async create(@Body() data: CreatePaymentDto, @CurrentUser() user: User) {
    return await this.paymentService.create(data, user);
  }

  @Get()
  async findAll(@Query() filter: PaymentFilterDto) {
    return await this.paymentService.findAll(filter);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return await this.paymentService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdatePaymentDto,
  ) {
    return await this.paymentService.update(id, data);
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.paymentService.remove(id);

    return {
      status: true,
      message: 'Payment deleted successfully',
    };
  }
}
