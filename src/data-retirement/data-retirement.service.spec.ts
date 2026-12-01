import { Test, TestingModule } from '@nestjs/testing';
import { DataRetirementService } from './data-retirement.service';

describe('DataRetirementService', () => {
  let service: DataRetirementService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [DataRetirementService],
    }).compile();

    service = module.get<DataRetirementService>(DataRetirementService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
