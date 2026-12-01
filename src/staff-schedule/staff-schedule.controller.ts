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
import {
  CreateStaffScheduleDto,
  CreateWeeklyScheduleDto,
  FilterStaffScheduleDto,
  RosterQueryDto,
} from './dto/create-staff-schedule.dto';
import { UpdateStaffScheduleDto } from './dto/update-staff-schedule.dto';
import { StaffScheduleService } from './staff-schedule.service';

@ApiTags('Staff Schedule')
@Controller('staff-schedule')
export class StaffScheduleController {
  constructor(private readonly staffScheduleService: StaffScheduleService) {}

  @Post()
  @ApiOperation({ summary: 'Add a recurring shift, one-off shift or time off' })
  create(@Body() dto: CreateStaffScheduleDto, @CurrentUser() user: User) {
    return this.staffScheduleService.create(dto, user);
  }

  @Post('weekly')
  @ApiOperation({ summary: 'Set a staff member’s weekly rota in one request' })
  createWeekly(
    @Body() dto: CreateWeeklyScheduleDto,
    @CurrentUser() user: User,
  ) {
    return this.staffScheduleService.createWeekly(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List / filter schedules' })
  findAll(@Query() filter: FilterStaffScheduleDto) {
    return this.staffScheduleService.findAll(filter);
  }

  // Must stay above ':id'
  @Get('roster')
  @ApiOperation({ summary: 'Who is on duty (and who is off) on a date' })
  roster(@Query() query: RosterQueryDto) {
    return this.staffScheduleService.roster(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.staffScheduleService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStaffScheduleDto,
    @CurrentUser() user: User,
  ) {
    return this.staffScheduleService.update(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.staffScheduleService.remove(id);
  }
}
