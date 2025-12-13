import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackagesController } from '../controllers/Packages/PackagesController';
import { PackageService } from '../services/PackageService';
import { Package } from '../models/Package.entity';
import { Facility  } from '../models/Facilities.entity';
import { Building } from '../models/Building.entity';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Rooms } from '../models/Room.entity';
import { Booking } from '../models/Booking.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Package, Building, Facility, Rooms, Booking]),
  ],
  controllers: [PackagesController],
  providers: [PackageService, DigitalOceanSpacesProvider],
  exports: [PackageService],
})
export class PackagesModule {}
