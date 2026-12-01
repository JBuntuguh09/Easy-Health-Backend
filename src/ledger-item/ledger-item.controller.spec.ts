import { Test, TestingModule } from '@nestjs/testing';
import { LedgerItemController } from './ledger-item.controller';
import { LedgerItemService } from './ledger-item.service';

describe('LedgerItemController', () => {
  let controller: LedgerItemController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LedgerItemController],
      providers: [LedgerItemService],
    }).compile();

    controller = module.get<LedgerItemController>(LedgerItemController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
