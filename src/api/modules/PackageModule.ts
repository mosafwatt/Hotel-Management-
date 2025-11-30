import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackagesController } from '../controllers/Packages/PackageesController';
import { PackageService } from '../services/PackageService';
import { Package } from '../models/Package.entity';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';

@Module({
  imports: [TypeOrmModule.forFeature([Package])],
  controllers: [PackagesController],
  providers: [PackageService, DigitalOceanSpacesProvider],
  exports: [PackageService],
})
export class PackagesModule {}