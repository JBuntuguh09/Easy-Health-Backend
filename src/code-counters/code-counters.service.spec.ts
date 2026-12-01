import { Test, TestingModule } from '@nestjs/testing';
import { CodeCountersService } from './code-counters.service';

describe('CodeCountersService', () => {
  let service: CodeCountersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CodeCountersService],
    }).compile();

    service = module.get<CodeCountersService>(CodeCountersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
