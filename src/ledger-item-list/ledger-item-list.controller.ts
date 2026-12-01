import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { LedgerItemListService } from './ledger-item-list.service';
import {
  CreateLedgerItemListDto,
  FilterLedgerItemListDto,
} from './dto/create-ledger-item-list.dto';
import { UpdateLedgerItemListDto } from './dto/update-ledger-item-list.dto';

@ApiTags('Ledger Item List')
@Controller('ledger-item-list')
export class LedgerItemListController {
  constructor(private readonly ledgerItemService: LedgerItemListService) {}

  @Post()
  @ApiOperation({ summary: 'Create a ledger item' })
  @ApiResponse({
    status: 201,
    description: 'Ledger item successfully created.',
  })
  create(@Body() createDto: CreateLedgerItemListDto) {
    return this.ledgerItemService.create(createDto);
  }

  @Get()
  @ApiOperation({
    summary: 'Get all ledger items with filtering and pagination',
  })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  findAll(@Query() filterDto: FilterLedgerItemListDto) {
    return this.ledgerItemService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a ledger item by ID' })
  @ApiParam({ name: 'id', example: 1 })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ledgerItemService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a ledger item' })
  @ApiParam({ name: 'id', example: 1 })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateLedgerItemListDto,
  ) {
    return this.ledgerItemService.update(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Deactivate a ledger item',
    description: 'Soft deletes the item by setting its status to Inactive.',
  })
  @ApiParam({ name: 'id', example: 1 })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.ledgerItemService.remove(id);
  }

  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore an inactive ledger item' })
  @ApiParam({ name: 'id', example: 1 })
  restore(@Param('id', ParseIntPipe) id: number) {
    return this.ledgerItemService.restore(id);
  }
}
