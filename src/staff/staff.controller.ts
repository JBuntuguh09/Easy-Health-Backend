import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { User } from 'src/auth/entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import {
  CreateStaffDto,
  FilterStaffDto,
  SetStaffMeetingModesDto,
} from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { StaffService } from './staff.service';

@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Post()
  create(@Body() dto: CreateStaffDto, @CurrentUser() user: User) {
    return this.staffService.create(dto, user);
  }

  @Get()
  findAll(@Query() filter: FilterStaffDto) {
    return this.staffService.findAll(filter);
  }

  @Get(':id/schedule')
  findSchedule(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.findSchedule(id);
  }

  // ---------- Meeting modes ----------
  @Get(':id/meeting-modes')
  findMeetingModes(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.findMeetingModes(id);
  }

  @Put(':id/meeting-modes')
  setMeetingModes(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetStaffMeetingModesDto,
    @CurrentUser() user: User,
  ) {
    return this.staffService.setMeetingModes(id, dto, user);
  }

  @Post(':id/meeting-modes/:meetingModeId')
  addMeetingMode(
    @Param('id', ParseIntPipe) id: number,
    @Param('meetingModeId', ParseIntPipe) meetingModeId: number,
    @CurrentUser() user: User,
  ) {
    return this.staffService.addMeetingMode(id, meetingModeId, user);
  }

  @Delete(':id/meeting-modes/:meetingModeId')
  removeMeetingMode(
    @Param('id', ParseIntPipe) id: number,
    @Param('meetingModeId', ParseIntPipe) meetingModeId: number,
    @CurrentUser() user: User,
  ) {
    return this.staffService.removeMeetingMode(id, meetingModeId, user);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStaffDto,
    @CurrentUser() user: User,
  ) {
    return this.staffService.update(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.remove(id);
  }
}
