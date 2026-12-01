import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from './entities/message.entity';
import { CreateMessageDto, MessageFilterDto } from './dto/create-message.dto';
import { UpdateMessageDto } from './dto/update-message.dto';
import { User } from 'src/auth/entities/user.entity';
import { Organization } from 'src/organization/entities/organization.entity';
import axios from 'axios';
import { Person } from 'src/person/entities/person.entity';
import { AudienceType } from 'src/common/enum/enums.enum';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,

    @InjectRepository(Organization)
    private readonly assemblyRepo: Repository<Organization>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  private readonly baseUrl = 'https://sms.arkesel.com/api/v2/sms/send';

  // ⚠️ move to .env
  private readonly apiKey = process.env.ARKESAL_API_KEY;

  async create(dto: CreateMessageDto, user: User) {
    const message = this.messageRepo.create({
      ...dto,
      fromUser: { id: user?.id ?? dto.fromUserId },
      organization: { id: dto.organizationId },
      createdBy: user?.username,
    });

    const savedMessage = await this.messageRepo.save(message);

    return savedMessage;
  }

  async findAll(filter: MessageFilterDto) {
    const page = Number(filter.page) || 1;
    const limit = Number(filter.limit) || 10;

    const query = this.messageRepo
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.fromUser', 'fromUser')
      .leftJoinAndSelect('message.branch', 'branch')
      .leftJoinAndSelect('message.organization', 'organization');

    if (filter.search) {
      query.andWhere(
        `
      (
        message.titles LIKE :search
        OR message.message LIKE :search
        OR message.recipientName LIKE :search
        OR message.recipientAddress LIKE :search
        OR message.details LIKE :search
        OR message.referenceId LIKE :search
      )
      `,
        {
          search: `%${filter.search}%`,
        },
      );
    }

    if (filter.status) {
      query.andWhere('message.status = :status', {
        status: filter.status,
      });
    }

    if (filter.messageStatus) {
      query.andWhere('message.messageStatus = :messageStatus', {
        messageStatus: filter.messageStatus,
      });
    }

    if (filter.priority) {
      query.andWhere('message.priority = :priority', {
        priority: filter.priority,
      });
    }

    if (filter.channel) {
      query.andWhere('message.channel = :channel', {
        channel: filter.channel,
      });
    }

    if (filter.isRead !== undefined) {
      query.andWhere('message.isRead = :isRead', {
        isRead: filter.isRead,
      });
    }

    if (filter.branchId) {
      query.andWhere('branch.id = :branchId', {
        branchId: filter.branchId,
      });
    }

    if (Number(filter.organizationId)) {
      query.andWhere('organization.id = :organizationId', {
        organizationId: filter.organizationId,
      });
    }

    if (filter.fromUserId) {
      query.andWhere('fromUser.id = :fromUserId', {
        fromUserId: filter.fromUserId,
      });
    }

    if (filter.audience === AudienceType.ALL) {
      query.andWhere('message.audience = :audience', {
        audience: filter.audience,
      });
    } else if (filter.audience) {
      const aud = [AudienceType.ALL, filter.audience];

      query.andWhere('message.audience IN (:...aud)', {
        aud: aud,
      });
    }

    const allowedSortFields = [
      'createdDatetime',
      'updatedDatetime',
      'titles',
      'priority',
      'messageStatus',
      'messageType',
      'channel',
      'recipientName',
    ];

    const sortBy = allowedSortFields.includes(filter.sortBy as string)
      ? filter.sortBy
      : 'createdDatetime';

    query.orderBy(`message.${sortBy}`, filter.order === 'ASC' ? 'ASC' : 'DESC');

    query.skip((page - 1) * limit);
    query.take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      success: true,
      message: 'Messages retrieved successfully.',
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrevious: page > 1,
      },
    };
  }

  async findOne(id: number) {
    const message = await this.messageRepo.findOne({
      where: { id },
      relations: ['fromUser', 'assembly'],
    });
    if (!message) throw new NotFoundException('Message not found');
    return message;
  }

  async update(id: number, dto: UpdateMessageDto, updatedBy: string) {
    const message = await this.findOne(id);
    Object.assign(message, dto, { updatedBy });
    return this.messageRepo.save(message);
  }

  async remove(id: number) {
    const message = await this.findOne(id);
    return this.messageRepo.remove(message);
  }

  async markAsRead(id: number) {
    const message = await this.findOne(id);
    message.isRead = true;
    message.readAt = new Date();
    message.messageStatus = 'Read';
    return this.messageRepo.save(message);
  }

  /* ================= SEND SMS ================= */
  async sendSms(
    phone: number | string,
    person: Person,
    message = 'Welcome to IMMILAC Aflao. Please enjoy the experience.',
  ) {
    try {
      const formattedPhone = this.formatPhone(phone);

      const data = {
        sender: 'IMM-AFLAO',
        message,
        recipients: [formattedPhone],
      };
      const baseUrl = `https://sms.arkesel.com/sms/api?action=send-sms&api_key=${this.apiKey}&to=${phone}&from=SenderID&sms=${message}`;
      const response = await axios.get(baseUrl);

      return {
        success: true,
        data: response.data,
        person: person,
      };
    } catch (error: any) {
      console.log(error);
      console.error('SMS ERROR:', error?.response?.data || error.message);

      throw new InternalServerErrorException('Failed to send SMS');
    }
  }

  /* ================= SCHEDULE SMS ================= */
  async scheduleSms(
    phone: number | string,
    message: string,
    scheduledDate: string, // "2026-02-20 07:00 AM"
  ) {
    try {
      const data = {
        sender: 'Hello world',
        message,
        recipients: [this.formatPhone(phone)],
        scheduled_date: scheduledDate,
      };

      const response = await axios.post(this.baseUrl, data, {
        headers: { 'api-key': this.apiKey },
      });

      return response.data;
    } catch (error: any) {
      throw new InternalServerErrorException(
        error?.response?.data || 'Failed to schedule SMS',
      );
    }
  }

  /* ================= WEBHOOK SMS ================= */
  async sendSmsWithWebhook(
    phone: number | string,
    message: string,
    callbackUrl: string,
  ) {
    try {
      const data = {
        sender: 'Hello world',
        message,
        recipients: [this.formatPhone(phone)],
        callback_url: callbackUrl,
      };

      const response = await axios.post(this.baseUrl, data, {
        headers: { 'api-key': this.apiKey },
      });

      return response.data;
    } catch (error: any) {
      throw new InternalServerErrorException(
        error?.response?.data || 'Failed to send SMS',
      );
    }
  }

  /* ================= FORMAT PHONE ================= */
  private formatPhone(phone: string | number): string {
    let p = String(phone).trim();

    // convert 055xxxx → 23355xxxx
    if (p.startsWith('0')) {
      p = '233' + p.substring(1);
    }

    return p;
  }
}
