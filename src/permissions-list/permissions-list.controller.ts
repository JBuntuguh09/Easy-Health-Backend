import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PermissionsListService } from './permissions-list.service';
import {
  BulkPermissionDto,
  CreatePermissionsListDto,
  PermissionsListQueryDto,
} from './dto/create-permissions-list.dto';
import { UpdatePermissionsListDto } from './dto/update-permissions-list.dto';

@ApiTags('Permissions List')
@ApiBearerAuth()
@Controller('permissions-list')
export class PermissionsListController {
  constructor(private readonly service: PermissionsListService) {}

  @Post()
  @ApiOperation({ summary: 'Create a permission list item' })
  @ApiResponse({ status: 201, description: 'Permission created successfully' })
  create(@Body() dto: CreatePermissionsListDto) {
    const currentUser = 'system'; // replace with @CurrentUser()
    return this.service.create(dto, currentUser);
  }

  @Post('bulk/:assemblyId')
  bulkUpload(
    @Param('assemblyId', ParseIntPipe) assemblyId: number,
    @Body() dto: BulkPermissionDto,
  ) {
    return this.service.bulkUpload(assemblyId, dto.permissions || []);
  }

  @Get()
  @ApiOperation({ summary: 'Get all permissions' })
  findAll(@Query() query: PermissionsListQueryDto) {
    return this.service.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get permission by ID' })
  findOne(@Param('id') id: number) {
    return this.service.findOne(+id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update permission' })
  update(@Param('id') id: number, @Body() dto: UpdatePermissionsListDto) {
    const currentUser = 'system';
    return this.service.update(+id, dto, currentUser);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft delete permission' })
  remove(@Param('id') id: number) {
    const currentUser = 'system';
    return this.service.remove(+id, currentUser);
  }
}
