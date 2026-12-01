import { Test, TestingModule } from '@nestjs/testing';
import { LabTestListService } from './lab-test-list.service';

describe('LabTestListService', () => {
  let service: LabTestListService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LabTestListService],
    }).compile();

    service = module.get<LabTestListService>(LabTestListService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
