import { Test, TestingModule } from '@nestjs/testing';
import { StaffScheduleController } from './staff-schedule.controller';
import { StaffScheduleService } from './staff-schedule.service';

describe('StaffScheduleController', () => {
  let controller: StaffScheduleController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffScheduleController],
      providers: [StaffScheduleService],
    }).compile();

    controller = module.get<StaffScheduleController>(StaffScheduleController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
