import { Test, TestingModule } from '@nestjs/testing';
import { PharmarcyController } from './pharmarcy.controller';
import { PharmarcyService } from './pharmarcy.service';

describe('PharmarcyController', () => {
  let controller: PharmarcyController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PharmarcyController],
      providers: [PharmarcyService],
    }).compile();

    controller = module.get<PharmarcyController>(PharmarcyController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
