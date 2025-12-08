import { PartialType } from '@nestjs/swagger';
import { CreateFacilityDto } from './CreateFacilityDto';

export class UpdateFacilityDto extends PartialType(CreateFacilityDto) {}