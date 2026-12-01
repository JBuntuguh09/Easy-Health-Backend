import { Test, TestingModule } from '@nestjs/testing';
import { StaffAvailabilityController } from './staff-availability.controller';
import { StaffAvailabilityService } from './staff-availability.service';

describe('StaffAvailabilityController', () => {
  let controller: StaffAvailabilityController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StaffAvailabilityController],
      providers: [StaffAvailabilityService],
    }).compile();

    controller = module.get<StaffAvailabilityController>(
      StaffAvailabilityController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
