import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  BulkPermissionsDto,
  CreatePermissionDto,
} from './dto/create-permission.dto';
import { UpdatePermissionsListDto } from 'src/permissions-list/dto/update-permissions-list.dto';
import { PermissionService } from './permissions.service';

@ApiTags('Permissions')
@Controller('permissions')
export class PermissionController {
  constructor(private readonly service: PermissionService) {}

  @Post()
  @ApiOperation({ summary: 'Create permission list' })
  create(@Body() dto: CreatePermissionDto) {
    return this.service.upsertPermission(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePermissionsListDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  // 🔥 BULK INSERT
  @Post('bulk')
  @ApiOperation({ summary: 'Bulk create permissions list' })
  bulkCreate(@Body() dto: BulkPermissionsDto) {
    return this.service.bulkCreate(dto.items || []);
  }

  // 🔥 BULK UPDATE
  @Patch('bulk')
  @ApiOperation({ summary: 'Bulk update permissions list' })
  bulkUpdate(
    @Body()
    items: { id: number; data: UpdatePermissionsListDto }[],
  ) {
    return this.service.bulkUpdate(items);
  }

  @Post('bulk-upsert')
  @ApiOperation({ summary: 'Bulk upsert permissions' })
  bulkUpsert(@Body() dto: BulkPermissionsDto) {
    return this.service.bulkUpsert(dto.items || []);
  }
}
