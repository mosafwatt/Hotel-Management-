import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, LessThan, MoreThan, Not, IsNull } from 'typeorm';
import { Building } from '../models/Building.entity';
import { Booking, BookingRoom } from '../models/Booking.entity';
import { Rooms } from '../models/Room.entity';
import { BuildingType } from '../controllers/Buildings/requests/BuildingSearchDto';
import { Logger } from '../../lib/logger';

@Injectable()
export class AvailabilityService {
  private logger: Logger;

  constructor(
    @InjectRepository(Building)
    private buildingRepository: Repository<Building>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
    @InjectRepository(BookingRoom)
    private bookingRoomRepository: Repository<BookingRoom>,
  ) {
    this.logger = new Logger('AvailabilityService');
  }

  /**
   * Get building availability for a specific period
   */
  async getBuildingAvailability(
    building: BuildingType,
    checkinMonth?: string,
    checkoutMonth?: string
  ): Promise<{
    totalRooms: number;
    availableRooms: number;
    bookedRooms: number;
    unavailableRoomIds: string[];
    availabilityPercentage: number;
  }> {
    this.logger.debug(`Getting availability for building: ${building}`, {
      checkinMonth,
      checkoutMonth
    });

    // Get building with rooms
    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData || !buildingData.rooms) {
      return {
        totalRooms: 0,
        availableRooms: 0,
        bookedRooms: 0,
        unavailableRoomIds: [],
        availabilityPercentage: 0
      };
    }

    const totalRooms = buildingData.rooms.length;

    // If no dates provided, return basic availability
    if (!checkinMonth || !checkoutMonth) {
      const availableRooms = buildingData.rooms.filter(room => room.isAvailable).length;
      const unavailableRoomIds = buildingData.rooms
        .filter(room => !room.isAvailable)
        .map(room => room.id);

      const availabilityPercentage = totalRooms > 0 ? (availableRooms / totalRooms) * 100 : 0;

      return {
        totalRooms,
        availableRooms,
        bookedRooms: totalRooms - availableRooms,
        unavailableRoomIds,
        availabilityPercentage: Math.round(availabilityPercentage)
      };
    }

    // Validate dates
    const checkin = this.parseMonthDate(checkinMonth);
    const checkout = this.parseMonthDate(checkoutMonth);

    if (checkin >= checkout) {
      throw new BadRequestException('Checkout month must be after checkin month');
    }

    // Get all room IDs in this building
    const roomIds = buildingData.rooms.map(room => room.id);

    // Get bookings that conflict with requested period
    const conflictingBookings = await this.getConflictingBookings(roomIds, checkin, checkout);

    // Get room IDs that are booked during requested period
    const bookedRoomIds = this.extractBookedRoomIds(conflictingBookings);

    // Calculate availability
    const availableRooms = buildingData.rooms.filter(room =>
      room.isAvailable && !bookedRoomIds.has(room.id)
    ).length;

    const unavailableRoomIds = buildingData.rooms
      .filter(room => !room.isAvailable || bookedRoomIds.has(room.id))
      .map(room => room.id);

    const availabilityPercentage = totalRooms > 0 ? (availableRooms / totalRooms) * 100 : 0;

    this.logger.info(`Availability for ${building}: ${availableRooms}/${totalRooms} rooms available`);

    return {
      totalRooms,
      availableRooms,
      bookedRooms: totalRooms - availableRooms,
      unavailableRoomIds,
      availabilityPercentage: Math.round(availabilityPercentage)
    };
  }

  /**
   * Check if a specific room is available for given period
   */
  async checkRoomAvailability(
    roomId: string,
    checkinMonth: string,
    checkoutMonth: string
  ): Promise<{
    isAvailable: boolean;
    conflicts?: Array<{
      bookingReference: string;
      checkinMonth: Date;
      checkoutMonth: Date;
      status: string;
    }>;
  }> {
    this.logger.debug(`Checking availability for room: ${roomId}`, {
      checkinMonth,
      checkoutMonth
    });

    // Validate room exists and is active
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true }
    });

    if (!room) {
      throw new BadRequestException('Room not found');
    }

    if (!room.isAvailable) {
      return { isAvailable: false };
    }

    const checkin = this.parseMonthDate(checkinMonth);
    const checkout = this.parseMonthDate(checkoutMonth);

    if (checkin >= checkout) {
      throw new BadRequestException('Checkout month must be after checkin month');
    }

    // Get conflicting bookings using QueryBuilder
    const conflictingBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id = :roomId', { roomId })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('booking.checkin_month < :checkout', { checkout })
      .andWhere('booking.checkout_month > :checkin', { checkin })
      .getMany();

    if (conflictingBookings.length === 0) {
      return { isAvailable: true };
    }

    // Format conflicts for response
    const conflicts = conflictingBookings.map(booking => ({
      bookingReference: booking.bookingReference,
      checkinMonth: booking.checkinMonth,
      checkoutMonth: booking.checkoutMonth,
      status: booking.bookingStatus
    }));

    return {
      isAvailable: false,
      conflicts
    };
  }

  /**
   * Get available rooms for a building during specific period with filters
   */
  async getAvailableRoomsForPeriod(
    building: BuildingType,
    checkinMonth: string,
    checkoutMonth: string,
    filters?: {
      roomType?: string;
      bedType?: string;
      minGuests?: number;
      maxPriceSar?: number;
      facilities?: string[];
    }
  ): Promise<{
    rooms: Rooms[];
    totalAvailable: number;
    totalRooms: number;
    availabilityPercentage: number;
  }> {
    this.logger.debug(`Getting available rooms for building: ${building}`, {
      checkinMonth,
      checkoutMonth,
      filters
    });

    // Get building with rooms
    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms', 'rooms.facilities']
    });

    if (!buildingData || !buildingData.rooms) {
      return {
        rooms: [],
        totalAvailable: 0,
        totalRooms: 0,
        availabilityPercentage: 0
      };
    }

    const checkin = this.parseMonthDate(checkinMonth);
    const checkout = this.parseMonthDate(checkoutMonth);

    if (checkin >= checkout) {
      throw new BadRequestException('Checkout month must be after checkin month');
    }

    // Get all room IDs
    const roomIds = buildingData.rooms.map(room => room.id);

    // Get conflicting bookings using proper TypeORM syntax
    const conflictingBookings = await this.getConflictingBookings(roomIds, checkin, checkout);
    const bookedRoomIds = this.extractBookedRoomIds(conflictingBookings);

    // Filter available rooms
    let availableRooms = buildingData.rooms.filter(room =>
      room.isActive && room.isAvailable && !bookedRoomIds.has(room.id)
    );

    // Apply filters
    if (filters) {
      if (filters.roomType) {
        availableRooms = availableRooms.filter(room => room.roomType === filters.roomType);
      }
      if (filters.bedType) {
        availableRooms = availableRooms.filter(room => room.bedType === filters.bedType);
      }
      if (filters.minGuests) {
        availableRooms = availableRooms.filter(room => room.maxGuests >= filters.minGuests);
      }
      if (filters.maxPriceSar) {
        availableRooms = availableRooms.filter(room => room.priceSar <= filters.maxPriceSar);
      }
      if (filters.facilities && filters.facilities.length > 0) {
        availableRooms = availableRooms.filter(room =>
          room.facilities &&
          filters.facilities.every(facilityId =>
            room.facilities.some(f => f.id === facilityId)
          )
        );
      }
    }

    const totalRooms = buildingData.rooms.length;
    const availabilityPercentage = totalRooms > 0 ? (availableRooms.length / totalRooms) * 100 : 0;

    this.logger.info(`Found ${availableRooms.length} available rooms out of ${totalRooms} for ${building}`);

    return {
      rooms: availableRooms,
      totalAvailable: availableRooms.length,
      totalRooms,
      availabilityPercentage: Math.round(availabilityPercentage)
    };
  }

  /**
   * Get monthly availability calendar for a building
   */
  async getMonthlyAvailabilityCalendar(
    building: BuildingType,
    year: number,
    month: number
  ): Promise<{
    month: string;
    year: number;
    totalRooms: number;
    dailyAvailability: Array<{
      date: Date;
      availableRooms: number;
      bookedRooms: number;
    }>;
  }> {
    this.logger.debug(`Getting monthly calendar for ${building} - ${year}-${month}`);

    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData || !buildingData.rooms) {
      return {
        month: `${year}-${month.toString().padStart(2, '0')}`,
        year,
        totalRooms: 0,
        dailyAvailability: []
      };
    }

    const totalRooms = buildingData.rooms.length;
    const roomIds = buildingData.rooms.map(room => room.id);

    // Get first and last day of month
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0);

    // Get all bookings for this month using QueryBuilder
    const monthBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id IN (:...roomIds)', { roomIds })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('booking.checkin_month <= :endOfMonth', { endOfMonth })
      .andWhere('booking.checkout_month > :startOfMonth', { startOfMonth })
      .getMany();

    // Generate daily availability
    const dailyAvailability = [];
    const currentDate = new Date(startOfMonth);

    while (currentDate <= endOfMonth) {
      // Count rooms booked on this date
      const bookedRoomsOnDate = this.countBookedRoomsOnDate(monthBookings, roomIds, currentDate);
      const availableRooms = Math.max(0, totalRooms - bookedRoomsOnDate);

      dailyAvailability.push({
        date: new Date(currentDate),
        availableRooms,
        bookedRooms: bookedRoomsOnDate
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return {
      month: `${year}-${month.toString().padStart(2, '0')}`,
      year,
      totalRooms,
      dailyAvailability
    };
  }

  /**
   * Check multiple rooms availability at once
   */
  async checkMultipleRoomsAvailability(
    roomIds: string[],
    checkinMonth: string,
    checkoutMonth: string
  ): Promise<{
    availableRoomIds: string[];
    unavailableRoomIds: string[];
    conflicts: Map<string, Array<{
      bookingReference: string;
      checkinMonth: Date;
      checkoutMonth: Date;
    }>>;
  }> {
    this.logger.debug(`Checking availability for ${roomIds.length} rooms`);

    const checkin = this.parseMonthDate(checkinMonth);
    const checkout = this.parseMonthDate(checkoutMonth);

    if (checkin >= checkout) {
      throw new BadRequestException('Checkout month must be after checkin month');
    }

    // Get all rooms using proper TypeORM syntax
    const rooms = await this.roomRepository.find({
      where: {
        id: In(roomIds),
        isActive: true
      }
    });

    const existingRoomIds = rooms.map(room => room.id);

    if (existingRoomIds.length === 0) {
      return {
        availableRoomIds: [],
        unavailableRoomIds: [],
        conflicts: new Map()
      };
    }

    // Get conflicting bookings using QueryBuilder
    const conflictingBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id IN (:...roomIds)', { roomIds: existingRoomIds })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('booking.checkin_month < :checkout', { checkout })
      .andWhere('booking.checkout_month > :checkin', { checkin })
      .getMany();

    // Group conflicts by room
    const conflictsMap = new Map<string, Array<any>>();
    conflictingBookings.forEach(booking => {
      booking.bookingRooms?.forEach(br => {
        if (br.roomId && existingRoomIds.includes(br.roomId)) {
          if (!conflictsMap.has(br.roomId)) {
            conflictsMap.set(br.roomId, []);
          }
          conflictsMap.get(br.roomId)?.push({
            bookingReference: booking.bookingReference,
            checkinMonth: booking.checkinMonth,
            checkoutMonth: booking.checkoutMonth
          });
        }
      });
    });

    // Determine availability
    const unavailableRoomIds = rooms
      .filter(room => !room.isAvailable || conflictsMap.has(room.id))
      .map(room => room.id);

    const availableRoomIds = rooms
      .filter(room => room.isAvailable && !conflictsMap.has(room.id))
      .map(room => room.id);

    return {
      availableRoomIds,
      unavailableRoomIds,
      conflicts: conflictsMap
    };
  }

  // Helper Methods

  private async getConflictingBookings(
    roomIds: string[],
    checkin: Date,
    checkout: Date
  ): Promise<Booking[]> {
    // Using QueryBuilder for complex queries with IN operator
    return this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id IN (:...roomIds)', { roomIds })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('booking.checkin_month < :checkout', { checkout })
      .andWhere('booking.checkout_month > :checkin', { checkin })
      .getMany();
  }

  private extractBookedRoomIds(bookings: Booking[]): Set<string> {
    const bookedRoomIds = new Set<string>();
    bookings.forEach(booking => {
      booking.bookingRooms?.forEach(br => {
        if (br.roomId) bookedRoomIds.add(br.roomId);
      });
    });
    return bookedRoomIds;
  }

  private parseMonthDate(monthString: string): Date {
    const date = new Date(monthString);
    if (isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid date format: ${monthString}`);
    }
    return date;
  }

  private countBookedRoomsOnDate(
    bookings: Booking[],
    roomIds: string[],
    date: Date
  ): number {
    let count = 0;

    bookings.forEach(booking => {
      if (
        booking.checkinMonth <= date &&
        booking.checkoutMonth > date
      ) {
        booking.bookingRooms?.forEach(br => {
          if (br.roomId && roomIds.includes(br.roomId)) {
            count++;
          }
        });
      }
    });

    return count;
  }

  /**
   * Alternative method using Repository.find() syntax
   */
  async getBookingsForRoomsInPeriod(
    roomIds: string[],
    checkin: Date,
    checkout: Date
  ): Promise<Booking[]> {
    // Using Repository.find() with proper TypeORM syntax
    return this.bookingRepository.find({
      where: {
        bookingRooms: {
          roomId: In(roomIds)
        },
        bookingStatus: In(['pending', 'confirmed', 'checked_in']),
        checkinMonth: LessThan(checkout),
        checkoutMonth: MoreThan(checkin)
      },
      relations: ['bookingRooms']
    });
  }

  /**
   * Get rooms that are definitely available (no bookings at all in period)
   */
  async getDefinitelyAvailableRooms(
    building: BuildingType,
    checkinMonth: string,
    checkoutMonth: string
  ): Promise<string[]> {
    const checkin = this.parseMonthDate(checkinMonth);
    const checkout = this.parseMonthDate(checkoutMonth);

    // Get all rooms in building
    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData || !buildingData.rooms) {
      return [];
    }

    const roomIds = buildingData.rooms
      .filter(room => room.isAvailable && room.isActive)
      .map(room => room.id);

    if (roomIds.length === 0) {
      return [];
    }

    // Find rooms that have NO bookings in this period
    const roomsWithBookings = await this.bookingRoomRepository
      .createQueryBuilder('bookingRoom')
      .innerJoin('bookingRoom.booking', 'booking')
      .where('bookingRoom.room_id IN (:...roomIds)', { roomIds })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('booking.checkin_month < :checkout', { checkout })
      .andWhere('booking.checkout_month > :checkin', { checkin })
      .select('DISTINCT bookingRoom.room_id')
      .getRawMany();

    const bookedRoomIds = roomsWithBookings.map(r => r.room_id);

    // Return rooms that are not in the booked list
    return roomIds.filter(roomId => !bookedRoomIds.includes(roomId));
  }
}