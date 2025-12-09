import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FacilitiesController } from '../controllers/Facilities/FacilitiesController';
import { FacilityService } from '../services/FacilityService';
import { Facility } from '../models/Facilities.entity';
import { FacilityOption } from '../models/FacilityOption.entity';
import { FacilityMapper } from '../services/mappers/FacilityMapper';
import { Rooms } from '../models/Room.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Facility, FacilityOption, Rooms])],
  controllers: [FacilitiesController],
  providers: [FacilityService, FacilityMapper],
  exports: [TypeOrmModule],
})
export class FacilitiesModule {}