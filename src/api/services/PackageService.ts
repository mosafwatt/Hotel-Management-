import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In } from 'typeorm';
import { Package } from '../models/Package.entity';
import { Building } from '../models/Building.entity';
import { Facility } from '../models/Facilities.entity';
import { CreatePackageDto } from '../controllers/Packages/requests/CreatePackageDto';
import { UpdatePackageDto } from '../controllers/Packages/requests/UpdatePackageDto';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';
import { ImageHelper } from '../../common/helpers/image.helper';

@Injectable()
export class PackageService {
  private logger: Logger;

  constructor(
    @InjectRepository(Package) private packageRepository: Repository<Package>,
    @InjectRepository(Building) private buildingRepository: Repository<Building>,
    @InjectRepository(Facility) private facilityRepository: Repository<Facility>,
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider
  ) {
    this.logger = new Logger('PackageService');
  }

  // ============ CRUD Operations ============
  async create(createPackageDto: CreatePackageDto): Promise<Package> {
    const building = await this.validateBuilding(createPackageDto.buildingType);
    const folder = createPackageDto.buildingType
      ? `packages/${createPackageDto.buildingType}`
      : 'packages';
    const image = await ImageHelper.uploadIfNeeded(
      createPackageDto.image,
      folder,
      this.digitalOceanSpacesProvider
    );

    const packageData = this.preparePackageData(createPackageDto, image, building);
    const pkg = this.packageRepository.create(packageData);
    const savedPackage = await this.packageRepository.save(pkg);

    this.logger.info(`Package created: ${savedPackage.descriptionEn}`);
    return savedPackage;
  }

  async update(id: string, updatePackageDto: UpdatePackageDto): Promise<Package> {
    const pkg = await this.findOne(id);
    const { image, ...updateData } = updatePackageDto;

    if (image) {
      pkg.image = await ImageHelper.replaceImage(
        pkg.image,
        image,
        'packages',
        this.digitalOceanSpacesProvider
      );
    }

    const updatedPackage = this.packageRepository.merge(pkg, updateData);
    const savedPackage = await this.packageRepository.save(updatedPackage);

    this.logger.info(`Package updated: ${id}`);
    return savedPackage;
  }

  async remove(id: string): Promise<void> {
    const pkg = await this.findOne(id);
    await ImageHelper.deleteIfExists(pkg.image, this.digitalOceanSpacesProvider);
    pkg.isActive = false;
    await this.packageRepository.save(pkg);
    this.logger.info(`Package soft deleted: ${id}`);
  }

  // ============ Query Operations ============
  async findOne(id: string): Promise<Package> {
    const pkg = await this.packageRepository.findOne({
      where: { id, isActive: true },
      relations: ['building', 'facilities']
    });

    if (!pkg) {
      throw new NotFoundException('Package not found');
    }

    return pkg;
  }

  async findAllActive(buildingType?: string): Promise<Package[]> {
    const whereCondition: any = { isActive: true };
    if (buildingType) {
      whereCondition.buildingType = buildingType;
    }

    return this.packageRepository.find({
      where: whereCondition,
      relations: ['building', 'facilities'],
      order: { createdAt: 'DESC' }
    });
  }

  async findHomePagePackages(limit: number = 3): Promise<Package[]> {
    return this.packageRepository.find({
      where: { isActive: true },
      relations: ['building', 'facilities'],
      order: { createdAt: 'DESC' },
      take: limit
    });
  }

  async searchByName(name: string, lang: string = 'en'): Promise<Package[]> {
    const whereCondition = lang === 'ar'
      ? { nameAr: ILike(`%${name}%`), isActive: true }
      : { nameEn: ILike(`%${name}%`), isActive: true };

    return this.packageRepository.find({
      where: whereCondition,
      relations: ['building', 'facilities']
    });
  }

  async getPackagesByBuilding(buildingType: string): Promise<Package[]> {
    return this.packageRepository.find({
      where: { buildingType, isActive: true },
      relations: ['facilities'],
      order: { createdAt: 'DESC' }
    });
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

  // ============ Badge & Stats Operations ============
  async getPackagesByBadge(badge: string): Promise<Package[]> {
    return this.packageRepository.find({
      where: { badge, isActive: true },
      order: { createdAt: 'DESC' }
    });
  }

  async getPackageStats() {
    const packages = await this.findAllActive();
    const badges: { [badge: string]: number } = {};

    packages.forEach(pkg => {
      if (pkg.badge) {
        badges[pkg.badge] = (badges[pkg.badge] || 0) + 1;
      }
    });

    return {
      totalPackages: packages.length,
      activePackages: packages.length,
      packagesByBadge: badges
    };
  }

  // ============ Bulk Operations ============
  async bulkUpdatePackages(ids: string[], updateData: Partial<UpdatePackageDto>): Promise<Package[]> {
    const packages = await this.packageRepository.findByIds(ids);

    if (packages.length !== ids.length) {
      throw new NotFoundException('Some packages not found');
    }

    const updatedPackages = packages.map(pkg => this.packageRepository.merge(pkg, updateData));
    const savedPackages = await this.packageRepository.save(updatedPackages);

    this.logger.info(`Bulk updated ${savedPackages.length} packages`);
    return savedPackages;
  }

  async duplicatePackage(id: string): Promise<Package> {
    const originalPackage = await this.findOne(id);

    const duplicatedPackage = this.packageRepository.create({
      ...originalPackage,
      id: undefined,
      descriptionEn: `${originalPackage.descriptionEn} (Copy)`,
      descriptionAr: `${originalPackage.descriptionAr} (نسخة)`,
      createdAt: undefined,
      updatedAt: undefined
    });

    const savedPackage = await this.packageRepository.save(duplicatedPackage);
    this.logger.info(`Package duplicated: ${id} -> ${savedPackage.id}`);

    return savedPackage;
  }

  // ============ Private Helper Methods ============
  private async validateBuilding(buildingType?: string): Promise<Building | null> {
    if (!buildingType) return null;

    const building = await this.buildingRepository.findOne({
      where: { type: buildingType, isActive: true }
    });

    if (!building) {
      throw new BadRequestException(`Building with type "${buildingType}" not found`);
    }

    return building;
  }

  private preparePackageData(createPackageDto: CreatePackageDto, image: string | undefined, building: Building | null) {
    return {
      buildingType: createPackageDto.buildingType,
      nameEn: createPackageDto.nameEn,
      nameAr: createPackageDto.nameAr,
      BedType: createPackageDto.bedType,
      descriptionEn: createPackageDto.descriptionEn,
      descriptionAr: createPackageDto.descriptionAr,
      priceSar: createPackageDto.priceSar,
      priceUsd: createPackageDto.priceUsd,
      currencySarAr: createPackageDto.currencySarAr || 'ر.س',
      currencySarEn: createPackageDto.currencySarEn || 'SAR',
      currencyUSDAr: createPackageDto.currencyUSDAr || 'دولار',
      currencyUSDEn: createPackageDto.currencyUSDEn || 'USD',
      image,
      badge: createPackageDto.badge,
      offerKindEn: createPackageDto.offerKindEn,
      offerKindAr: createPackageDto.offerKindAr,
      packagesEn: createPackageDto.packagesEn,
      packagesAr: createPackageDto.packagesAr,
      durationMonths: createPackageDto.durationMonths,
      building
    };
  }
}