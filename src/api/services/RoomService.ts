import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, ILike } from 'typeorm';
import { Rooms } from '../models/Room.entity';
import { Building } from '../models/Building.entity';
import { CreateRoomDto } from '../controllers/Rooms/requests/CreateRoomDto';
import { UpdateRoomDto } from '../controllers/Rooms/requests/UpdateRoomDto';
import { RoomSearchDto, Availability } from '../controllers/Rooms/requests/RoomSearchDto';
import { BuildingSearchDto, BuildingType } from '../controllers/Buildings/requests/BuildingSearchDto';
import { RecommendedRoomsDto } from '../controllers/Rooms/requests/RecommendedRoomsDto';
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
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
  ) {
    this.logger = new Logger('RoomService');
  }

  async create(createRoomDto: CreateRoomDto): Promise<Rooms> {
    try {
      const { image, ...roomData } = createRoomDto;

      // Check if building exists
      const building = await this.buildingRepository.findOne({
        where: { type: roomData.buildingType, isActive: true }
      });

      if (!building) {
        throw new BadRequestException('Building not found');
      }

      // Upload image to DigitalOcean Spaces
      let mainImage = '';
      if (image) {
        mainImage = await this.digitalOceanSpacesProvider.uploadBase64Image(image, 'rooms');
      }

      const room = this.roomRepository.create({
        ...roomData,
        mainImage,
      });

      const savedRoom = await this.roomRepository.save(room);
      this.logger.info(`Room created: ${savedRoom.id}`);
      return savedRoom;
    } catch (error) {
      this.logger.error('Failed to create room', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('Failed to create room');
    }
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

  async searchRooms(searchDto: RoomSearchDto): Promise<Rooms[]> {
    const {
      building,
      availability,
      guests,
      roomType,
      season,
      roomCount,
      search
    } = searchDto;

    const query = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.building', 'building')
      .where('room.isActive = :isActive', { isActive: true });

    // Apply filters
    if (building) {
      query.andWhere('room.buildingType = :building', { building });
    }

    if (availability) {
      const isAvailable = availability === Availability.AVAILABLE;
      query.andWhere('room.isAvailable = :isAvailable', { isAvailable });
    }

    if (guests) {
      query.andWhere('room.maxGuests >= :guests', { guests });
    }

    if (roomType) {
      query.andWhere('room.roomType = :roomType', { roomType });
    }

    if (season) {
      query.andWhere('room.season = :season', { season });
    }

    if (roomCount) {
      query.andWhere('room.roomCount >= :roomCount', { roomCount });
    }

    // Search by name
    if (search) {
      query.andWhere('(room.nameEn ILIKE :search OR room.nameAr ILIKE :search)', {
        search: `%${search}%`
      });
    }

    query.orderBy('room.createdAt', 'DESC');

    return query.getMany();
  }

  async findOne(id: string): Promise<Rooms> {
    const room = await this.roomRepository.findOne({
      where: { id, isActive: true },
      relations: ['building'],
    });
    if (!room) {
      throw new NotFoundException('Room not found');
    }
    return room;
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

  async getBuildingAvailability(building: BuildingType, checkinDate?: string, checkoutDate?: string): Promise<{
    totalRooms: number;
    availableRooms: number;
    bookedRooms: number;
  }> {
    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData || !buildingData.rooms) {
      return { totalRooms: 0, availableRooms: 0, bookedRooms: 0 };
    }

    const totalRooms = buildingData.rooms.length;

    // Mock availability logic - in real app, check against bookings
    let availableRooms = buildingData.rooms.filter(room => room.isAvailable).length;

    // Simulate date-based availability (mock logic)
    if (checkinDate && checkoutDate) {
      // In real implementation, check booking conflicts
      availableRooms = Math.max(0, availableRooms - 2); // Mock reduction
    }

    return {
      totalRooms,
      availableRooms,
      bookedRooms: totalRooms - availableRooms
    };
  }
}