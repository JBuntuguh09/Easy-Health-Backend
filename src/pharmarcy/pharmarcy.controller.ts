import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { PharmarcyService } from './pharmarcy.service';
import { CreatePharmarcyDto } from './dto/create-pharmarcy.dto';
import { UpdatePharmarcyDto } from './dto/update-pharmarcy.dto';

@Controller('pharmarcy')
export class PharmarcyController {
  constructor(private readonly pharmarcyService: PharmarcyService) {}

  @Post()
  create(@Body() createPharmarcyDto: CreatePharmarcyDto) {
    return this.pharmarcyService.create(createPharmarcyDto);
  }

  @Get()
  findAll() {
    return this.pharmarcyService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.pharmarcyService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updatePharmarcyDto: UpdatePharmarcyDto,
  ) {
    return this.pharmarcyService.update(+id, updatePharmarcyDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.pharmarcyService.remove(+id);
  }
}
