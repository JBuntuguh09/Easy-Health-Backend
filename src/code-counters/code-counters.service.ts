import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CodeCounter } from './entities/code-counter.entity';

@Injectable()
export class CodeCountersService {
  constructor(private readonly dataSource: DataSource) {}

  async generate(prefix: string, digits = 6, branchId = 1): Promise<string> {
    const year = new Date().getFullYear();

    return this.dataSource.transaction(async (manager) => {
      let counter = await manager.findOne(CodeCounter, {
        where: {
          year,
          branchId,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!counter) {
        counter = manager.create(CodeCounter, {
          prefix,
          year,
          lastNumber: 0,
          branchId,
        });

        await manager.save(counter);
      }

      if (counter.lastNumber === undefined) {
        counter.lastNumber = 0;
      }
      counter.lastNumber++;

      await manager.save(counter);

      return `${prefix}-${String(year)}-${branchId}-${counter.lastNumber
        .toString()
        .padStart(digits, '0')}`;
    });
  }
}
