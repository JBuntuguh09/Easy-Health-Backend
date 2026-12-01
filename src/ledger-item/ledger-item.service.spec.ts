import { Test, TestingModule } from '@nestjs/testing';
import { LedgerItemService } from './ledger-item.service';

describe('LedgerItemService', () => {
  let service: LedgerItemService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LedgerItemService],
    }).compile();

    service = module.get<LedgerItemService>(LedgerItemService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
