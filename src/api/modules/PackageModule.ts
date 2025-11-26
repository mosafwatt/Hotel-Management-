// src/modules/.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackagesController } from '../controllers/Packages/PackageesController';
import { PackageService } from '../services/PackageService';
import { Package } from '../models/Package.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Package])],
  controllers: [PackagesController],
  providers: [PackageService],
  exports: [PackageService],
})
export class PackagesModule {}