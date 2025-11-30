import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RoomsController } from '../controllers/Rooms/RoomsController';
import { RoomService } from '../services/RoomService';
import { Rooms } from '../models/Room.entity';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { BuildingService } from '../services/BuildingService';
import { Building } from '../models/Building.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Rooms, Building])],
  controllers: [RoomsController],
  providers: [RoomService, BuildingService, DigitalOceanSpacesProvider],
  exports: [RoomService],
})
export class RoomsModule {}