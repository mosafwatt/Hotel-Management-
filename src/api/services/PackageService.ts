import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In, MoreThan, LessThan } from 'typeorm';
import { Package } from '../models/Package.entity';
import { Building } from '../models/Building.entity';
import { Facility } from '../models/Facilities.entity';
import { Rooms } from '../models/Room.entity';
import { Booking } from '../models/Booking.entity';
import { CreatePackageDto } from '../controllers/Packages/requests/CreatePackageDto';
import { UpdatePackageDto } from '../controllers/Packages/requests/UpdatePackageDto';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';
import { ImageHelper } from '../../common/helpers/image.helper';
import { PackageMonthCalendarItem } from '../controllers/Packages/responses/PackageMonthCalendarResponse';
import { DateHelper } from '../../common/helpers/date.helper';

@Injectable()
export class PackageService {
  private logger: Logger;

  constructor(
    @InjectRepository(Package) private packageRepository: Repository<Package>,
    @InjectRepository(Building) private buildingRepository: Repository<Building>,
    @InjectRepository(Facility) private facilityRepository: Repository<Facility>,
    @InjectRepository(Rooms) private roomRepository: Repository<Rooms>,
    @InjectRepository(Booking) private bookingRepository: Repository<Booking>,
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

  // ============ Calendar Operations ============
  async getPackageCalendarForNext12Months(
    packageId: string,
    lang: string = 'en',
    currency: string = 'SAR'
  ): Promise<PackageMonthCalendarItem[]> {
    const pkg = await this.findOne(packageId);

    // Generate next 12 months starting from current month
    const months = this.generateNext12Months();
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth(); // 0-indexed

    const monthsData: PackageMonthCalendarItem[] = [];

    // Define month names for localization
    const MONTH_NAMES_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTH_NAMES_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

    // Get active bookings for this package in the next 12 months
    const yearEnd = new Date(currentYear + 1, currentMonth, 31, 23, 59, 59, 999);
    const packageBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoin('booking.packages', 'package')
      .where('package.id = :packageId', { packageId })
      .andWhere('booking.status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('booking.checkInDate < :yearEnd', { yearEnd })
      .andWhere('booking.checkOutDate > :currentDate', { currentDate })
      .orderBy('booking.checkInDate', 'ASC')
      .getMany();

    // Process each month
    for (let i = 0; i < 12; i++) {
      const totalMonth = currentMonth + i;
      const year = currentYear + Math.floor(totalMonth / 12);
      const monthNumber = (totalMonth % 12) + 1; // 1-indexed month
      const monthStr = `${year}-${monthNumber.toString().padStart(2, '0')}`;

      // Get month boundaries
      const monthStart = DateHelper.getMonthStart(year, monthNumber);
      const monthEnd = DateHelper.getMonthEnd(year, monthNumber);

      // Get bookings for this specific month
      const monthBookings = packageBookings.filter(b =>
        b.checkInDate < monthEnd && b.checkOutDate > monthStart
      );

      // Calculate available rooms count for this month
      const roomsCount = await this.calculateAvailableRoomsForMonth(
        pkg,
        monthStart,
        monthEnd,
        monthBookings,
        currency
      );

      // Get localized month name
      const monthNames = lang === 'ar' ? MONTH_NAMES_AR : MONTH_NAMES_EN;
      const monthIndex = monthNumber - 1;

      monthsData.push(new PackageMonthCalendarItem(
        monthStr,
        i, // monthIndex (0-11)
        monthNames[monthIndex],
        year,
        roomsCount
      ));
    }

    return monthsData;
  }

  private async calculateAvailableRoomsForMonth(
    pkg: Package,
    monthStart: Date,
    monthEnd: Date,
    monthBookings: Booking[],
    currency: string
  ): Promise<number> {
    // First check if package is generally available
    if (!pkg.isActive) {
      return 0;
    }

    // Get all rooms that match package criteria
    const matchingRooms = await this.getMatchingRoomsForPackage(pkg, monthStart, monthEnd, currency);

    if (matchingRooms.length === 0) {
      return 0;
    }

    // Check each room's availability for the month
    const availableRooms = await this.checkRoomsAvailability(
      matchingRooms,
      monthStart,
      monthEnd,
      monthBookings
    );

    return availableRooms.length;
  }

  private async getMatchingRoomsForPackage(
    pkg: Package,
    monthStart: Date,
    monthEnd: Date,
    currency: string
  ): Promise<Rooms[]> {
    const whereCondition: any = {
      isActive: true,
      isAvailable: true,
      buildingType: pkg.buildingType
    };

    // Add bed type filter if specified in package
    if (pkg.bedType) {
      whereCondition.bedType = pkg.bedType;
    }

    // Get rooms with the right price range based on currency
    // (Assuming package price should be comparable to room price)
    const priceField = currency === 'SAR' ? 'priceSar' : 'priceUsd';
    const packagePrice = currency === 'SAR' ? pkg.priceSar : pkg.priceUsd;

    return this.roomRepository.find({
      where: whereCondition,
      relations: ['facilities', 'building']
    }).then(rooms =>
      rooms.filter(room => {
        // Optional: Add price range logic if needed
        // const roomPrice = room[priceField];
        // return roomPrice <= packagePrice * 1.2 && roomPrice >= packagePrice * 0.8;
        return true;
      })
    );
  }

  private async checkRoomsAvailability(
    rooms: Rooms[],
    monthStart: Date,
    monthEnd: Date,
    packageBookings: Booking[]
  ): Promise<Rooms[]> {
    const availableRooms: Rooms[] = [];

    for (const room of rooms) {
      // Check if room has existing bookings that conflict
      const roomBookings = await this.bookingRepository.find({
        where: {
          roomId: room.id,
          status: In(['pending', 'confirmed', 'checked_in']),
          checkInDate: LessThan(monthEnd),
          checkOutDate: MoreThan(monthStart)
        }
      });

      // Check if room is fully booked for any day in the month
      const isAvailable = this.isRoomAvailableForMonth(room, monthStart, monthEnd, roomBookings);

      if (isAvailable) {
        availableRooms.push(room);
      }
    }

    return availableRooms;
  }

  private isRoomAvailableForMonth(
    room: Rooms,
    monthStart: Date,
    monthEnd: Date,
    roomBookings: Booking[]
  ): boolean {
    if (!room.isAvailable || room.roomCount === 0) {
      return false;
    }

    // For each day in the month, check if room is available
    const currentDate = new Date(monthStart);
    while (currentDate < monthEnd) {
      const dailyBookings = roomBookings.filter(b =>
        b.checkInDate <= currentDate && b.checkOutDate > currentDate
      );

      // If all rooms of this type are booked for this day
      if (dailyBookings.length >= room.roomCount) {
        return false;
      }

      // Move to next day
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return true;
  }

  private generateNext12Months(): Date[] {
    const months: Date[] = [];
    const currentDate = new Date();

    for (let i = 0; i < 12; i++) {
      const month = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      months.push(month);
    }

    return months;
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
      bedType: createPackageDto.bedType,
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