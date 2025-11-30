import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Package } from '../models/Package.entity';
import { CreatePackageDto } from '../controllers/Packages/requests/CreatePackageDto';
import { UpdatePackageDto } from '../controllers/Packages/requests/UpdatePackageDto';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';

@Injectable()
export class PackageService {
  private logger: Logger;

  constructor(
    @InjectRepository(Package)
    private packageRepository: Repository<Package>,
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
  ) {
    this.logger = new Logger('PackageService');
  }

  async create(createPackageDto: CreatePackageDto): Promise<Package> {
    try {
      const { image, ...packageData } = createPackageDto;

      // Upload image to DigitalOcean Spaces
      let packageImage = '';
      if (image) {
        packageImage = await this.digitalOceanSpacesProvider.uploadBase64Image(image, 'packages');
      }

      const pkg = this.packageRepository.create({
        ...packageData,
        image: packageImage,
      });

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
    const { image, ...updateData } = updatePackageDto;

    // If new image provided, upload and delete old image
    if (image) {
      const oldImage = pkg.image;

      // Upload new image
      const newImage = await this.digitalOceanSpacesProvider.uploadBase64Image(image, 'packages');

      // Delete old image if it exists and is from DigitalOcean Spaces
      if (oldImage && oldImage.includes('digitaloceanspaces.com')) {
        await this.digitalOceanSpacesProvider.deleteImage(oldImage);
      }

      pkg.image = newImage;
    }

    // Update other fields
    const updatedPackage = this.packageRepository.merge(pkg, updateData);
    const savedPackage = await this.packageRepository.save(updatedPackage);

    this.logger.info(`Package updated: ${id}`);
    return savedPackage;
  }

  async remove(id: string): Promise<void> {
    const pkg = await this.findOne(id);

    // Delete associated image
    if (pkg.image && pkg.image.includes('digitaloceanspaces.com')) {
      await this.digitalOceanSpacesProvider.deleteImage(pkg.image);
    }

    pkg.isActive = false;
    await this.packageRepository.save(pkg);
    this.logger.info(`Package soft deleted: ${id}`);
  }

  async searchPackages(searchTerm?: string, limit: number = 10): Promise<Package[]> {
    const query = this.packageRepository.createQueryBuilder('package')
      .where('package.isActive = :isActive', { isActive: true });

    if (searchTerm) {
      query.andWhere('(package.descriptionEn ILIKE :search OR package.descriptionAr ILIKE :search)', {
        search: `%${searchTerm}%`
      });
    }

    query.orderBy('package.createdAt', 'DESC').take(limit);

    return query.getMany();
  }

  async getPackagesByBadge(badge: string): Promise<Package[]> {
    return this.packageRepository.find({
      where: { badge, isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async getPackageStats(): Promise<{
    totalPackages: number;
    activePackages: number;
    packagesByBadge: { [badge: string]: number };
  }> {
    const packages = await this.findAllActive();
    const badges: { [badge: string]: number } = {};

    packages.forEach(pkg => {
      if (pkg.badge) {
        badges[pkg.badge] = (badges[pkg.badge] || 0) + 1;
      }
    });

    return {
      totalPackages: packages.length,
      activePackages: packages.length, // All are active
      packagesByBadge: badges,
    };
  }

  async bulkUpdatePackages(ids: string[], updateData: Partial<UpdatePackageDto>): Promise<Package[]> {
    const packages = await this.packageRepository.findByIds(ids);

    if (packages.length !== ids.length) {
      throw new NotFoundException('Some packages not found');
    }

    const updatedPackages = packages.map(pkg => {
      return this.packageRepository.merge(pkg, updateData);
    });

    const savedPackages = await this.packageRepository.save(updatedPackages);
    this.logger.info(`Bulk updated ${savedPackages.length} packages`);

    return savedPackages;
  }

  async duplicatePackage(id: string): Promise<Package> {
    const originalPackage = await this.findOne(id);

    const duplicatedPackage = this.packageRepository.create({
      ...originalPackage,
      id: undefined, // Let DB generate new ID
      descriptionEn: `${originalPackage.descriptionEn} (Copy)`,
      descriptionAr: `${originalPackage.descriptionAr} (نسخة)`,
      createdAt: undefined,
      updatedAt: undefined,
    });

    const savedPackage = await this.packageRepository.save(duplicatedPackage);
    this.logger.info(`Package duplicated: ${id} -> ${savedPackage.id}`);

    return savedPackage;
  }
}