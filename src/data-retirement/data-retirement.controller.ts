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
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { DataRetirementService } from './data-retirement.service';
import {
  CreateDataRetirementDto,
  FilterDataRetirementDto,
} from './dto/create-data-retirement.dto';
import { UpdateDataRetirementDto } from './dto/update-data-retirement.dto';
import { PeriodType } from 'src/common/enum/enums.enum';

@ApiTags('Data Retirement')
@Controller('data-retirement')
export class DataRetirementController {
  constructor(private readonly retirementService: DataRetirementService) {}

  @Post()
  @ApiOperation({ summary: 'Create a data retirement record' })
  create(@Body() dto: CreateDataRetirementDto) {
    return this.retirementService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get paginated data retirement records' })
  findAll(@Query() filter: FilterDataRetirementDto) {
    return this.retirementService.findAll(filter);
  }

  @Get('latest/:branchId/:type')
  @ApiOperation({
    summary: 'Get the latest active retirement by branch and type',
  })
  findLatest(
    @Param('branchId', ParseIntPipe) branchId: number,
    @Param('type') type: PeriodType,
  ) {
    return this.retirementService.findLatestByType(branchId, type);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a data retirement record by ID' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.retirementService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a data retirement record' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDataRetirementDto,
  ) {
    return this.retirementService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a data retirement record' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.retirementService.remove(id);
  }
}
