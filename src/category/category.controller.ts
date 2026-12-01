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
import { CategoryService } from './category.service';
import {
  CreateCategoryDto,
  FilterCategoryDto,
} from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@ApiTags('Category')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Post()
  @ApiOperation({ summary: 'Create a category or sub-category' })
  create(@Body() dto: CreateCategoryDto, @CurrentUser() user: User) {
    return this.categoryService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List / search categories (flat)' })
  findAll(@Query() filter: FilterCategoryDto) {
    return this.categoryService.findAll(filter);
  }

  // Must stay above ':id'
  @Get('tree')
  @ApiOperation({
    summary:
      'Categories as a nested tree (filters: categoryType, organizationId, status)',
  })
  tree(@Query() filter: FilterCategoryDto) {
    return this.categoryService.tree(filter);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.categoryService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a category (parentId: null moves it to the top level)',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
    @CurrentUser() user: User,
  ) {
    return this.categoryService.update(id, dto, user);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.categoryService.remove(id);
  }
}
