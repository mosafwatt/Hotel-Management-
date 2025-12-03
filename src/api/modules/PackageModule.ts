import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackagesController } from '../controllers/Packages/PackageesController';
import { PackageService } from '../services/PackageService';
import { Package } from '../models/Package.entity';
import { Facility  } from '../models/Facilities.entity';
import { Building } from '../models/Building.entity';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';

@Module({
  imports: [
    TypeOrmModule.forFeature([Package, Building, Facility])
  ],
  controllers: [PackagesController],
  providers: [PackageService, DigitalOceanSpacesProvider],
  exports: [PackageService],
})
export class PackagesModule {}
