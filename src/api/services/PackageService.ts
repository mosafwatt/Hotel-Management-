import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Package } from '../models/Package.entity';
import { CreatePackageDto } from '../controllers/Packages/requests/CreatePackageDto';
import { UpdatePackageDto } from '../controllers/Packages/requests/UpdatePackageDto';
import { Logger } from '../../lib/logger';

@Injectable()
export class PackageService {
  private logger: Logger;

  constructor(
    @InjectRepository(Package)
    private packageRepository: Repository<Package>,
  ) {
    this.logger = new Logger('PackageService');
  }

  async create(createPackageDto: CreatePackageDto): Promise<Package> {
    try {
      const pkg = this.packageRepository.create(createPackageDto);
      const savedPackage = await this.packageRepository.save(pkg);
      this.logger.info(`Package created: ${savedPackage.id}`);
      return savedPackage;
    } catch (error) {
      this.logger.error('Failed to create package', error);
      throw new BadRequestException('Failed to create package');
    }
  }

  async findAllActive(): Promise<Package[]> {
    return this.packageRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findHomePagePackages(limit: number = 3): Promise<Package[]> {
    return this.packageRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async findOne(id: string): Promise<Package> {
    const pkg = await this.packageRepository.findOne({
      where: { id, isActive: true },
    });
    if (!pkg) {
      throw new NotFoundException('Package not found');
    }
    return pkg;
  }

  async update(id: string, updatePackageDto: UpdatePackageDto): Promise<Package> {
    const pkg = await this.findOne(id);
    const updatedPackage = this.packageRepository.merge(pkg, updatePackageDto);
    const savedPackage = await this.packageRepository.save(updatedPackage);
    this.logger.info(`Package updated: ${id}`);
    return savedPackage;
  }

  async remove(id: string): Promise<void> {
    const pkg = await this.findOne(id);
    pkg.isActive = false;
    await this.packageRepository.save(pkg);
    this.logger.info(`Package soft deleted: ${id}`);
  }
}