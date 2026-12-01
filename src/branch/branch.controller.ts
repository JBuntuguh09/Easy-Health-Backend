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
import { User } from 'src/auth/entities/user.entity';
import { CurrentUser } from 'src/common/decorators/current-user.decorators';
import { BranchService } from './branch.service';
import { CreateBranchDto, FilterBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';

@Controller('branch')
export class BranchController {
  constructor(private readonly branchService: BranchService) {}

  @Post()
  create(@Body() dto: CreateBranchDto, @CurrentUser() user: User) {
    return this.branchService.create(dto, user);
  }

  @Get()
  findAll(@Query() filter: FilterBranchDto) {
    return this.branchService.findAll(filter);
  }

  @Get('organization/:organizationId')
  findByOrganization(
    @Param('organizationId', ParseIntPipe) organizationId: number,
  ) {
    return this.branchService.findByOrganization(organizationId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.branchService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBranchDto,
    @CurrentUser() user: User,
  ) {
    return this.branchService.update(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.branchService.remove(id);
  }
}
