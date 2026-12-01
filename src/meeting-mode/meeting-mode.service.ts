import { Injectable } from '@nestjs/common';
import { CreateMeetingModeDto } from './dto/create-meeting-mode.dto';
import { UpdateMeetingModeDto } from './dto/update-meeting-mode.dto';

@Injectable()
export class MeetingModeService {
  create(createMeetingModeDto: CreateMeetingModeDto) {
    return 'This action adds a new meetingMode';
  }

  findAll() {
    return `This action returns all meetingMode`;
  }

  findOne(id: number) {
    return `This action returns a #${id} meetingMode`;
  }

  update(id: number, updateMeetingModeDto: UpdateMeetingModeDto) {
    return `This action updates a #${id} meetingMode`;
  }

  remove(id: number) {
    return `This action removes a #${id} meetingMode`;
  }
}
