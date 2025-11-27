import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, ILike } from 'typeorm';
import { Rooms } from '../models/Room.entity';
import { CreateRoomDto } from '../controllers/Rooms/requests/CreateRoomDto';
import { UpdateRoomDto } from '../controllers/Rooms/requests/UpdateRoomDto';
import { RoomSearchDto, Availability } from '../controllers/Rooms/requests/RoomSearchDto';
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
}