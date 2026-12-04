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
  CreateMeetingModeDto,
  FilterMeetingModeDto,
} from './dto/create-meeting-mode.dto';
import { UpdateMeetingModeDto } from './dto/update-meeting-mode.dto';
import { MeetingModeService } from './meeting-mode.service';

@ApiTags('Meeting Mode')
@Controller('meeting-mode')
export class MeetingModeController {
  constructor(private readonly meetingModeService: MeetingModeService) {}

  @Post()
  @ApiOperation({ summary: 'Create a meeting mode (one per channel)' })
  create(@Body() dto: CreateMeetingModeDto, @CurrentUser() user: User) {
    return this.meetingModeService.create(dto, user);
  }

  // Must stay above ':id'
  @Post('seed')
  @ApiOperation({ summary: 'Create any missing channels' })
  seed(@CurrentUser() user: User) {
    return this.meetingModeService.seed(user);
  }

  @Get()
  @ApiOperation({
    summary: 'List meeting modes, with how many staff offer each',
  })
  findAll(@Query() filter: FilterMeetingModeDto) {
    return this.meetingModeService.findAll(filter);
  }

  @Get(':id/staff')
  @ApiOperation({ summary: 'Staff who offer this meeting mode' })
  findStaff(@Param('id', ParseIntPipe) id: number) {
    return this.meetingModeService.findStaff(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.meetingModeService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMeetingModeDto,
    @CurrentUser() user: User,
  ) {
    return this.meetingModeService.update(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a meeting mode no staff member offers' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.meetingModeService.remove(id);
  }
}
