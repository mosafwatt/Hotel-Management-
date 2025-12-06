
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Building } from '../models/Building.entity';
import { Rooms } from '../models/Room.entity';
import { BuildingSearchDto, CreateBuildingDto, UpdateBuildingDto, BuildingType } from '../controllers/Buildings/requests/BuildingSearchDto';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';

@Injectable()
export class BuildingService {
  private logger: Logger;

  constructor(
    @InjectRepository(Building)
    private buildingRepository: Repository<Building>,
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
  ) {
    this.logger = new Logger('BuildingService');
  }

  async create(createBuildingDto: CreateBuildingDto): Promise<Building> {
    try {
      const { image, ...buildingData } = createBuildingDto;

      // Upload image to DigitalOcean Spaces
      let imageUrl = '';
      if (image) {
        imageUrl = await this.digitalOceanSpacesProvider.uploadBase64Image(image, 'buildings');
      }

      const building = this.buildingRepository.create({
        ...buildingData,
        imageUrl,
      });

      const savedBuilding = await this.buildingRepository.save(building);
      this.logger.info(`Building created: ${savedBuilding.type}`);
      return savedBuilding;
    } catch (error) {
      this.logger.error('Failed to create building', error);
      throw new BadRequestException('Failed to create building');
    }
  }

  async findAll(): Promise<Building[]> {
    return this.buildingRepository.find({
      where: { isActive: true },
      relations: ['rooms'],
    });
  }

  async findOne(type: string): Promise<Building> {
    const building = await this.buildingRepository.findOne({
      where: { type, isActive: true },
      relations: ['rooms'],
    });

    if (!building) {
      throw new NotFoundException('Building not found');
    }

    return building;
  }

  async update(type: string, updateBuildingDto: UpdateBuildingDto): Promise<Building> {
    const building = await this.findOne(type);
    const { image, ...updateData } = updateBuildingDto;

    // If new image provided, upload and delete old image
    if (image) {
      const oldImage = building.imageUrl;

      // Upload new image
      const newImage = await this.digitalOceanSpacesProvider.uploadBase64Image(image, 'buildings');

      // Delete old image if it exists and is from DigitalOcean Spaces
      if (oldImage && oldImage.includes('digitaloceanspaces.com')) {
        await this.digitalOceanSpacesProvider.deleteImage(oldImage);
      }

      building.imageUrl = newImage;
    }

    // Update other fields
    const updatedBuilding = this.buildingRepository.merge(building, updateData);
    const savedBuilding = await this.buildingRepository.save(updatedBuilding);

    this.logger.info(`Building updated: ${type}`);
    return savedBuilding;
  }

  async remove(type: string): Promise<void> {
    const building = await this.findOne(type);

    // Delete associated image
    if (building.imageUrl && building.imageUrl.includes('digitaloceanspaces.com')) {
      await this.digitalOceanSpacesProvider.deleteImage(building.imageUrl);
    }

    building.isActive = false;
    await this.buildingRepository.save(building);
    this.logger.info(`Building soft deleted: ${type}`);
  }

  async getBuildingWithStats(type: string, persons?: number): Promise<any> {
    const building = await this.findOne(type);

    // Get rooms for this building
    const roomsQuery = this.roomRepository.createQueryBuilder('room')
      .where('room.buildingType = :type', { type })
      .andWhere('room.isActive = :isActive', { isActive: true });

    if (persons) {
      roomsQuery.andWhere('room.maxGuests >= :persons', { persons });
    }

    const rooms = await roomsQuery.getMany();

    // Calculate statistics
    const totalRooms = rooms.length;
    const availableRooms = rooms.filter(room => room.isAvailable).length;

    // Calculate average price
    const avgPriceSar = rooms.length > 0
      ? rooms.reduce((sum, room) => sum + Number(room.priceSar), 0) / rooms.length
      : 0;
    const avgPriceUsd = rooms.length > 0
      ? rooms.reduce((sum, room) => sum + Number(room.priceUsd), 0) / rooms.length
      : 0;

    return {
      ...building,
      priceSar: Math.round(avgPriceSar),
      priceUsd: Math.round(avgPriceUsd),
      totalRooms,
      availableRooms,
      rooms,
    };
  }

    async searchByBuilding(buildingSearchDto: BuildingSearchDto): Promise<any> {
      const { building, persons } = buildingSearchDto;

      // Get building with stats using BuildingService
      const buildingData = await this.buildingRepository.findOne({
        where: { type: building, isActive: true },
        relations: ['rooms']
      });

      if (!buildingData) {
        throw new NotFoundException('Building not found');
      }

      // Filter rooms by number of persons if provided
      let filteredRooms = buildingData.rooms || [];
      if (persons) {
        filteredRooms = filteredRooms.filter(room => room.maxGuests >= persons);
      }

      // Calculate average price for the building
      const avgPriceSar = filteredRooms.length > 0
        ? filteredRooms.reduce((sum, room) => sum + Number(room.priceSar), 0) / filteredRooms.length
        : 0;
      const avgPriceUsd = filteredRooms.length > 0
        ? filteredRooms.reduce((sum, room) => sum + Number(room.priceUsd), 0) / filteredRooms.length
        : 0;

      return {
        ...buildingData,
        priceSar: Math.round(avgPriceSar),
        priceUsd: Math.round(avgPriceUsd),
        totalRooms: buildingData.rooms ? buildingData.rooms.length : 0,
        availableRooms: persons ? filteredRooms.length : (buildingData.rooms ? buildingData.rooms.filter(room => room.isAvailable).length : 0),
        rooms: filteredRooms,
      };
    }


  async getBuildingAvailability(
    building: BuildingType,
    checkinDate?: string,
    checkoutDate?: string
  ): Promise<{
    totalRooms: number;
    availableRooms: number;
    bookedRooms: number;
  }> {
    try {
      const buildingData = await this.buildingRepository.findOne({
        where: { type: building, isActive: true },
        relations: ['rooms']
      });

      if (!buildingData || !buildingData.rooms || buildingData.rooms.length === 0) {
        return { totalRooms: 0, availableRooms: 0, bookedRooms: 0 };
      }

      const totalRooms = buildingData.rooms.length;
      const availableRooms = buildingData.rooms.filter(room => room.isAvailable).length;

      return {
        totalRooms,
        availableRooms,
        bookedRooms: totalRooms - availableRooms
      };
    } catch (error) {
      this.logger.error('Error in getBuildingAvailability:', error);
      return { totalRooms: 0, availableRooms: 0, bookedRooms: 0 };
    }
  }

  async initializeDefaultBuildings(): Promise<void> {
    const defaultBuildings = [
      {
        type: 'el_souq',
        nameEn: 'El Souq Building',
        nameAr: 'مبنى السوق',
        descriptionEn: 'Luxury accommodations in the heart of the traditional market area',
        descriptionAr: 'إقامة فاخرة في قلب منطقة السوق التقليدية',
        offerKindEn: 'Traditional Luxury',
        offerKindAr: 'رفاهية تقليدية',
        packagesEn: 'Premium room, daily cleaning, breakfast, WiFi, market access',
        packagesAr: 'غرفة فاخرة، تنظيف يومي، إفطار، وايفاي، دخول للسوق',
        badge: 'Popular',
        imageUrl: '/home/buildings/el_souq.png',
      },
      {
        type: 'garden',
        nameEn: 'Garden Building',
        nameAr: 'مبنى الحديقة',
        descriptionEn: 'Serene garden view rooms with modern amenities and peaceful atmosphere',
        descriptionAr: 'غرف مطلة على الحديقة مع وسائل راحة حديثة وجو هادئ',
        offerKindEn: 'Garden Retreat',
        offerKindAr: 'ملاذ الحديقة',
        packagesEn: 'Garden view room, cleaning service, breakfast, WiFi, garden access',
        packagesAr: 'غرفة مطلة على الحديقة، خدمة تنظيف، إفطار، وايفاي، دخول للحديقة',
        badge: 'Tranquil',
        imageUrl: '/home/buildings/garden.png',
      }
    ];

    for (const buildingData of defaultBuildings) {
      const existing = await this.buildingRepository.findOne({
        where: { type: buildingData.type }
      });

      if (!existing) {
        const building = this.buildingRepository.create(buildingData);
        await this.buildingRepository.save(building);
        this.logger.info(`Default building created: ${buildingData.type}`);
      }
    }
  }
}