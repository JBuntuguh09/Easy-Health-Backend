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
import { User } from 'src/auth/entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import {
  CreateLabTestListDto,
  FilterLabTestListDto,
} from './dto/create-lab-test-list.dto';
import { UpdateLabTestListDto } from './dto/update-lab-test-list.dto';
import { LabTestListService } from './lab-test-list.service';

@ApiTags('Lab Test List')
@Controller('lab-test-list')
export class LabTestListController {
  constructor(private readonly labTestListService: LabTestListService) {}

  @Post()
  @ApiOperation({ summary: 'Add a test to the lab catalogue' })
  create(@Body() dto: CreateLabTestListDto, @CurrentUser() user: User) {
    return this.labTestListService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List / search the lab catalogue' })
  findAll(@Query() filter: FilterLabTestListDto) {
    return this.labTestListService.findAll(filter);
  }

  // Must stay above ':id'
  @Get('code/:code')
  findByCode(@Param('code') code: string) {
    return this.labTestListService.findByCode(code);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.labTestListService.findOne(id);
  }

  @Get(':id/reference-ranges')
  @ApiOperation({
    summary: 'Parameters with the reference range for a patient’s gender/age',
  })
  @ApiQuery({ name: 'gender', required: false, example: 'Female' })
  @ApiQuery({ name: 'age', required: false, example: 34 })
  referenceRanges(
    @Param('id', ParseIntPipe) id: number,
    @Query('gender') gender?: string,
    @Query('age') age?: string,
  ) {
    const ageYears = age !== undefined && age !== '' ? Number(age) : undefined;
    return this.labTestListService.referenceRanges(
      id,
      gender,
      Number.isFinite(ageYears) ? ageYears : undefined,
    );
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLabTestListDto,
    @CurrentUser() user: User,
  ) {
    return this.labTestListService.update(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.labTestListService.remove(id);
  }
}
