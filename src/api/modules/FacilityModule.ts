import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FacilitiesController } from '../controllers/Facilities/FacilitiesController';
import { FacilityService } from '../services/FacilityService';
import { Facility } from '../models/Facilities.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Facility])],
  controllers: [FacilitiesController],
  providers: [FacilityService],
  exports: [FacilityService],
})
export class FacilitiesModule {}