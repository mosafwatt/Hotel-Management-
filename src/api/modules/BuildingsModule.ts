

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BuildingsController } from '../controllers/Buildings/BuildingsController';
import { BuildingService } from '../services/BuildingService';
import { Building } from '../models/Building.entity';
import { Rooms } from '../models/Room.entity';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';

@Module({
  imports: [TypeOrmModule.forFeature([Building, Rooms])],
  controllers: [BuildingsController],
  providers: [BuildingService, DigitalOceanSpacesProvider],
  exports: [BuildingService],
})
export class BuildingsModule {}
