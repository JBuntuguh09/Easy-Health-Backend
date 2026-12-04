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
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from 'src/auth/entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import { AppointmentService } from './appointment.service';
import {
  CancelAppointmentDto,
  CreateAppointmentDto,
  FilterAppointmentDto,
  QuickAppointmentDto,
  RescheduleAppointmentDto,
  UpdateAppointmentStatusDto,
} from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

@ApiTags('Appointment')
@Controller('appointment')
export class AppointmentController {
  constructor(private readonly appointmentService: AppointmentService) {}

  @Post()
  @ApiOperation({ summary: 'Book an appointment' })
  create(@Body() dto: CreateAppointmentDto, @CurrentUser() user: User) {
    return this.appointmentService.create(dto, user);
  }

  @Post('quick')
  @ApiOperation({
    summary:
      'Quick booking: assign a random available doctor, or none when bookEmpty is true',
  })
  quickCreate(@Body() dto: QuickAppointmentDto, @CurrentUser() user: User) {
    return this.appointmentService.quickCreate(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List / search appointments' })
  findAll(@Query() filter: FilterAppointmentDto) {
    return this.appointmentService.findAll(filter);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edit appointment details or move its slot' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAppointmentDto,
    @CurrentUser() user: User,
  ) {
    return this.appointmentService.update(id, dto, user);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary:
      'Move through the workflow (confirm, check in, start, complete, no-show)',
  })
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAppointmentStatusDto,
    @CurrentUser() user: User,
  ) {
    return this.appointmentService.updateStatus(id, dto, user);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel an appointment' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelAppointmentDto,
    @CurrentUser() user: User,
  ) {
    return this.appointmentService.cancel(id, dto, user);
  }

  @Post(':id/reschedule')
  @ApiOperation({
    summary: 'Reschedule: closes this appointment and books a linked new one',
  })
  reschedule(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RescheduleAppointmentDto,
    @CurrentUser() user: User,
  ) {
    return this.appointmentService.reschedule(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.appointmentService.remove(id);
  }
}
