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
import { FacilityOption } from '../models/FacilityOption.entity';
import { Booking } from '../models/Booking.entity';
import { FacilityMapper } from '../services/mappers/FacilityMapper';
import { NotificationService } from '../services/NotificationService';
import { NotificationsModule } from './NotificationsModule';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      Rooms,
      Building,
      Booking,
      Facility,
      FacilityOption,

    ]),
    NotificationsModule,
  ],
  controllers: [RoomsController],
  providers: [
    RoomService,
    BuildingService,
    AvailabilityService,
    DigitalOceanSpacesProvider,
    FacilityService,
    FacilityMapper,
  ],
  exports: [RoomService],
})
export class RoomsModule {}
