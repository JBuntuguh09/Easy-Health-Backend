import { Test, TestingModule } from '@nestjs/testing';
import { DataRetirementController } from './data-retirement.controller';
import { DataRetirementService } from './data-retirement.service';

describe('DataRetirementController', () => {
  let controller: DataRetirementController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DataRetirementController],
      providers: [DataRetirementService],
    }).compile();

    controller = module.get<DataRetirementController>(DataRetirementController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
