import { Injectable } from '@nestjs/common';
import { CreatePharmarcyDto } from './dto/create-pharmarcy.dto';
import { UpdatePharmarcyDto } from './dto/update-pharmarcy.dto';

@Injectable()
export class PharmarcyService {
  create(createPharmarcyDto: CreatePharmarcyDto) {
    return 'This action adds a new pharmarcy';
  }

  findAll() {
    return `This action returns all pharmarcy`;
  }

  findOne(id: number) {
    return `This action returns a #${id} pharmarcy`;
  }

  update(id: number, updatePharmarcyDto: UpdatePharmarcyDto) {
    return `This action updates a #${id} pharmarcy`;
  }

  remove(id: number) {
    return `This action removes a #${id} pharmarcy`;
  }
}
