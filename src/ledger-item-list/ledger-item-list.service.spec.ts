import { Test, TestingModule } from '@nestjs/testing';
import { LedgerItemListService } from './ledger-item-list.service';

describe('LedgerItemListService', () => {
  let service: LedgerItemListService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LedgerItemListService],
    }).compile();

    service = module.get<LedgerItemListService>(LedgerItemListService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
