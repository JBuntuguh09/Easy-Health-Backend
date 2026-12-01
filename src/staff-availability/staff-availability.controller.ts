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
  AvailableSlotsQueryDto,
  CreateStaffAvailabilityDto,
  FilterStaffAvailabilityDto,
} from './dto/create-staff-availability.dto';
import { UpdateStaffAvailabilityDto } from './dto/update-staff-availability.dto';
import { StaffAvailabilityService } from './staff-availability.service';

@ApiTags('Staff Availability')
@Controller('staff-availability')
export class StaffAvailabilityController {
  constructor(
    private readonly staffAvailabilityService: StaffAvailabilityService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Add bookable consultation hours' })
  create(@Body() dto: CreateStaffAvailabilityDto, @CurrentUser() user: User) {
    return this.staffAvailabilityService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List / filter consultation hours' })
  findAll(@Query() filter: FilterStaffAvailabilityDto) {
    return this.staffAvailabilityService.findAll(filter);
  }

  // Must stay above ':id'
  @Get('slots')
  @ApiOperation({
    summary: 'Free appointment slots on a date (minus time off and bookings)',
  })
  slots(@Query() query: AvailableSlotsQueryDto) {
    return this.staffAvailabilityService.slots(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.staffAvailabilityService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStaffAvailabilityDto,
    @CurrentUser() user: User,
  ) {
    return this.staffAvailabilityService.update(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.staffAvailabilityService.remove(id);
  }
}
