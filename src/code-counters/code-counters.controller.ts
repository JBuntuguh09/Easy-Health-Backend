import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { CodeCountersService } from './code-counters.service';
import { CreateCodeCounterDto } from './dto/create-code-counter.dto';
import { UpdateCodeCounterDto } from './dto/update-code-counter.dto';

@Controller('code-counters')
export class CodeCountersController {
  constructor(private readonly codeCountersService: CodeCountersService) {}
}
