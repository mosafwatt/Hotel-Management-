import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, In } from 'typeorm';
import { Rooms } from '../models/Room.entity';
import { Building } from '../models/Building.entity';
import { BuildingType } from '../controllers/Buildings/requests/BuildingSearchDto';
import { Facility } from '../models/Facilities.entity';
import { Booking } from '../models/Booking.entity';
import { CreateRoomDto } from '../controllers/Rooms/requests/CreateRoomDto';
import { UpdateRoomDto } from '../controllers/Rooms/requests/UpdateRoomDto';
import { RoomSearchDto } from '../controllers/Rooms/requests/RoomSearchDto';
import { RecommendedRoomsDto } from '../controllers/Rooms/requests/RecommendedRoomsDto';
import { BuildingSearchDto } from '../controllers/Buildings/requests/BuildingSearchDto';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';

@Injectable()
export class RoomService {
  private logger: Logger;

constructor(
  @InjectRepository(Rooms)
  private roomRepository: Repository<Rooms>,

  @InjectRepository(Building)
  private buildingRepository: Repository<Building>,

  @InjectRepository(Booking)
  private bookingRepository: Repository<Booking>,

  @InjectRepository(Facility)
  private facilityRepository: Repository<Facility>,

  private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
) {
  this.logger = new Logger('RoomService');
}


async create(createRoomDto: CreateRoomDto): Promise<Rooms> {
  // Check if building exists
  const building = await this.buildingRepository.findOne({
    where: { type: createRoomDto.buildingType, isActive: true }
  });

  if (!building) {
    throw new BadRequestException(`Building with type "${createRoomDto.buildingType}" not found`);
  }

  // Debug logging
  this.logger.debug(`Received image data: ${createRoomDto.image ? createRoomDto.image.substring(0, 100) : 'No image'}`);
  this.logger.debug(`Image starts with 'data:': ${createRoomDto.image?.startsWith('data:')}`);
  this.logger.debug(`Image length: ${createRoomDto.image?.length}`);

  // Handle image upload - uploadBase64Image returns string URL directly
  let mainImage = createRoomDto.image;
  if (createRoomDto.image && createRoomDto.image.startsWith('data:')) {
    try {
      mainImage = await this.digitalOceanSpacesProvider.uploadBase64Image(
        createRoomDto.image,
        `rooms/${createRoomDto.buildingType}`
      );
      this.logger.info(`Image uploaded successfully: ${mainImage}`);
    } catch (error) {
      this.logger.error('Failed to upload image:', error);
      // Fall back to original image if upload fails
      mainImage = createRoomDto.image;
    }
  }

  // Create room object with only Room entity properties
  const roomData = {
    nameEn: createRoomDto.nameEn,
    nameAr: createRoomDto.nameAr,
    buildingType: createRoomDto.buildingType,
      roomType: createRoomDto.roomType as any,
      bedType: createRoomDto.bedType as any,
    maxGuests: createRoomDto.maxGuests,
    roomCount: createRoomDto.roomCount,
    isAvailable: createRoomDto.isAvailable,
    season: createRoomDto.season,
    priceSar: createRoomDto.priceSar,
    priceUsd: createRoomDto.priceUsd,
    currencySarAr: createRoomDto.currencySarAr || 'ر.س',
    currencySarEn: createRoomDto.currencySarEn || 'SAR',
    currencyUSDAr: createRoomDto.currencyUSDAr || 'دولار',
    currencyUSDEn: createRoomDto.currencyUSDEn || 'USD',
    mainImage: mainImage,
    showDosh: createRoomDto.showDosh || false,
    showScreen: createRoomDto.showScreen || false,
    showWifi: createRoomDto.showWifi || false,
    building: building,
  };

  const room = this.roomRepository.create(roomData);

  const savedRoom = await this.roomRepository.save(room);
  this.logger.info(`Room created: ${savedRoom.nameEn}`);
  return savedRoom;
}

  async searchRooms(searchDto: RoomSearchDto): Promise<Rooms[]> {
    const queryBuilder = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.building', 'building')
      .leftJoinAndSelect('room.facilities', 'facilities')
      .where('room.is_active = :isActive', { isActive: true });

    // Apply filters
    if (searchDto.building) {
      queryBuilder.andWhere('room.building_type = :building', { building: searchDto.building });
    }

    if (searchDto.availability === 'available') {
      queryBuilder.andWhere('room.is_available = :available', { available: true });
    } else if (searchDto.availability === 'unavailable') {
      queryBuilder.andWhere('room.is_available = :available', { available: false });
    }

    if (searchDto.guests) {
      queryBuilder.andWhere('room.max_guests >= :guests', { guests: searchDto.guests });
    }

    if (searchDto.roomType) {
      queryBuilder.andWhere('room.room_type = :roomType', { roomType: searchDto.roomType });
    }

    if (searchDto.bedType) {
      queryBuilder.andWhere('room.bed_type = :bedType', { bedType: searchDto.bedType });
    }

    if (searchDto.season) {
      queryBuilder.andWhere('room.season = :season', { season: searchDto.season });
    }

    if (searchDto.roomCount) {
      queryBuilder.andWhere('room.room_count >= :roomCount', { roomCount: searchDto.roomCount });
    }

    if (searchDto.search) {
      queryBuilder.andWhere('(room.name_en ILIKE :search OR room.name_ar ILIKE :search)', {
        search: `%${searchDto.search}%`
      });
    }

    // Check availability for month-based booking
    if (searchDto.checkinMonth && searchDto.checkoutMonth) {
      const checkinDate = new Date(searchDto.checkinMonth);
      const checkoutDate = new Date(searchDto.checkoutMonth);

      // Check if room is available for the entire duration
      // This would require checking against existing bookings
      // For now, we'll just return all available rooms
      queryBuilder.andWhere('room.is_available = :available', { available: true });
    }

    // Filter by facilities
    if (searchDto.facilityIds && searchDto.facilityIds.length > 0) {
      queryBuilder.innerJoin('room.facilities', 'roomFacilities')
        .andWhere('roomFacilities.id IN (:...facilityIds)', { facilityIds: searchDto.facilityIds })
        .groupBy('room.id')
        .having('COUNT(DISTINCT roomFacilities.id) = :count', { count: searchDto.facilityIds.length });
    }

    return queryBuilder.getMany();
  }

  async findOne(id: string): Promise<Rooms> {
    const room = await this.roomRepository.findOne({
      where: { id, isActive: true },
      relations: ['building', 'facilities']
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room;
  }

  async getRoomsByBuilding(buildingType: string): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: {
        buildingType,
        isActive: true,
        isAvailable: true
      },
      relations: ['facilities'],
      order: { createdAt: 'DESC' }
    });
  }

  async searchByName(name: string, lang: string = 'en'): Promise<Rooms[]> {
    const whereCondition = lang === 'ar'
      ? { nameAr: ILike(`%${name}%`), isActive: true }
      : { nameEn: ILike(`%${name}%`), isActive: true };

    return this.roomRepository.find({
      where: whereCondition,
      relations: ['building', 'facilities']
    });
  }

  async getFilterOptions(): Promise<{
    buildings: { value: string; labelEn: string; labelAr: string }[];
    roomTypes: { value: string; labelEn: string; labelAr: string }[];
    bedTypes: { value: string; labelEn: string; labelAr: string }[];
    seasons: { value: string; labelEn: string; labelAr: string }[];
  }> {
    // Get unique building types from active rooms
    const buildingTypes = await this.roomRepository
      .createQueryBuilder('room')
      .select('DISTINCT room.building_type', 'value')
      .where('room.is_active = :isActive', { isActive: true })
      .getRawMany();

    const buildings = await Promise.all(
      buildingTypes.map(async (bt) => {
        const building = await this.buildingRepository.findOne({
          where: { type: bt.value, isActive: true }
        });
        return {
          value: bt.value,
          labelEn: building?.nameEn || bt.value,
          labelAr: building?.nameAr || bt.value,
        };
      })
    );

    // Get unique room types
    const roomTypes = await this.roomRepository
      .createQueryBuilder('room')
      .select('DISTINCT room.room_type', 'value')
      .where('room.is_active = :isActive', { isActive: true })
      .getRawMany();

    // Get unique bed types
    const bedTypes = await this.roomRepository
      .createQueryBuilder('room')
      .select('DISTINCT room.bed_type', 'value')
      .where('room.is_active = :isActive', { isActive: true })
      .getRawMany();

    // Get unique seasons
    const seasons = await this.roomRepository
      .createQueryBuilder('room')
      .select('DISTINCT room.season', 'value')
      .where('room.is_active = :isActive', { isActive: true })
      .getRawMany();

    return {
      buildings,
      roomTypes: roomTypes.map(rt => ({
        value: rt.value,
        labelEn: rt.value.charAt(0).toUpperCase() + rt.value.slice(1),
        labelAr: rt.value,
      })),
      bedTypes: bedTypes.map(bt => ({
        value: bt.value,
        labelEn: bt.value.charAt(0).toUpperCase() + bt.value.slice(1),
        labelAr: bt.value,
      })),
      seasons: seasons.map(s => ({
        value: s.value,
        labelEn: s.value.charAt(0).toUpperCase() + s.value.slice(1),
        labelAr: s.value,
      })),
    };
  }

  async findAllActive(): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { isActive: true },
      relations: ['building'],
      order: { createdAt: 'DESC' },
    });
  }

  async findSignatureApartments(limit: number = 3): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { isActive: true },
      relations: ['building'],
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async update(id: string, updateRoomDto: UpdateRoomDto): Promise<Rooms> {
    const room = await this.findOne(id);
    const { image, ...updateData } = updateRoomDto;

    // If building type is being updated, validate it exists
    if (updateData.buildingType && updateData.buildingType !== room.buildingType) {
      const building = await this.buildingRepository.findOne({
        where: { type: updateData.buildingType, isActive: true }
      });

      if (!building) {
        throw new BadRequestException('Building not found');
      }
    }

    // If new image provided, upload and delete old image
    if (image) {
      const oldImage = room.mainImage;

      // Upload new image
      const newImage = await this.digitalOceanSpacesProvider.uploadBase64Image(image, 'rooms');

      // Delete old image if it exists and is from DigitalOcean Spaces
      if (oldImage && oldImage.includes('digitaloceanspaces.com')) {
        await this.digitalOceanSpacesProvider.deleteImage(oldImage);
      }

      room.mainImage = newImage;
    }

    // Update other fields
    const updatedRoom = this.roomRepository.merge(room, updateData);
    const savedRoom = await this.roomRepository.save(updatedRoom);

    this.logger.info(`Room updated: ${id}`);
    return savedRoom;
  }

  async remove(id: string): Promise<void> {
    const room = await this.findOne(id);

    // Delete associated image
    if (room.mainImage && room.mainImage.includes('digitaloceanspaces.com')) {
      await this.digitalOceanSpacesProvider.deleteImage(room.mainImage);
    }

    room.isActive = false;
    await this.roomRepository.save(room);
    this.logger.info(`Room soft deleted: ${id}`);
  }

  async getRecommendedRooms(recommendedDto: RecommendedRoomsDto): Promise<Rooms[]> {
    const { roomId, limit = 4, building, roomType } = recommendedDto;

    let baseRoom: Rooms | null = null;
    let query = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.building', 'building')
      .where('room.isActive = :isActive', { isActive: true })
      .andWhere('room.isAvailable = :isAvailable', { isAvailable: true });

    // If roomId is provided, get that room's details for similarity matching
    if (roomId) {
      baseRoom = await this.roomRepository.findOne({
        where: { id: roomId, isActive: true },
        relations: ['building']
      });

      if (!baseRoom) {
        throw new NotFoundException('Room not found');
      }

      // Exclude the current room from recommendations
      query.andWhere('room.id != :roomId', { roomId });

      // Build similarity criteria based on the base room
      const similarityConditions = this.buildSimilarityConditions(baseRoom);
      query.andWhere(similarityConditions);
    }

    // Apply additional filters if provided
    if (building) {
      query.andWhere('room.buildingType = :building', { building });
    }

    if (roomType) {
      query.andWhere('room.roomType = :roomType', { roomType });
    }

    // Order by similarity score (if base room provided) or by creation date
    if (baseRoom) {
      query = this.addSimilarityScoring(query, baseRoom);
    } else {
      query.orderBy('room.createdAt', 'DESC');
    }

    query.take(limit);

    return query.getMany();
  }

  private buildSimilarityConditions(baseRoom: Rooms): string {
    const conditions: string[] = [];

    // Similar building
    conditions.push(`room.buildingType = '${baseRoom.buildingType}'`);

    // Similar room type
    conditions.push(`room.roomType = '${baseRoom.roomType}'`);

    // Similar guest capacity (±1)
    conditions.push(`room.maxGuests BETWEEN ${baseRoom.maxGuests - 1} AND ${baseRoom.maxGuests + 1}`);

    // Similar amenities (at least 2 matching amenities)
    const amenityConditions: string[] = [];
    if (baseRoom.showScreen) amenityConditions.push('room.showScreen = true');
    if (baseRoom.showDosh) amenityConditions.push('room.showDosh = true');
    if (baseRoom.showWifi) amenityConditions.push('room.showWifi = true');

    if (amenityConditions.length > 0) {
      conditions.push(`(${amenityConditions.join(' OR ')})`);
    }

    // Similar price range (±20%)
    const priceSarMin = baseRoom.priceSar * 0.8;
    const priceSarMax = baseRoom.priceSar * 1.2;
    conditions.push(`room.priceSar BETWEEN ${priceSarMin} AND ${priceSarMax}`);

    return conditions.join(' OR ');
  }

  private addSimilarityScoring(query: any, baseRoom: Rooms): any {
    // Calculate similarity score based on multiple factors
    const scoreExpression = `
      (CASE WHEN room.buildingType = '${baseRoom.buildingType}' THEN 3 ELSE 0 END) +
      (CASE WHEN room.roomType = '${baseRoom.roomType}' THEN 2 ELSE 0 END) +
      (CASE WHEN room.maxGuests = ${baseRoom.maxGuests} THEN 2 ELSE 1 END) +
      (CASE WHEN room.showScreen = ${baseRoom.showScreen} THEN 1 ELSE 0 END) +
      (CASE WHEN room.showDosh = ${baseRoom.showDosh} THEN 1 ELSE 0 END) +
      (CASE WHEN room.showWifi = ${baseRoom.showWifi} THEN 1 ELSE 0 END) +
      (CASE WHEN ABS(room.priceSar - ${baseRoom.priceSar}) / ${baseRoom.priceSar} < 0.1 THEN 2
            WHEN ABS(room.priceSar - ${baseRoom.priceSar}) / ${baseRoom.priceSar} < 0.2 THEN 1
            ELSE 0 END)
    `;

    return query
      .addSelect(scoreExpression, 'similarity_score')
      .orderBy('similarity_score', 'DESC')
      .addOrderBy('room.createdAt', 'DESC');
  }

  async getRoomAmenities(roomId: string): Promise<{
    amenitiesEn: string[];
    amenitiesAr: string[];
  }> {
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true }
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const amenitiesEn: string[] = [];
    const amenitiesAr: string[] = [];

    if (room.showScreen) {
      amenitiesEn.push('TV Screen');
      amenitiesAr.push('شاشة تلفزيون');
    }
    if (room.showDosh) {
      amenitiesEn.push('Dosh Facility');
      amenitiesAr.push('مرافق دش');
    }
    if (room.showWifi) {
      amenitiesEn.push('WiFi');
      amenitiesAr.push('واي فاي');
    }

    // Add room type as amenity
    const roomTypeMap: { [key: string]: { en: string; ar: string } } = {
      'single': { en: 'Single Bed', ar: 'سرير مفرد' },
      'double': { en: 'Double Bed', ar: 'سرير مزدوج' },
      'twin': { en: 'Twin Beds', ar: 'سريران منفصلان' },
      'suite': { en: 'Suite', ar: 'جناح' }
    };

    if (roomTypeMap[room.roomType]) {
      amenitiesEn.push(roomTypeMap[room.roomType].en);
      amenitiesAr.push(roomTypeMap[room.roomType].ar);
    }

    return { amenitiesEn, amenitiesAr };
  }

  async getBuildings(): Promise<{ value: string; labelEn: string; labelAr: string }[]> {
    const buildings = await this.buildingRepository.find({
      where: { isActive: true }
    });

    return buildings.map(building => ({
      value: building.type,
      labelEn: building.nameEn,
      labelAr: building.nameAr,
    }));
  }

  async getRoomTypes(): Promise<{ value: string; labelEn: string; labelAr: string }[]> {
    return [
      { value: 'single', labelEn: 'Single', labelAr: 'مفرد' },
      { value: 'double', labelEn: 'Double', labelAr: 'دبل' },
      { value: 'twin', labelEn: 'Twin', labelAr: 'توأم' },
      { value: 'suite', labelEn: 'Suite', labelAr: 'جناح' }
    ];
  }

  async getSeasons(): Promise<{ value: string; labelEn: string; labelAr: string }[]> {
    return [
      { value: 'low', labelEn: 'Low Season', labelAr: 'موسم منخفض' },
      { value: 'medium', labelEn: 'Medium Season', labelAr: 'موسم متوسط' },
      { value: 'high', labelEn: 'High Season', labelAr: 'موسم مرتفع' }
    ];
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
}