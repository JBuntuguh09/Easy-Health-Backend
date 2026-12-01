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
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from 'src/auth/entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import {
  CancelLabTestDto,
  CollectSampleDto,
  CreateLabTestDto,
  FilterLabTestDto,
  ReceiveSampleDto,
  RecordResultsDto,
  RejectSampleDto,
  VerifyLabTestDto,
} from './dto/create-lab-test.dto';
import { UpdateLabTestDto } from './dto/update-lab-test.dto';
import { LabTestService } from './lab-test.service';

@ApiTags('Lab Test')
@Controller('lab-test')
export class LabTestController {
  constructor(private readonly labTestService: LabTestService) {}

  // ---------- Orders ----------
  @Post()
  @ApiOperation({
    summary: 'Order one or more lab tests for a patient (one order)',
  })
  create(@Body() dto: CreateLabTestDto, @CurrentUser() user: User) {
    return this.labTestService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List / search lab tests (STAT and urgent first)' })
  findAll(@Query() filter: FilterLabTestDto) {
    return this.labTestService.findAll(filter);
  }

  // Must stay above ':id'
  @Get('code/:code')
  @ApiOperation({ summary: 'Find a lab test by order number' })
  findByCode(@Param('code') code: string) {
    return this.labTestService.findByCode(code);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.labTestService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Edit order details; `tests` replaces the tests while the order is Ordered',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLabTestDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.update(id, dto, user);
  }

  // ---------- Sample ----------
  @Patch(':id/collect')
  @ApiOperation({ summary: 'Record sample collection' })
  collect(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CollectSampleDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.collect(id, dto, user);
  }

  @Patch(':id/receive')
  @ApiOperation({ summary: 'Record sample receipt in the lab' })
  receive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReceiveSampleDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.receive(id, dto, user);
  }

  @Patch(':id/reject-sample')
  @ApiOperation({ summary: 'Reject the sample (it can then be re-collected)' })
  rejectSample(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectSampleDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.rejectSample(id, dto, user);
  }

  // ---------- Results ----------
  @Patch(':id/results')
  @ApiOperation({
    summary:
      'Enter or amend results (auto-flagged); complete: true finishes the test',
  })
  recordResults(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RecordResultsDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.recordResults(id, dto, user);
  }

  @Patch(':id/verify')
  @ApiOperation({ summary: 'Verify and release completed results' })
  verify(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifyLabTestDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.verify(id, dto, user);
  }

  // ---------- Cancel / delete ----------
  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a lab test' })
  cancel(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CancelLabTestDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestService.cancel(id, dto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an Ordered or Cancelled test' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.labTestService.remove(id);
  }
}
