import { Test, TestingModule } from '@nestjs/testing';
import { CodeCountersController } from './code-counters.controller';
import { CodeCountersService } from './code-counters.service';

describe('CodeCountersController', () => {
  let controller: CodeCountersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CodeCountersController],
      providers: [CodeCountersService],
    }).compile();

    controller = module.get<CodeCountersController>(CodeCountersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
