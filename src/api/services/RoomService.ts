import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Rooms } from '../models/Room.entity';
import { CreateRoomDto } from '../controllers/Rooms/requests/CreateRoomDto';
import { UpdateRoomDto } from '../controllers/Rooms/requests/UpdateRoomDto';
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
}