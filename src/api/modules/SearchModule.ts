// import { Module } from '@nestjs/common';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { SearchController } from '../controllers/Search/SearchController';
// import { RoomService } from '../services/RoomService';
// import { PackageService } from '../services/PackageService';
// import { BuildingService } from '../services/BuildingService';
// import { FacilityService } from '../services/FacilityService';
// import { Rooms } from '../models/Room.entity';
// import { Package } from '../models/Package.entity';
// import { Building } from '../models/Building.entity';
// import { Facility } from '../models/Facilities.entity';
// import { Booking } from '../models/Booking.entity';
// import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';

// @Module({
//   imports: [
//     TypeOrmModule.forFeature([
//       Rooms,
//       Package,
//       Building,
//       Facility,
//       Booking
//     ]),
//   ],
//   controllers: [SearchController],
//   providers: [
//     RoomService,
//     PackageService,
//     BuildingService,
//     FacilityService,
//     DigitalOceanSpacesProvider,
//   ],
//   exports: [],
// })
// export class SearchModule {}