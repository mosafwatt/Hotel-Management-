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
import { ImageHelper } from '../../common/helpers/image.helper';

@Injectable()
export class RoomService {
  private logger: Logger;

  constructor(
    @InjectRepository(Rooms) private roomRepository: Repository<Rooms>,
    @InjectRepository(Building) private buildingRepository: Repository<Building>,
    @InjectRepository(Booking) private bookingRepository: Repository<Booking>,
    @InjectRepository(Facility) private facilityRepository: Repository<Facility>,
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider
  ) {
    this.logger = new Logger('RoomService');
  }

  // ============ CRUD Operations ============
  async create(createRoomDto: CreateRoomDto): Promise<Rooms> {
    const building = await this.validateBuilding(createRoomDto.buildingType);
    const mainImage = await ImageHelper.uploadIfNeeded(
      createRoomDto.image,
      `rooms/${createRoomDto.buildingType}`,
      this.digitalOceanSpacesProvider
    );

    const roomData = this.prepareRoomData(createRoomDto, mainImage, building);
    const room = this.roomRepository.create(roomData);
    const savedRoom = await this.roomRepository.save(room);

    this.logger.info(`Room created: ${savedRoom.nameEn}`);
    return savedRoom;
  }

  async update(id: string, updateRoomDto: UpdateRoomDto): Promise<Rooms> {
    const room = await this.findOne(id);
    const { image, ...updateData } = updateRoomDto;

    if (updateData.buildingType && updateData.buildingType !== room.buildingType) {
      await this.validateBuilding(updateData.buildingType);
    }

    if (image) {
      room.mainImage = await ImageHelper.replaceImage(
        room.mainImage,
        image,
        'rooms',
        this.digitalOceanSpacesProvider
      );
    }

    const updatedRoom = this.roomRepository.merge(room, updateData);
    const savedRoom = await this.roomRepository.save(updatedRoom);

    this.logger.info(`Room updated: ${id}`);
    return savedRoom;
  }

  async remove(id: string): Promise<void> {
    const room = await this.findOne(id);
    await ImageHelper.deleteIfExists(room.mainImage, this.digitalOceanSpacesProvider);
    room.isActive = false;
    await this.roomRepository.save(room);
    this.logger.info(`Room soft deleted: ${id}`);
  }

  // ============ Query Operations ============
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

  async findAllActive(): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { isActive: true },
      relations: ['building'],
      order: { createdAt: 'DESC' }
    });
  }

  async findSignatureApartments(limit: number = 3): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { isActive: true },
      relations: ['building'],
      order: { createdAt: 'DESC' },
      take: limit
    });
  }
  
  async searchRooms(searchDto: RoomSearchDto): Promise<Rooms[]> {
    const queryBuilder = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.building', 'building')
      .leftJoinAndSelect('room.facilities', 'facilities')
      .where('room.is_active = :isActive', { isActive: true });

    this.applySearchFilters(queryBuilder, searchDto);
    return queryBuilder.getMany();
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

  async getRoomsByBuilding(buildingType: string): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { buildingType, isActive: true, isAvailable: true },
      relations: ['facilities'],
      order: { createdAt: 'DESC' }
    });
  }

  // ============ Recommendations ============
  async getRecommendedRooms(recommendedDto: RecommendedRoomsDto): Promise<Rooms[]> {
    const { roomId, limit = 4, building, roomType } = recommendedDto;

    let query = this.roomRepository.createQueryBuilder('room')
      .leftJoinAndSelect('room.building', 'building')
      .where('room.isActive = :isActive', { isActive: true })
      .andWhere('room.isAvailable = :isAvailable', { isAvailable: true });

    if (roomId) {
      const baseRoom = await this.findOne(roomId);
      query.andWhere('room.id != :roomId', { roomId });
      query.andWhere(this.buildSimilarityConditions(baseRoom));
      query = this.addSimilarityScoring(query, baseRoom);
    } else {
      query.orderBy('room.createdAt', 'DESC');
    }

    if (building) query.andWhere('room.buildingType = :building', { building });
    if (roomType) query.andWhere('room.roomType = :roomType', { roomType });

    query.take(limit);
    return query.getMany();
  }

  // ============ Filter Options ============
  async getFilterOptions() {
    const [buildingTypes, roomTypes, bedTypes, seasons] = await Promise.all([
      this.getDistinctValues('building_type'),
      this.getDistinctValues('room_type'),
      this.getDistinctValues('bed_type'),
      this.getDistinctValues('season')
    ]);

    const buildings = await this.enrichBuildingTypes(buildingTypes);

    return {
      buildings,
      roomTypes: this.capitalizeOptions(roomTypes),
      bedTypes: this.capitalizeOptions(bedTypes),
      seasons: this.capitalizeOptions(seasons)
    };
  }

  async getBuildings(): Promise<{ value: string; labelEn: string; labelAr: string }[]> {
    const buildings = await this.buildingRepository.find({ where: { isActive: true } });
    return buildings.map(b => ({
      value: b.type,
      labelEn: b.nameEn,
      labelAr: b.nameAr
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

  // ============ Amenities ============
  async getRoomAmenities(roomId: string): Promise<{ amenitiesEn: string[]; amenitiesAr: string[] }> {
    const room = await this.roomRepository.findOne({ where: { id: roomId, isActive: true } });
    if (!room) throw new NotFoundException('Room not found');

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

  // ============ Building Search ============
  async searchByBuilding(buildingSearchDto: BuildingSearchDto): Promise<any> {
    const { building, persons } = buildingSearchDto;

    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData) {
      throw new NotFoundException('Building not found');
    }

    let filteredRooms = buildingData.rooms || [];
    if (persons) {
      filteredRooms = filteredRooms.filter(room => room.maxGuests >= persons);
    }

    const avgPriceSar = this.calculateAveragePrice(filteredRooms, 'priceSar');
    const avgPriceUsd = this.calculateAveragePrice(filteredRooms, 'priceUsd');

    return {
      ...buildingData,
      priceSar: Math.round(avgPriceSar),
      priceUsd: Math.round(avgPriceUsd),
      totalRooms: buildingData.rooms?.length || 0,
      availableRooms: persons ? filteredRooms.length : buildingData.rooms?.filter(r => r.isAvailable).length || 0,
      rooms: filteredRooms
    };
  }

  async getBuildingAvailability(building: BuildingType, checkinDate?: string, checkoutDate?: string) {
    try {
      const buildingData = await this.buildingRepository.findOne({
        where: { type: building, isActive: true },
        relations: ['rooms']
      });

      if (!buildingData?.rooms?.length) {
        return { totalRooms: 0, availableRooms: 0, bookedRooms: 0 };
      }

      const totalRooms = buildingData.rooms.length;
      const availableRooms = buildingData.rooms.filter(room => room.isAvailable).length;

      return { totalRooms, availableRooms, bookedRooms: totalRooms - availableRooms };
    } catch (error) {
      this.logger.error('Error in getBuildingAvailability:', error);
      return { totalRooms: 0, availableRooms: 0, bookedRooms: 0 };
    }
  }

  // ============ Private Helper Methods ============
  private async validateBuilding(buildingType: string): Promise<Building> {
    const building = await this.buildingRepository.findOne({
      where: { type: buildingType, isActive: true }
    });

    if (!building) {
      throw new BadRequestException(`Building with type "${buildingType}" not found`);
    }

    return building;
  }

  private prepareRoomData(createRoomDto: CreateRoomDto, mainImage: string | undefined, building: Building) {
    return {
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
      mainImage,
      showDosh: createRoomDto.showDosh || false,
      showScreen: createRoomDto.showScreen || false,
      showWifi: createRoomDto.showWifi || false,
      building
    };
  }

  private applySearchFilters(queryBuilder: any, searchDto: RoomSearchDto): void {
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
    if (searchDto.checkinMonth && searchDto.checkoutMonth) {
      queryBuilder.andWhere('room.is_available = :available', { available: true });
    }
    if (searchDto.facilityIds?.length > 0) {
      queryBuilder.innerJoin('room.facilities', 'roomFacilities')
        .andWhere('roomFacilities.id IN (:...facilityIds)', { facilityIds: searchDto.facilityIds })
        .groupBy('room.id')
        .having('COUNT(DISTINCT roomFacilities.id) = :count', { count: searchDto.facilityIds.length });
    }
  }

  private buildSimilarityConditions(baseRoom: Rooms): string {
    const conditions: string[] = [];
    conditions.push(`room.buildingType = '${baseRoom.buildingType}'`);
    conditions.push(`room.roomType = '${baseRoom.roomType}'`);
    conditions.push(`room.maxGuests BETWEEN ${baseRoom.maxGuests - 1} AND ${baseRoom.maxGuests + 1}`);

    const amenityConditions: string[] = [];
    if (baseRoom.showScreen) amenityConditions.push('room.showScreen = true');
    if (baseRoom.showDosh) amenityConditions.push('room.showDosh = true');
    if (baseRoom.showWifi) amenityConditions.push('room.showWifi = true');

    if (amenityConditions.length > 0) {
      conditions.push(`(${amenityConditions.join(' OR ')})`);
    }

    const priceSarMin = baseRoom.priceSar * 0.8;
    const priceSarMax = baseRoom.priceSar * 1.2;
    conditions.push(`room.priceSar BETWEEN ${priceSarMin} AND ${priceSarMax}`);

    return conditions.join(' OR ');
  }

  private addSimilarityScoring(query: any, baseRoom: Rooms): any {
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

  private async getDistinctValues(column: string): Promise<any[]> {
    return this.roomRepository
      .createQueryBuilder('room')
      .select(`DISTINCT room.${column}`, 'value')
      .where('room.is_active = :isActive', { isActive: true })
      .getRawMany();
  }

  private async enrichBuildingTypes(buildingTypes: any[]): Promise<any[]> {
    return Promise.all(
      buildingTypes.map(async (bt) => {
        const building = await this.buildingRepository.findOne({
          where: { type: bt.value, isActive: true }
        });
        return {
          value: bt.value,
          labelEn: building?.nameEn || bt.value,
          labelAr: building?.nameAr || bt.value
        };
      })
    );
  }

  private capitalizeOptions(options: any[]): any[] {
    return options.map(opt => ({
      value: opt.value,
      labelEn: opt.value.charAt(0).toUpperCase() + opt.value.slice(1),
      labelAr: opt.value
    }));
  }

  private calculateAveragePrice(rooms: Rooms[], priceField: 'priceSar' | 'priceUsd'): number {
    if (rooms.length === 0) return 0;
    const sum = rooms.reduce((acc, room) => acc + Number(room[priceField]), 0);
    return sum / rooms.length;
  }
}