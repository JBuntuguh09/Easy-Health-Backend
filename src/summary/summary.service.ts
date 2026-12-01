import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Ledger } from 'src/ledger/entities/ledger.entity';
import { PeriodType, StatusType } from 'src/common/enum/enums.enum';
import { FilterSummary } from './dto/filter-summary.dto';
import { DataRetirement } from 'src/data-retirement/entities/data-retirement.entity';

@Injectable()
export class SummaryService {
  private readonly logger = new Logger(SummaryService.name);

  constructor(
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,

    @InjectRepository(DataRetirement)
    private readonly retirementRepo: Repository<DataRetirement>,
  ) {}
}
