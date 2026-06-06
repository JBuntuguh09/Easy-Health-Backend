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

import { StationBranchService } from './station-branch.service';
import { CreateStationBranchDto, NearbyFuelDto } from './dto/create-station-branch.dto';
import { UpdateStationBranchDto } from './dto/update-station-branch.dto';
import { ApiQuery } from '@nestjs/swagger';

@Controller('station-branches')
export class StationBranchController {
  constructor(
    private readonly stationBranchService: StationBranchService,
  ) {}

  @Post()
  create(
    @Body() createStationBranchDto: CreateStationBranchDto,
  ) {
    return this.stationBranchService.create(
      createStationBranchDto,
    );
  }
@Get()
  @ApiQuery({
    name: 'search',
    required: false,
    example: 'Shell',
    description: 'Search by branch name, city, region, country or station name',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    example: 'Active',
    description: 'Filter by branch status',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    example: '2026-01-01',
    description: 'Start date filter',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    example: '2026-12-31',
    description: 'End date filter',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    example: 1,
    description: 'Page number',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    example: 20,
    description: 'Records per page',
  })
  findAll(
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.stationBranchService.findAll({
      search,
      status,
      startDate,
      endDate,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

@Get('nearest')
@ApiQuery({
  name: 'latitude',
  required: true,
  example: 5.6037168,
  description: 'Current latitude',
})
@ApiQuery({
  name: 'longitude',
  required: true,
  example: -0.1869644,
  description: 'Current longitude',
})
@ApiQuery({
  name: 'limit',
  required: false,
  example: 10,
  description: 'Number of nearest stations to return',
})
findNearest(
  @Query('latitude') latitude: number,
  @Query('longitude') longitude: number,
  @Query('limit') limit?: number,
) {
  return this.stationBranchService.findNearestBranches(
    Number(latitude),
    Number(longitude),
    limit ? Number(limit) : 10,
  );
}
@Get('nearest-cheapest')
  async getNearestCheapest(
    @Query() dto: NearbyFuelDto,
  ) {
    return this.stationBranchService.getNearestCheapest(dto);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.stationBranchService.findOne(id);
  }

  @Get('station/:stationId')
  findByStation(
    @Param('stationId', ParseIntPipe)
    stationId: number,
  ) {
    return this.stationBranchService.findByStation(
      stationId,
    );
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateStationBranchDto,
  ) {
    return this.stationBranchService.update(
      id,
      updateDto,
    );
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.stationBranchService.remove(id);
  }
}