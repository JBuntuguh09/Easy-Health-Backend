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
  Req,
} from '@nestjs/common';

import { CalendarService } from './calendar.service';

import {
  CreateCalendarDto,
  CalendarFilterDto,
} from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';

@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  /**
   * Create calendar event
   */
  @Post()
  async create(@Body() createCalendarDto: CreateCalendarDto, @Req() req: any) {
    return this.calendarService.create(createCalendarDto, req.user);
  }

  /**
   * Get all calendar events
   */
  @Get()
  async findAll(@Query() filter: CalendarFilterDto) {
    return this.calendarService.findAll(filter);
  }

  /**
   * Get calendar event by ID
   */
  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return this.calendarService.findOne(id);
  }

  /**
   * Update calendar event
   */
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateCalendarDto: UpdateCalendarDto,
    @Req() req: any,
  ) {
    return this.calendarService.update(id, updateCalendarDto, req.user);
  }

  /**
   * Delete calendar event
   */
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    return this.calendarService.remove(id);
  }
}
