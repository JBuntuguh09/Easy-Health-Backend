import { Test, TestingModule } from '@nestjs/testing';
import { LabTestListController } from './lab-test-list.controller';
import { LabTestListService } from './lab-test-list.service';

describe('LabTestListController', () => {
  let controller: LabTestListController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LabTestListController],
      providers: [LabTestListService],
    }).compile();

    controller = module.get<LabTestListController>(LabTestListController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
