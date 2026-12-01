import { Test, TestingModule } from '@nestjs/testing';
import { LedgerItemListController } from './ledger-item-list.controller';
import { LedgerItemListService } from './ledger-item-list.service';

describe('LedgerItemListController', () => {
  let controller: LedgerItemListController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LedgerItemListController],
      providers: [LedgerItemListService],
    }).compile();

    controller = module.get<LedgerItemListController>(LedgerItemListController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
