import { Test, TestingModule } from '@nestjs/testing';
import { PharmarcyService } from './pharmarcy.service';

describe('PharmarcyService', () => {
  let service: PharmarcyService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PharmarcyService],
    }).compile();

    service = module.get<PharmarcyService>(PharmarcyService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
