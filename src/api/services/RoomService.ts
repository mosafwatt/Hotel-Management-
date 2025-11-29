import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, ILike } from 'typeorm';
import { Rooms } from '../models/Room.entity';
import { CreateRoomDto } from '../controllers/Rooms/requests/CreateRoomDto';
import { UpdateRoomDto } from '../controllers/Rooms/requests/UpdateRoomDto';
import { RoomSearchDto, Availability } from '../controllers/Rooms/requests/RoomSearchDto';
import { BuildingSearchDto, BuildingType } from '../controllers/Rooms/requests/BuildingSearchDto';
import { Logger } from '../../lib/logger';

@Injectable()
export class RoomService {
  private logger: Logger;

  constructor(
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
  ) {
    this.logger = new Logger('RoomService');
  }

  async create(createRoomDto: CreateRoomDto): Promise<Rooms> {
    try {
      const room = this.roomRepository.create(createRoomDto);
      const savedRoom = await this.roomRepository.save(room);
      this.logger.info(`Room created: ${savedRoom.id}`);
      return savedRoom;
    } catch (error) {
      this.logger.error('Failed to create room', error);
      throw new BadRequestException('Failed to create room');
    }
  }

  async findAllActive(): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findSignatureApartments(limit: number = 3): Promise<Rooms[]> {
    return this.roomRepository.find({
      where: { isActive: true },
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
      .where('room.isActive = :isActive', { isActive: true });

    // Building filter
    if (building) {
      query.andWhere('room.building = :building', { building });
    }

    // Availability filter
    if (availability) {
      const isAvailable = availability === Availability.AVAILABLE;
      query.andWhere('room.isAvailable = :isAvailable', { isAvailable });
    }

    // Guests filter
    if (guests) {
      query.andWhere('room.maxGuests >= :guests', { guests });
    }

    // Room type filter
    if (roomType) {
      query.andWhere('room.roomType = :roomType', { roomType });
    }

    // Season filter
    if (season) {
      query.andWhere('room.season = :season', { season });
    }

    // Room count filter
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
    });
    if (!room) {
      throw new NotFoundException('Room not found');
    }
    return room;
  }

  async update(id: string, updateRoomDto: UpdateRoomDto): Promise<Rooms> {
    const room = await this.findOne(id);
    const updatedRoom = this.roomRepository.merge(room, updateRoomDto);
    const savedRoom = await this.roomRepository.save(updatedRoom);
    this.logger.info(`Room updated: ${id}`);
    return savedRoom;
  }

  async remove(id: string): Promise<void> {
    const room = await this.findOne(id);
    room.isActive = false;
    await this.roomRepository.save(room);
    this.logger.info(`Room soft deleted: ${id}`);
  }

  async getBuildings(): Promise<{ value: string; labelEn: string; labelAr: string }[]> {
    return [
      { value: 'el_souq', labelEn: 'El Souq Building', labelAr: 'مبنى السوق' },
      { value: 'garden', labelEn: 'Garden Building', labelAr: 'مبنى الحديقة' }
    ];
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

    // Get all rooms for the building
    const rooms = await this.roomRepository.find({
      where: {
        building,
        isActive: true
      },
      order: { createdAt: 'DESC' }
    });

    // Calculate building statistics
    const totalRooms = rooms.length;
    const availableRooms = rooms.filter(room => room.isAvailable).length;

    // Get building details based on building type
    const buildingDetails = this.getBuildingDetails(building);

    // Filter rooms by number of persons if provided
    let filteredRooms = rooms;
    if (persons) {
      filteredRooms = rooms.filter(room => room.maxGuests >= persons);
    }

    // Calculate average price for the building
    const avgPriceSar = filteredRooms.length > 0
      ? filteredRooms.reduce((sum, room) => sum + Number(room.priceSar), 0) / filteredRooms.length
      : 0;
    const avgPriceUsd = filteredRooms.length > 0
      ? filteredRooms.reduce((sum, room) => sum + Number(room.priceUsd), 0) / filteredRooms.length
      : 0;

    return {
      ...buildingDetails,
      priceSar: Math.round(avgPriceSar),
      priceUsd: Math.round(avgPriceUsd),
      totalRooms,
      availableRooms: persons ? filteredRooms.length : availableRooms,
      rooms: filteredRooms,
    };
  }

  private getBuildingDetails(building: BuildingType): any {
    const buildingData = {
      [BuildingType.EL_SOUQ]: {
        id: 'el_souq_1',
        descriptionEn: 'Luxury accommodations in the heart of the traditional market area',
        descriptionAr: 'إقامة فاخرة في قلب منطقة السوق التقليدية',
        image: '/home/buildings/el_souq.png',
        badge: 'Popular',
        offerKindEn: 'Traditional Luxury',
        offerKindAr: 'رفاهية تقليدية',
        packagesEn: 'Premium room, daily cleaning, breakfast, WiFi, market access',
        packagesAr: 'غرفة فاخرة، تنظيف يومي، إفطار، وايفاي، دخول للسوق',
        buildingType: 'el_souq',
        currencySarAr: 'ر.س',
        currencySarEn: 'SAR',
        currencyUSDAr: 'دولار',
        currencyUSDEn: 'USD',
      },
      [BuildingType.GARDEN]: {
        id: 'garden_1',
        descriptionEn: 'Serene garden view rooms with modern amenities and peaceful atmosphere',
        descriptionAr: 'غرف مطلة على الحديقة مع وسائل راحة حديثة وجو هادئ',
        image: '/home/buildings/garden.png',
        badge: 'Tranquil',
        offerKindEn: 'Garden Retreat',
        offerKindAr: 'ملاذ الحديقة',
        packagesEn: 'Garden view room, cleaning service, breakfast, WiFi, garden access',
        packagesAr: 'غرفة مطلة على الحديقة، خدمة تنظيف، إفطار، وايفاي، دخول للحديقة',
        buildingType: 'garden',
        currencySarAr: 'ر.س',
        currencySarEn: 'SAR',
        currencyUSDAr: 'دولار',
        currencyUSDEn: 'USD',
      }
    };

    return buildingData[building];
  }

  async getBuildingAvailability(building: BuildingType, checkinDate?: string, checkoutDate?: string): Promise<{
    totalRooms: number;
    availableRooms: number;
    bookedRooms: number;
  }> {
    // This would typically integrate with a booking system
    // For now, we'll return mock availability data
    const rooms = await this.roomRepository.find({
      where: {
        building,
        isActive: true
      }
    });

    const totalRooms = rooms.length;

    // Mock availability logic - in real app, check against bookings
    let availableRooms = rooms.filter(room => room.isAvailable).length;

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

  // async getRecommendedRooms(recommendedDto: RecommendedRoomsDto): Promise<Room[]>
  // {
  //   const { roomId, limit = 4, building, roomType} = recommendedDto;
  //     let baseRoom: Room | null = null;
  //     let query = this.roomRepository.createQueryBuilder('room').where(
  //       'room.isActive = :isActive', { isActive: true}
  //     )
  //     .andWhere('')
  // }
}