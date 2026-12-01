import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Calendar } from './entities/calendar.entity';

import {
  CreateCalendarDto,
  CalendarFilterDto,
} from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { StatusType } from 'src/common/enum/enums.enum';

@Injectable()
export class CalendarService {
  constructor(
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
  ) {}

  /**
   * Create calendar event
   */
  async create(createCalendarDto: CreateCalendarDto, user?: any) {
    try {
      const calendar = this.calendarRepository.create({
        ...createCalendarDto,

        createdBy: user?.id?.toString() ?? user?.userId?.toString() ?? 'system',

        status: createCalendarDto.status ?? 'Active',
      });

      const savedCalendar = await this.calendarRepository.save(calendar);

      return {
        status: true,
        code: 201,
        message: 'Calendar event created successfully',
        data: savedCalendar,
      };
    } catch (error) {
      throw new BadRequestException('Failed to create calendar event');
    }
  }

  /**
   * Get all calendar events
   */

  async findAll(filter: CalendarFilterDto) {
    const {
      search,
      eventType,
      termId,
      status,
      startDate,
      endDate,
      branchId,
      organizationId,
      page,
      limit,
    } = filter;

    const query = this.calendarRepository
      .createQueryBuilder('calendar')
      .leftJoinAndSelect('calendar.term', 'term')
      .leftJoinAndSelect('calendar.branch', 'branch');

    /**
     * Search
     */
    if (search) {
      query.andWhere(
        `
      (
        LOWER(calendar.title) LIKE LOWER(:search)
        OR LOWER(calendar.description) LIKE LOWER(:search)
        OR LOWER(calendar.location) LIKE LOWER(:search)
      )
      `,
        {
          search: `%${search}%`,
        },
      );
    }

    /**
     * Event type
     */
    if (eventType) {
      query.andWhere('calendar.eventType = :eventType', {
        eventType,
      });
    }

    /**
     * Term
     */
    if (termId !== undefined) {
      query.andWhere('calendar.termId = :termId', {
        termId,
      });
    }

    /**
     * Status
     */
    if (status) {
      query.andWhere('calendar.status = :status', {
        status,
      });
    }

    /**
     * Start date
     */
    if (startDate) {
      query.andWhere('calendar.eventDate >= :startDate', {
        startDate,
      });
    }

    /**
     * End date
     */
    if (endDate) {
      query.andWhere('calendar.eventDate <= :endDate', {
        endDate,
      });
    }

    /**
     * Branch
     */
    if (branchId !== undefined) {
      query.andWhere('branch.id = :branchId', {
        branchId,
      });
    }

    /**
     * Organization
     */
    if (organizationId !== undefined) {
      query.andWhere('branch.Organization_Id = :organizationId', {
        organizationId,
      });
    }

    /**
     * Sorting
     */
    query
      .orderBy('calendar.eventDate', 'ASC')
      .addOrderBy('calendar.startTime', 'ASC');

    /**
     * Optional pagination
     *
     * Pagination is only applied when both
     * page and limit are provided.
     */
    const paginationEnabled = page !== undefined && limit !== undefined;

    if (paginationEnabled) {
      const skip = (page - 1) * limit;

      query.skip(skip).take(limit);
    }

    const [data, total] = await query.getManyAndCount();

    return {
      status: true,
      code: 200,
      message: 'Calendar events retrieved successfully',

      data: {
        data,

        ...(paginationEnabled
          ? {
              pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
              },
            }
          : {
              pagination: {
                total,
                page: null,
                limit: null,
                totalPages: 1,
              },
            }),
      },
    };
  }

  /**
   * Get calendar event by ID
   */
  async findOne(id: number) {
    const calendar = await this.calendarRepository.findOne({
      where: { id },
      relations: ['term'],
    });

    if (!calendar) {
      throw new NotFoundException(`Calendar event with ID ${id} not found`);
    }

    return {
      status: true,
      code: 200,
      message: 'Calendar event retrieved successfully',
      data: calendar,
    };
  }

  /**
   * Update calendar event
   */
  async update(id: number, updateCalendarDto: UpdateCalendarDto, user?: any) {
    const calendar = await this.calendarRepository.findOne({
      where: { id },
    });

    if (!calendar) {
      throw new NotFoundException(`Calendar event with ID ${id} not found`);
    }

    Object.assign(calendar, updateCalendarDto);

    calendar.updatedBy =
      user?.id?.toString() ?? user?.userId?.toString() ?? 'system';

    const updatedCalendar = await this.calendarRepository.save(calendar);

    return {
      status: true,
      code: 200,
      message: 'Calendar event updated successfully',
      data: updatedCalendar,
    };
  }

  /**
   * Delete calendar event
   */
  async remove(id: number) {
    const calendar = await this.calendarRepository.findOne({
      where: { id },
    });

    if (!calendar) {
      throw new NotFoundException(`Calendar event with ID ${id} not found`);
    }

    await this.calendarRepository.update(id, {
      status: StatusType.Inactive,
    });

    return {
      status: true,
      code: 200,
      message: 'Calendar event deleted successfully',
    };
  }
}
