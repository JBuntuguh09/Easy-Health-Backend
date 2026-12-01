import { Test, TestingModule } from '@nestjs/testing';
import { MeetingModeController } from './meeting-mode.controller';
import { MeetingModeService } from './meeting-mode.service';

describe('MeetingModeController', () => {
  let controller: MeetingModeController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MeetingModeController],
      providers: [MeetingModeService],
    }).compile();

    controller = module.get<MeetingModeController>(MeetingModeController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
