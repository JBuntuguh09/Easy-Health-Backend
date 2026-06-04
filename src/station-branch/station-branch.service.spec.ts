import { Test, TestingModule } from '@nestjs/testing';
import { StationBranchService } from './station-branch.service';

describe('StationBranchService', () => {
  let service: StationBranchService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StationBranchService],
    }).compile();

    service = module.get<StationBranchService>(StationBranchService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
