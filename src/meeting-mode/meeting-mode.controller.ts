import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { MeetingModeService } from './meeting-mode.service';
import { CreateMeetingModeDto } from './dto/create-meeting-mode.dto';
import { UpdateMeetingModeDto } from './dto/update-meeting-mode.dto';

@Controller('meeting-mode')
export class MeetingModeController {
  constructor(private readonly meetingModeService: MeetingModeService) {}

  @Post()
  create(@Body() createMeetingModeDto: CreateMeetingModeDto) {
    return this.meetingModeService.create(createMeetingModeDto);
  }

  @Get()
  findAll() {
    return this.meetingModeService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.meetingModeService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateMeetingModeDto: UpdateMeetingModeDto,
  ) {
    return this.meetingModeService.update(+id, updateMeetingModeDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.meetingModeService.remove(+id);
  }
}
