import { Test, TestingModule } from '@nestjs/testing';
import { PermissionsListService } from './permissions-list.service';

describe('PermissionsListService', () => {
  let service: PermissionsListService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PermissionsListService],
    }).compile();

    service = module.get<PermissionsListService>(PermissionsListService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
