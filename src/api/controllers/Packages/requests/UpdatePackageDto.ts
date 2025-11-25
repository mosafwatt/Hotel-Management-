import { PartialType } from '@nestjs/swagger';
import { CreatePackageDto } from './CreatePackageDto';

export class UpdatePackageDto extends PartialType(CreatePackageDto) {}