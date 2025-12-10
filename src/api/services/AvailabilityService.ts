import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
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

// /**
//  * Get room availability for selected months (can be 1 or multiple consecutive months)
//  */
// async getCalendarAvailability(
//   building: BuildingType,
//   selectedMonths: string[],
//   facilities?: string[],
//   lang: string = 'en',
//   currency: string = 'SAR'
// ): Promise<{
//   building: BuildingType;
//   selectedMonths: string[];
//   totalRooms: number;
//   availableRooms: Array<{
//     id: string;
//     name: string;
//     nameAr: string;
//     roomType: string;
//     bedType: string;
//     maxGuests: number;
//     price: number;
//     currency: string;
//     image: string;
//     facilities: Array<{
//       id: string;
//       name: string;
//       nameAr: string;
//     }>;
//   }>;
//   unavailableRoomIds: string[];
//   availabilityPercentage: number;
//   periodInfo: {
//     isSingleMonth: boolean;
//     totalMonths: number;
//     startMonth: string;
//     endMonth: string;
//   };
// }> {
//   this.logger.debug(`Getting calendar availability for building: ${building}`, {
//     selectedMonths,
//     facilities
//   });

//   // Validate selected months (1-12 months, must be consecutive)
//   this.validateSelectedMonths(selectedMonths);

//   // Parse month strings to dates
//   const monthDates = selectedMonths.map(month => this.parseMonthDate(month));

//   // Get start and end of the period
//   const sortedDates = [...monthDates].sort((a, b) => a.getTime() - b.getTime());
//   const startDate = new Date(sortedDates[0]);
//   startDate.setDate(1);
//   startDate.setHours(0, 0, 0, 0);

//   const endDate = new Date(sortedDates[sortedDates.length - 1]);
//   endDate.setMonth(endDate.getMonth() + 1);
//   endDate.setDate(0); // Last day of the month
//   endDate.setHours(23, 59, 59, 999);

//   // Get building with rooms
//   const buildingData = await this.buildingRepository.findOne({
//     where: { type: building, isActive: true },
//     relations: ['rooms', 'rooms.facilities']
//   });

//   if (!buildingData || !buildingData.rooms) {
//     return {
//       building,
//       selectedMonths,
//       totalRooms: 0,
//       availableRooms: [],
//       unavailableRoomIds: [],
//       availabilityPercentage: 0,
//       periodInfo: {
//         isSingleMonth: selectedMonths.length === 1,
//         totalMonths: selectedMonths.length,
//         startMonth: selectedMonths[0],
//         endMonth: selectedMonths[selectedMonths.length - 1]
//       }
//     };
//   }

//   // Get all room IDs
//   const roomIds = buildingData.rooms.map(room => room.id);

//   // Get conflicting bookings for the entire period
//   const conflictingBookings = await this.getConflictingBookings(roomIds, startDate, endDate);

//   // Get room IDs that are booked during requested period
//   const bookedRoomIds = new Set<string>();
//   conflictingBookings.forEach(booking => {
//     if (booking.roomId) {
//       bookedRoomIds.add(booking.roomId);
//     }
//   });

//   // Start with all active and available rooms that are not booked
//   let availableRooms = buildingData.rooms.filter(room =>
//     room.isActive && room.isAvailable && !bookedRoomIds.has(room.id)
//   );

//   // Apply facility filters if provided
//   if (facilities && facilities.length > 0) {
//     availableRooms = availableRooms.filter(room =>
//       room.facilities &&
//       facilities.every(facilityId =>
//         room.facilities.some(f => f.id === facilityId)
//       )
//     );
//   }

//   // Map available rooms to response format
//   const availableRoomsResponse = availableRooms.map(room => ({
//     id: room.id,
//     name: lang === 'ar' ? room.nameAr : room.nameEn,
//     nameAr: room.nameAr,
//     roomType: room.roomType,
//     bedType: room.bedType,
//     maxGuests: room.maxGuests,
//     price: currency === 'SAR' ? Number(room.priceSar) : Number(room.priceUsd),
//     currency: currency === 'SAR' ?
//       (lang === 'ar' ? room.currencySarAr : room.currencySarEn) :
//       (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn),
//     image: room.mainImage,
//     facilities: room.facilities?.map(facility => ({
//       id: facility.id,
//       name: lang === 'ar' ? facility.titleAr : facility.titleEn,
//       nameAr: facility.titleAr
//     })) || []
//   }));

//   // Get unavailable room IDs
//   const unavailableRoomIds = buildingData.rooms
//     .filter(room => !room.isAvailable || bookedRoomIds.has(room.id))
//     .map(room => room.id);

//   const totalRooms = buildingData.rooms.length;
//   const availabilityPercentage = totalRooms > 0 ?
//     (availableRooms.length / totalRooms) * 100 : 0;

//   this.logger.info(`Calendar availability for ${building}:`, {
//     selectedMonths: selectedMonths.length,
//     totalRooms,
//     availableRooms: availableRooms.length,
//     facilitiesFiltered: facilities ? facilities.length : 0
//   });

//   return {
//     building,
//     selectedMonths,
//     totalRooms,
//     availableRooms: availableRoomsResponse,
//     unavailableRoomIds,
//     availabilityPercentage: Math.round(availabilityPercentage),
//     periodInfo: {
//       isSingleMonth: selectedMonths.length === 1,
//       totalMonths: selectedMonths.length,
//       startMonth: selectedMonths[0],
//       endMonth: selectedMonths[selectedMonths.length - 1]
//     }
//   };
// }

async getCalendarAvailabilityByMonth(
  building: BuildingType,
  selectedMonths: string[],
  facilities?: string[],
  lang: string = 'en',
  currency: string = 'SAR'
): Promise<{
  building: BuildingType;
  months: Array<{
    id: string;
    monthIndex: number;
    label: string;
    year: number;
    roomsCount: number;
    rooms: Array<{
      id: string;
      name: string;
      nameAr: string;
      roomType: string;
      bedType: string;
      maxGuests: number;
      roomCount: number;
      isAvailable: boolean;
      season: string;
      price: { sar: number; usd: number };
      currency: string;
      mainImage: string;
      facilities: string[];
      rating: number;
    }>;
  }>;
}> {
  this.logger.debug(`Getting calendar availability by month for building: ${building}`, {
    selectedMonths,
    facilities
  });

  // Validate selected months (1-12 months, must be consecutive)
  this.validateSelectedMonths(selectedMonths);

  // Get building with rooms
  const buildingData = await this.buildingRepository.findOne({
    where: { type: building, isActive: true },
    relations: ['rooms', 'rooms.facilities']
  });

  if (!buildingData || !buildingData.rooms) {
    return {
      building,
      months: this.createEmptyMonthsResponse(selectedMonths)
    };
  }

  // Process each month
  const monthsData = await Promise.all(
    selectedMonths.map(async (monthStr, index) => {
      // Parse month to get start and end dates
      const [year, month] = monthStr.split('-').map(Number);
      const monthDate = new Date(year, month - 1, 1);
      const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
      const endDate = new Date(year, month, 0, 23, 59, 59, 999);

      // Get month info
      const monthInfo = this.getMonthInfo(monthDate, lang);

      // Get conflicting bookings for this month
      const roomIds = buildingData.rooms.map(room => room.id);
      const conflictingBookings = await this.getConflictingBookings(roomIds, startDate, endDate);
      const bookedRoomIds = new Set<string>(
        conflictingBookings.map(booking => booking.roomId).filter(id => id)
      );

      // Filter rooms for this month
      let availableRooms = buildingData.rooms.filter(room =>
        room.isActive && room.isAvailable && !bookedRoomIds.has(room.id)
      );

      // Apply facility filters if provided
      if (facilities && facilities.length > 0) {
        availableRooms = availableRooms.filter(room =>
          room.facilities &&
          facilities.every(facilityId =>
            room.facilities.some(f => f.id === facilityId)
          )
        );
      }

      // Map rooms to response format
      const roomsResponse = availableRooms.map(room => ({
        id: room.id,
        name: lang === 'ar' ? room.nameAr : room.nameEn,
        nameAr: room.nameAr,
        roomType: room.roomType,
        bedType: room.bedType,
        maxGuests: room.maxGuests,
        roomCount: room.roomCount,
        isAvailable: room.isAvailable && !bookedRoomIds.has(room.id),
        season: room.season,
        price: {
          sar: Number(room.priceSar),
          usd: Number(room.priceUsd)
        },
        currency: currency === 'SAR' ?
          (lang === 'ar' ? room.currencySarAr : room.currencySarEn) :
          (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn),
        mainImage: room.mainImage,
        facilities: room.facilities?.map(facility =>
          lang === 'ar' ? facility.titleAr : facility.titleEn
        ) || [],
        rating: 5 // Default rating, you can calculate this if you have ratings in your system
      }));

      return {
        id: monthStr,
        monthIndex: index,
        label: monthInfo.label,
        year,
        roomsCount: roomsResponse.length,
        rooms: roomsResponse
      };
    })
  );

  this.logger.info(`Calendar availability by month for ${building}:`, {
    selectedMonths: selectedMonths.length,
    totalRooms: buildingData.rooms.length
  });

  return {
    building,
    months: monthsData
  };
}

private createEmptyMonthsResponse(selectedMonths: string[]): Array<{
  id: string;
  monthIndex: number;
  label: string;
  year: number;
  roomsCount: number;
  rooms: any[];
}> {
  return selectedMonths.map((monthStr, index) => {
    const [year, month] = monthStr.split('-').map(Number);
    const monthDate = new Date(year, month - 1, 1);
    const monthInfo = this.getMonthInfo(monthDate, 'en'); // Default to English

    return {
      id: monthStr,
      monthIndex: index,
      label: monthInfo.label,
      year,
      roomsCount: 0,
      rooms: []
    };
  });
}

private getMonthInfo(date: Date, lang: string): { label: string } {
  const monthNamesEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthNamesAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  const monthIndex = date.getMonth();

  return {
    label: lang === 'ar' ? monthNamesAr[monthIndex] : monthNamesEn[monthIndex]
  };
}

private getConflictingBookings(
  roomIds: string[],
  startDate: Date,
  endDate: Date
): Promise<Array<{ roomId: string }>> {
  return this.bookingRepository
    .createQueryBuilder('booking')
    .where('booking.roomId IN (:...roomIds)', { roomIds })
    .andWhere('booking.status IN (:...statuses)', {
      statuses: ['pending', 'confirmed', 'checked_in']
    })
    .andWhere(
      '(booking.checkInDate <= :endDate AND booking.checkOutDate >= :startDate)',
      { startDate, endDate }
    )
    .select(['booking.roomId'])
    .getMany();
}

private validateSelectedMonths(selectedMonths: string[]): void {
  if (!selectedMonths || selectedMonths.length === 0) {
    throw new BadRequestException('No months selected');
  }

  if (selectedMonths.length > 12) {
    throw new BadRequestException('Maximum 12 consecutive months allowed');
  }

  // Parse and sort months
  const monthDates = selectedMonths.map(month => {
    const date = this.parseMonthDate(month);
    return {
      original: month,
      date: date,
      year: date.getFullYear(),
      month: date.getMonth()
    };
  }).sort((a, b) => a.year - b.year || a.month - b.month);

  // Check if months are consecutive
  for (let i = 1; i < monthDates.length; i++) {
    const current = monthDates[i];
    const previous = monthDates[i - 1];

    // Calculate expected next month
    let expectedYear = previous.year;
    let expectedMonth = previous.month + 1;

    if (expectedMonth === 12) {
      expectedMonth = 0;
      expectedYear++;
    }

    if (current.year !== expectedYear || current.month !== expectedMonth) {
      throw new BadRequestException(
        `Selected months must be consecutive. Gap between ${previous.original} and ${current.original}`
      );
    }
  }
}

/**
 * Get monthly room availability count based on selected facilities
 */
async getMonthlyAvailabilityByFacilities(
  building: BuildingType,
  facilities?: string[],
  year?: number,
  lang: string = 'en'
): Promise<{
  building: string;
  year: number;
  facilities: string[];
  monthlyAvailability: Array<{
    month: string; // "YYYY-MM"
    monthName: string;
    monthNameAr: string;
    availableRoomsCount: number;
    totalRoomsCount: number;
    hasAvailability: boolean;
  }>;
  summary: {
    totalRooms: number;
    totalAvailableMonths: number;
    maxAvailabilityMonth: string;
    maxAvailabilityCount: number;
  };
}> {
  this.logger.debug('Getting monthly availability by facilities', {
    building,
    facilities,
    year
  });

  // Use current year if not specified
  const targetYear = year || new Date().getFullYear();

  // Validate year (current year and next year only)
  const currentYear = new Date().getFullYear();
  if (targetYear < currentYear || targetYear > currentYear + 1) {
    throw new BadRequestException(`Year must be between ${currentYear} and ${currentYear + 1}`);
  }

  // Get building with rooms and their facilities
  const buildingData = await this.buildingRepository.findOne({
    where: { type: building, isActive: true },
    relations: ['rooms', 'rooms.facilities']
  });

  if (!buildingData || !buildingData.rooms) {
    return this.generateEmptyMonthlyAvailability(building, targetYear, facilities);
  }

  // Filter rooms by facilities if provided
  let filteredRooms = buildingData.rooms.filter(room => room.isActive && room.isAvailable);

  if (facilities && facilities.length > 0) {
    filteredRooms = filteredRooms.filter(room =>
      room.facilities &&
      facilities.every(facilityId =>
        room.facilities.some(f => f.id === facilityId)
      )
    );
  }

  // If no rooms match the facilities
  if (filteredRooms.length === 0) {
    return this.generateEmptyMonthlyAvailability(building, targetYear, facilities);
  }

  const roomIds = filteredRooms.map(room => room.id);
  const monthlyAvailability = [];

  // Month names in English and Arabic
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const monthNamesAr = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  let maxAvailabilityCount = 0;
  let maxAvailabilityMonth = '';

  // Check availability for each month
  for (let month = 1; month <= 12; month++) {
    const monthStart = new Date(targetYear, month - 1, 1, 0, 0, 0, 0);
    const monthEnd = new Date(targetYear, month, 0, 23, 59, 59, 999);
    const monthStr = `${targetYear}-${month.toString().padStart(2, '0')}`;

    // Get bookings for this month
    const monthBookings = await this.bookingRepository.find({
      where: {
        roomId: In(roomIds),
        status: In(['pending', 'confirmed', 'checked_in']),
        checkInDate: LessThan(monthEnd),
        checkOutDate: MoreThan(monthStart)
      },
      select: ['roomId']
    });

    // Get unique booked room IDs for this month
    const bookedRoomIds = new Set(monthBookings.map(booking => booking.roomId));

    // Count available rooms (not booked in this month)
    const availableRoomsCount = filteredRooms.filter(
      room => !bookedRoomIds.has(room.id)
    ).length;

    // Track max availability
    if (availableRoomsCount > maxAvailabilityCount) {
      maxAvailabilityCount = availableRoomsCount;
      maxAvailabilityMonth = monthStr;
    }

    monthlyAvailability.push({
      month: monthStr,
      monthName: monthNamesEn[month - 1],
      monthNameAr: monthNamesAr[month - 1],
      availableRoomsCount,
      totalRoomsCount: filteredRooms.length,
      hasAvailability: availableRoomsCount > 0
    });
  }

  // Calculate summary
  const totalAvailableMonths = monthlyAvailability.filter(m => m.hasAvailability).length;

  return {
    building,
    year: targetYear,
    facilities: facilities || [],
    monthlyAvailability,
    summary: {
      totalRooms: filteredRooms.length,
      totalAvailableMonths,
      maxAvailabilityMonth,
      maxAvailabilityCount
    }
  };
}

/**
 * Generate empty monthly availability response
 */
private generateEmptyMonthlyAvailability(
  building: string,
  year: number,
  facilities?: string[]
): any {
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const monthNamesAr = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const monthlyAvailability = Array.from({ length: 12 }, (_, i) => ({
    month: `${year}-${(i + 1).toString().padStart(2, '0')}`,
    monthName: monthNamesEn[i],
    monthNameAr: monthNamesAr[i],
    availableRoomsCount: 0,
    totalRoomsCount: 0,
    hasAvailability: false
  }));

  return {
    building,
    year,
    facilities: facilities || [],
    monthlyAvailability,
    summary: {
      totalRooms: 0,
      totalAvailableMonths: 0,
      maxAvailabilityMonth: '',
      maxAvailabilityCount: 0
    }
  };
}

/**
 * Get rooms with specific facilities for a month
 */
async getRoomsWithFacilitiesForMonth(
  building: BuildingType,
  month: string,
  facilities?: string[],
  lang: string = 'en',
  currency: string = 'SAR'
): Promise<{
  month: string;
  totalRooms: number;
  availableRooms: Array<{
    id: string;
    name: string;
    nameAr: string;
    roomType: string;
    bedType: string;
    maxGuests: number;
    price: number;
    currency: string;
    image: string;
    facilities: Array<{
      id: string;
      name: string;
      nameAr: string;
    }>;
  }>;
}> {
  const monthDate = this.parseMonthDate(month);
  const monthStart = new Date(monthDate);
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const monthEnd = new Date(monthDate);
  monthEnd.setMonth(monthEnd.getMonth() + 1);
  monthEnd.setDate(0);
  monthEnd.setHours(23, 59, 59, 999);

  const buildingData = await this.buildingRepository.findOne({
    where: { type: building, isActive: true },
    relations: ['rooms', 'rooms.facilities']
  });

  if (!buildingData || !buildingData.rooms) {
    return {
      month,
      totalRooms: 0,
      availableRooms: []
    };
  }

  // Filter rooms by facilities
  let filteredRooms = buildingData.rooms.filter(room => room.isActive && room.isAvailable);

  if (facilities && facilities.length > 0) {
    filteredRooms = filteredRooms.filter(room =>
      room.facilities &&
      facilities.every(facilityId =>
        room.facilities.some(f => f.id === facilityId)
      )
    );
  }

  if (filteredRooms.length === 0) {
    return {
      month,
      totalRooms: 0,
      availableRooms: []
    };
  }

  const roomIds = filteredRooms.map(room => room.id);

  // Get bookings for this month
  const monthBookings = await this.bookingRepository.find({
    where: {
      roomId: In(roomIds),
      status: In(['pending', 'confirmed', 'checked_in']),
      checkInDate: LessThan(monthEnd),
      checkOutDate: MoreThan(monthStart)
    },
    select: ['roomId']
  });

  const bookedRoomIds = new Set(monthBookings.map(booking => booking.roomId));

  // Get available rooms (not booked in this month)
  const availableRooms = filteredRooms.filter(
    room => !bookedRoomIds.has(room.id)
  );

  // Map to response format
  const availableRoomsResponse = availableRooms.map(room => ({
    id: room.id,
    name: lang === 'ar' ? room.nameAr : room.nameEn,
    nameAr: room.nameAr,
    roomType: room.roomType,
    bedType: room.bedType,
    maxGuests: room.maxGuests,
    price: currency === 'SAR' ? Number(room.priceSar) : Number(room.priceUsd),
    currency: currency === 'SAR' ?
      (lang === 'ar' ? room.currencySarAr : room.currencySarEn) :
      (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn),
    image: room.mainImage,
    facilities: room.facilities?.map(facility => ({
      id: facility.id,
      name: lang === 'ar' ? facility.titleAr : facility.titleEn,
      nameAr: facility.titleAr
    })) || []
  }));

  return {
    month,
    totalRooms: filteredRooms.length,
    availableRooms: availableRoomsResponse
  };
}

/**
 * Get monthly availability for a specific room
 */
async getRoomMonthlyAvailability(
  roomId: string,
  year: number
): Promise<{
  roomId: string;
  roomName: string;
  roomNameAr: string;
  buildingType: string;
  year: number;
  monthlyAvailability: Array<{
    month: string; // "YYYY-MM"
    monthName: string;
    monthNameAr: string;
    isAvailable: boolean;
    totalBookingsInMonth: number;
    maxAllowedBookings: number;
    fullyBooked: boolean;
    bookingDetails?: Array<{
      bookingId: string;
      checkInDate: Date;
      checkOutDate: Date;
      status: string;
    }>;
  }>;
  summary: {
    totalMonthsAvailable: number;
    totalMonthsUnavailable: number;
    isRoomActive: boolean;
    isRoomAvailable: boolean;
    nextAvailableMonth?: string;
  };
}> {
  this.logger.debug(`Getting monthly availability for room: ${roomId}, year: ${year}`);

  // Validate year range (current year up to 1 year ahead)
  const currentYear = new Date().getFullYear();
  const maxAllowedYear = currentYear + 1;

  if (year < currentYear || year > maxAllowedYear) {
    throw new BadRequestException(
      `Year must be between ${currentYear} and ${maxAllowedYear}`
    );
  }

  // Get room details
  const room = await this.roomRepository.findOne({
    where: { id: roomId, isActive: true },
    relations: ['building']
  });

  if (!room) {
    throw new NotFoundException('Room not found');
  }

  // Get all bookings for this room in the specified year
  const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);
  const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);

  const bookings = await this.bookingRepository.find({
    where: {
      roomId,
      status: In(['pending', 'confirmed', 'checked_in']),
      checkInDate: LessThan(yearEnd),
      checkOutDate: MoreThan(yearStart)
    },
    order: { checkInDate: 'ASC' }
  });

  // Month names
  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const monthNamesAr = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  const monthlyAvailability = [];
  let totalMonthsAvailable = 0;
  let totalMonthsUnavailable = 0;
  let nextAvailableMonth: string | undefined;

  // Check each month
  for (let month = 1; month <= 12; month++) {
    const monthStart = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const monthEnd = new Date(year, month, 0, 23, 59, 59, 999);
    const monthStr = `${year}-${month.toString().padStart(2, '0')}`;

    // Filter bookings that affect this month
    const monthBookings = bookings.filter(booking =>
      booking.checkInDate < monthEnd && booking.checkOutDate > monthStart
    );

    // A room is considered booked for the entire month if ANY booking covers any part of it
    const isBooked = monthBookings.length > 0;
    const fullyBooked = isBooked && !room.isAvailable;

    // Check if room is available for this month
    const isAvailable = room.isAvailable && !isBooked;

    if (isAvailable && !nextAvailableMonth) {
      nextAvailableMonth = monthStr;
    }

    if (isAvailable) {
      totalMonthsAvailable++;
    } else {
      totalMonthsUnavailable++;
    }

    // Get booking details for this month
    const bookingDetails = monthBookings.map(booking => ({
      bookingId: booking.id,
      checkInDate: booking.checkInDate,
      checkOutDate: booking.checkOutDate,
      status: booking.status
    }));

    monthlyAvailability.push({
      month: monthStr,
      monthName: monthNamesEn[month - 1],
      monthNameAr: monthNamesAr[month - 1],
      isAvailable,
      totalBookingsInMonth: monthBookings.length,
      maxAllowedBookings: 1, // A room can only be booked once per time period
      fullyBooked,
      bookingDetails: bookingDetails.length > 0 ? bookingDetails : undefined
    });
  }

  return {
    roomId,
    roomName: room.nameEn,
    roomNameAr: room.nameAr,
    buildingType: room.buildingType,
    year,
    monthlyAvailability,
    summary: {
      totalMonthsAvailable,
      totalMonthsUnavailable,
      isRoomActive: room.isActive,
      isRoomAvailable: room.isAvailable,
      nextAvailableMonth
    }
  };
}

/**
 * Check if a room is available for specific months
 */
async checkRoomAvailabilityForMonths(
  roomId: string,
  months: string[]
): Promise<{
  roomId: string;
  roomName: string;
  roomNameAr: string;
  isAvailableForAllMonths: boolean;
  monthlyChecks: Array<{
    month: string;
    isAvailable: boolean;
    conflicts?: Array<{
      bookingId: string;
      checkInDate: Date;
      checkOutDate: Date;
      status: string;
    }>;
  }>;
  recommendations?: {
    alternativeMonths: string[];
    nextAvailableMonth?: string;
  };
}> {
  // Get room details
  const room = await this.roomRepository.findOne({
    where: { id: roomId, isActive: true }
  });

  if (!room) {
    throw new NotFoundException('Room not found');
  }

  if (!room.isAvailable) {
    // Room is not available at all
    const monthlyChecks = months.map(month => ({
      month,
      isAvailable: false,
      conflicts: [{
        bookingId: 'room-unavailable',
        checkInDate: new Date(),
        checkOutDate: new Date(),
        status: 'room_unavailable'
      }]
    }));

    return {
      roomId,
      roomName: room.nameEn,
      roomNameAr: room.nameAr,
      isAvailableForAllMonths: false,
      monthlyChecks
    };
  }

  // Parse months and get date ranges
  const monthRanges = months.map(month => {
    const date = this.parseMonthDate(month);
    const start = new Date(date);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);

    const end = new Date(date);
    end.setMonth(end.getMonth() + 1);
    end.setDate(0);
    end.setHours(23, 59, 59, 999);

    return { month, start, end };
  });

  // Get all bookings that might conflict
  const allStartDates = monthRanges.map(range => range.start);
  const allEndDates = monthRanges.map(range => range.end);

  const minStartDate = new Date(Math.min(...allStartDates.map(d => d.getTime())));
  const maxEndDate = new Date(Math.max(...allEndDates.map(d => d.getTime())));

  const conflictingBookings = await this.bookingRepository.find({
    where: {
      roomId,
      status: In(['pending', 'confirmed', 'checked_in']),
      checkInDate: LessThan(maxEndDate),
      checkOutDate: MoreThan(minStartDate)
    },
    order: { checkInDate: 'ASC' }
  });

  // Check each month
  const monthlyChecks = [];
  let isAvailableForAllMonths = true;

  for (const range of monthRanges) {
    const { month, start, end } = range;

    // Find bookings that conflict with this month
    const monthConflicts = conflictingBookings.filter(booking =>
      booking.checkInDate < end && booking.checkOutDate > start
    );

    const isAvailable = monthConflicts.length === 0;

    if (!isAvailable) {
      isAvailableForAllMonths = false;
    }

    monthlyChecks.push({
      month,
      isAvailable,
      conflicts: monthConflicts.length > 0 ? monthConflicts.map(booking => ({
        bookingId: booking.id,
        checkInDate: booking.checkInDate,
        checkOutDate: booking.checkOutDate,
        status: booking.status
      })) : undefined
    });
  }

  // Find alternative months if not all are available
  let recommendations;
  if (!isAvailableForAllMonths) {
    // Get next 6 months for recommendations
    const nextMonths = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() + i);
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
    });

    // Check which of these are available
    const alternativeChecks = await Promise.all(
      nextMonths.map(async (month) => {
        const date = this.parseMonthDate(month);
        const start = new Date(date);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);

        const end = new Date(date);
        end.setMonth(end.getMonth() + 1);
        end.setDate(0);
        end.setHours(23, 59, 59, 999);

        const conflicts = await this.bookingRepository.count({
          where: {
            roomId,
            status: In(['pending', 'confirmed', 'checked_in']),
            checkInDate: LessThan(end),
            checkOutDate: MoreThan(start)
          }
        });

        return { month, isAvailable: conflicts === 0 };
      })
    );

    const alternativeMonths = alternativeChecks
      .filter(check => check.isAvailable)
      .map(check => check.month);

    recommendations = {
      alternativeMonths,
      nextAvailableMonth: alternativeMonths[0]
    };
  }

  return {
    roomId,
    roomName: room.nameEn,
    roomNameAr: room.nameAr,
    isAvailableForAllMonths,
    monthlyChecks,
    recommendations
  };
}
}