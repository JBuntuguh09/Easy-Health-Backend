import { PartialType } from '@nestjs/swagger';
import { CreateStationBranchDto } from './create-station-branch.dto';

export class UpdateStationBranchDto extends PartialType(CreateStationBranchDto) {}
