import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { LedgerItemService } from './ledger-item.service';
import {
  CreateLedgerItemDto,
  FilterLedgerItemDto,
} from './dto/create-ledger-item.dto';
import { UpdateLedgerItemDto } from './dto/update-ledger-item.dto';

@Controller('ledger-items')
export class LedgerItemController {
  constructor(private readonly service: LedgerItemService) {}

  @Post()
  create(@Body() dto: CreateLedgerItemDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll(@Query() filter: FilterLedgerItemDto) {
    return this.service.findAll(filter);
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.service.findOne(Number(id));
  }

  @Patch(':id')
  update(@Param('id') id: number, @Body() dto: UpdateLedgerItemDto) {
    return this.service.update(Number(id), dto);
  }

  @Delete(':id')
  remove(@Param('id') id: number) {
    return this.service.remove(Number(id));
  }
}
