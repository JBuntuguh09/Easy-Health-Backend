import { Test, TestingModule } from '@nestjs/testing';
import { PermissionsListController } from './permissions-list.controller';
import { PermissionsListService } from './permissions-list.service';

describe('PermissionsListController', () => {
  let controller: PermissionsListController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PermissionsListController],
      providers: [PermissionsListService],
    }).compile();

    controller = module.get<PermissionsListController>(
      PermissionsListController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
