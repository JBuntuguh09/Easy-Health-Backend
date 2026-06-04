import { Test, TestingModule } from '@nestjs/testing';
import { StationBranchController } from './station-branch.controller';
import { StationBranchService } from './station-branch.service';

describe('StationBranchController', () => {
  let controller: StationBranchController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StationBranchController],
      providers: [StationBranchService],
    }).compile();

    controller = module.get<StationBranchController>(StationBranchController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
