import { Test, TestingModule } from '@nestjs/testing';
import { MeetingModeService } from './meeting-mode.service';

describe('MeetingModeService', () => {
  let service: MeetingModeService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MeetingModeService],
    }).compile();

    service = module.get<MeetingModeService>(MeetingModeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
