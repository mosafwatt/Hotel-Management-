import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, LessThan, MoreThan } from 'typeorm';
import { Building } from '../models/Building.entity';
import { Booking } from '../models/Booking.entity';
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
    const bookedRoomIds = new Set<string>();
    conflictingBookings.forEach(booking => {
      if (booking.roomId) {
        bookedRoomIds.add(booking.roomId);
      }
    });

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
      bookingId: string;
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

    // Get conflicting bookings
    const conflictingBookings = await this.bookingRepository.find({
      where: {
        roomId: roomId,
        status: In(['pending', 'confirmed', 'checked_in']),
        checkInDate: LessThan(checkout),
        checkOutDate: MoreThan(checkin)
      },
      order: { checkInDate: 'ASC' }
    });

    if (conflictingBookings.length === 0) {
      return { isAvailable: true };
    }

    // Format conflicts for response
    const conflicts = conflictingBookings.map(booking => ({
      bookingId: booking.id,
      checkinMonth: booking.checkInDate,
      checkoutMonth: booking.checkOutDate,
      status: booking.status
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

    // Get conflicting bookings
    const conflictingBookings = await this.getConflictingBookings(roomIds, checkin, checkout);

    // Extract booked room IDs
    const bookedRoomIds = new Set<string>();
    conflictingBookings.forEach(booking => {
      if (booking.roomId) {
        bookedRoomIds.add(booking.roomId);
      }
    });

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

    // Get all bookings for this month
    const monthBookings = await this.bookingRepository.find({
      where: {
        roomId: In(roomIds),
        status: In(['pending', 'confirmed', 'checked_in']),
        checkInDate: LessThan(endOfMonth),
        checkOutDate: MoreThan(startOfMonth)
      }
    });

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
      bookingId: string;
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

    // Get all rooms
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

    // Get conflicting bookings
    const conflictingBookings = await this.bookingRepository.find({
      where: {
        roomId: In(existingRoomIds),
        status: In(['pending', 'confirmed', 'checked_in']),
        checkInDate: LessThan(checkout),
        checkOutDate: MoreThan(checkin)
      }
    });

    // Group conflicts by room
    const conflictsMap = new Map<string, Array<any>>();
    conflictingBookings.forEach(booking => {
      if (booking.roomId && existingRoomIds.includes(booking.roomId)) {
        if (!conflictsMap.has(booking.roomId)) {
          conflictsMap.set(booking.roomId, []);
        }
        conflictsMap.get(booking.roomId)?.push({
          bookingId: booking.id,
          checkinMonth: booking.checkInDate,
          checkoutMonth: booking.checkOutDate
        });
      }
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
    return this.bookingRepository.find({
      where: {
        roomId: In(roomIds),
        status: In(['pending', 'confirmed', 'checked_in']),
        checkInDate: LessThan(checkout),
        checkOutDate: MoreThan(checkin)
      },
      order: { checkInDate: 'ASC' }
    });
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
        booking.checkInDate <= date &&
        booking.checkOutDate > date &&
        booking.roomId &&
        roomIds.includes(booking.roomId)
      ) {
        count++;
      }
    });

    return count;
  }

  /**
   * Get room availability statistics
   */
  async getRoomAvailabilityStats(
    roomId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalDays: number;
    availableDays: number;
    bookedDays: number;
    bookings: Array<{
      id: string;
      checkInDate: Date;
      checkOutDate: Date;
      status: string;
    }>;
  }> {
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true }
    });

    if (!room) {
      throw new BadRequestException('Room not found');
    }

    // Get all bookings for this room
    const bookings = await this.bookingRepository.find({
      where: {
        roomId: roomId,
        status: In(['pending', 'confirmed', 'checked_in']),
        checkInDate: LessThan(endDate),
        checkOutDate: MoreThan(startDate)
      },
      order: { checkInDate: 'ASC' }
    });

    // Calculate availability
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24));
    let bookedDays = 0;

    const bookingPeriods = bookings.map(booking => ({
      id: booking.id,
      checkInDate: booking.checkInDate,
      checkOutDate: booking.checkOutDate,
      status: booking.status
    }));

    // Simple calculation (could be improved for overlapping bookings)
    bookings.forEach(booking => {
      const bookingStart = booking.checkInDate > startDate ? booking.checkInDate : startDate;
      const bookingEnd = booking.checkOutDate < endDate ? booking.checkOutDate : endDate;
      const days = Math.ceil((bookingEnd.getTime() - bookingStart.getTime()) / (1000 * 3600 * 24));
      bookedDays += Math.max(0, days);
    });

    const availableDays = Math.max(0, totalDays - bookedDays);

    return {
      totalDays,
      availableDays,
      bookedDays,
      bookings: bookingPeriods
    };
  }

  /**
   * Bulk check availability for multiple periods
   */
  async bulkAvailabilityCheck(
    roomIds: string[],
    periods: Array<{ checkin: string; checkout: string }>
  ): Promise<Array<{
    period: { checkin: string; checkout: string };
    availableRoomIds: string[];
    unavailableRoomIds: string[];
  }>> {
    const results = [];

    for (const period of periods) {
      const checkin = this.parseMonthDate(period.checkin);
      const checkout = this.parseMonthDate(period.checkout);

      if (checkin >= checkout) {
        throw new BadRequestException(`Invalid period: ${period.checkin} to ${period.checkout}`);
      }

      const availability = await this.checkMultipleRoomsAvailability(
        roomIds,
        period.checkin,
        period.checkout
      );

      results.push({
        period,
        availableRoomIds: availability.availableRoomIds,
        unavailableRoomIds: availability.unavailableRoomIds
      });
    }

    return results;
  }

  /**
   * Find alternative available rooms if requested room is not available
   */
  async findAlternativeRooms(
    requestedRoomId: string,
    checkinMonth: string,
    checkoutMonth: string,
    building: BuildingType,
    filters?: {
      roomType?: string;
      bedType?: string;
      minGuests?: number;
      maxPriceSar?: number;
    }
  ): Promise<{
    alternatives: Rooms[];
    requestedRoomStatus: 'available' | 'unavailable' | 'inactive';
  }> {
    // First check if requested room is available
    const requestedRoom = await this.roomRepository.findOne({
      where: { id: requestedRoomId, isActive: true }
    });

    if (!requestedRoom) {
      return {
        alternatives: [],
        requestedRoomStatus: 'inactive'
      };
    }

    const availability = await this.checkRoomAvailability(
      requestedRoomId,
      checkinMonth,
      checkoutMonth
    );

    if (availability.isAvailable) {
      return {
        alternatives: [],
        requestedRoomStatus: 'available'
      };
    }

    // Requested room is not available, find alternatives
    const availableRooms = await this.getAvailableRoomsForPeriod(
      building,
      checkinMonth,
      checkoutMonth,
      {
        roomType: filters?.roomType || requestedRoom.roomType,
        bedType: filters?.bedType || requestedRoom.bedType,
        minGuests: filters?.minGuests || requestedRoom.maxGuests,
        maxPriceSar: filters?.maxPriceSar,
      }
    );

    // Remove requested room from alternatives if it's in the list
    const alternatives = availableRooms.rooms.filter(room => room.id !== requestedRoomId);

    return {
      alternatives,
      requestedRoomStatus: 'unavailable'
    };
  }
}