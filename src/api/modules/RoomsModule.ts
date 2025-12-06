import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomsController } from '../controllers/Rooms/RoomsController';
import { RoomService } from '../services/RoomService';
import { Rooms } from '../models/Room.entity';
import { FacilityService } from '../services/FacilityService';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { BuildingService } from '../services/BuildingService';
import { AvailabilityService } from '../services/AvailabilityService';
import { Building } from '../models/Building.entity';
import { Facility } from '../models/Facilities.entity';
import { Booking } from '../models/Booking.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      Rooms,
      Building,
      Booking,
      Facility,

    ]),

  ],
  controllers: [RoomsController],
  providers: [
    RoomService,
    BuildingService,
    AvailabilityService,
    DigitalOceanSpacesProvider,
    FacilityService,
  ],
  exports: [RoomService],
})
export class RoomsModule {}
