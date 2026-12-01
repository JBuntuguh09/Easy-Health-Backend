import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { LedgerService } from './ledger.service';
import { CreateLedgerDto, LedgerSummaryDto } from './dto/create-ledger.dto';
import { UpdateLedgerDto } from './dto/update-ledger.dto';
import { FilterLedgerDto } from './dto/filter-ledge.dto';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import { User } from 'src/auth/entities/user.entity';

@Controller('ledger')
export class LedgerController {
  constructor(private readonly ledgerService: LedgerService) {}

  @Post()
  create(@Body() dto: CreateLedgerDto, @CurrentUser() user: User) {
    const savedLedger = this.ledgerService.create(dto, user);
    return savedLedger;
  }

  @Get()
  findAll(@Query() filter: FilterLedgerDto) {
    return this.ledgerService.findAll(filter);
  }

  @Get('summary')
  async getSummary(@Query() filter: LedgerSummaryDto) {
    const data = await this.ledgerService.getSummary2(filter);

    return {
      status: true,
      code: 200,
      message: 'Ledger summary retrieved successfully',
      data,
    };
  }

  @Get('report/monthly')
  monthly(@Query('month') month: number, @Query('year') year: number) {
    return this.ledgerService.monthlyReport(Number(month), Number(year));
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.ledgerService.findOne(Number(id));
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() dto: UpdateLedgerDto) {
    return this.ledgerService.update(Number(id), dto);
  }

  @Patch('item/:id')
  updateItem(@Param('id') id: number, @Body() dto: Partial<any>) {
    return this.ledgerService.updateLedgerItem(Number(id), dto);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.ledgerService.remove(Number(id));
  }
}
