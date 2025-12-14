import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, LessThan, MoreThan } from 'typeorm';
import { Building } from '../models/Building.entity';
import { Booking } from '../models/Booking.entity';
import { Rooms } from '../models/Room.entity';
import { BuildingType } from '../controllers/Buildings/requests/BuildingSearchDto';
import { Logger } from '../../lib/logger';
import { DateHelper } from '../../common/helpers/date.helper';
import { LocalizationHelper } from '../../common/helpers/localization.helper';
import { MONTH_NAMES_EN, MONTH_NAMES_AR, MAX_CONSECUTIVE_MONTHS } from '../../common/constants/month.constants';
import { BOOKING_STATUSES } from '../../common/constants/booking.constants';
import { mapUserFacilitiesToDbFilters } from '../controllers/Rooms/mappers/facility-mapping';
import { RoomMonthResponse } from '../controllers/Rooms/responses/CalendarAvailabilityResponse';
import { RoomWithCalendarResponse } from '../controllers/Rooms/responses/RoomFullResponse';
import { RoomMonthCalendarItem } from '../controllers/Rooms/responses/RoomMonthCalendarResponse';
import { RoomDetails } from '../controllers/Rooms/responses/RoomFullResponse';
import { FACILITY_MAPPING} from '../controllers/Rooms/mappers/facility-mapping';
import { UserFacility } from '../controllers/Rooms/enums/facility.enum';



@Injectable()
export class AvailabilityService {
  private logger: Logger;

  constructor(
    @InjectRepository(Building) private buildingRepository: Repository<Building>,
    @InjectRepository(Booking) private bookingRepository: Repository<Booking>,
    @InjectRepository(Rooms) private roomRepository: Repository<Rooms>
  ) {
    this.logger = new Logger('AvailabilityService');
  }

  // ============ Building Availability ============
  async getBuildingAvailability(
    building: BuildingType,
    checkinMonth?: string,
    checkoutMonth?: string
  ) {
    this.logger.debug(`Getting availability for building: ${building}`, { checkinMonth, checkoutMonth });

    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData?.rooms) {
      return { totalRooms: 0, availableRooms: 0, bookedRooms: 0, unavailableRoomIds: [], availabilityPercentage: 0 };
    }

    const totalRooms = buildingData.rooms.length;

    if (!checkinMonth || !checkoutMonth) {
      return this.getBasicAvailability(buildingData.rooms, totalRooms);
    }

    const checkin = DateHelper.parseMonthDate(checkinMonth);
    const checkout = DateHelper.parseMonthDate(checkoutMonth);
    DateHelper.validateDateRange(checkin, checkout);

    return this.getAvailabilityForPeriod(buildingData.rooms, checkin, checkout, totalRooms);
  }

  private getBasicAvailability(rooms: Rooms[], totalRooms: number) {
    const availableRooms = rooms.filter(r => r.isAvailable).length;
    const unavailableRoomIds = rooms.filter(r => !r.isAvailable).map(r => r.id);
    const availabilityPercentage = totalRooms > 0 ? Math.round((availableRooms / totalRooms) * 100) : 0;

    return { totalRooms, availableRooms, bookedRooms: totalRooms - availableRooms, unavailableRoomIds, availabilityPercentage };
  }

  private async getAvailabilityForPeriod(rooms: Rooms[], checkin: Date, checkout: Date, totalRooms: number) {
    const roomIds = rooms.map(r => r.id);
    const conflictingBookings = await this.getConflictingBookings(roomIds, checkin, checkout);
    const bookedRoomIds = new Set(conflictingBookings.map(b => b.roomId).filter(Boolean));

    const availableRooms = rooms.filter(r => r.isAvailable && !bookedRoomIds.has(r.id)).length;
    const unavailableRoomIds = rooms.filter(r => !r.isAvailable || bookedRoomIds.has(r.id)).map(r => r.id);
    const availabilityPercentage = totalRooms > 0 ? Math.round((availableRooms / totalRooms) * 100) : 0;

    this.logger.info(`Availability: ${availableRooms}/${totalRooms} rooms available`);
    return { totalRooms, availableRooms, bookedRooms: totalRooms - availableRooms, unavailableRoomIds, availabilityPercentage };
  }

  // ============ Room Availability ============
  async checkRoomAvailability(roomId: string, checkinMonth: string, checkoutMonth: string) {
    const room = await this.roomRepository.findOne({ where: { id: roomId, isActive: true } });
    if (!room) throw new BadRequestException('Room not found');
    if (!room.isAvailable) return { isAvailable: false };

    const checkin = DateHelper.parseMonthDate(checkinMonth);
    const checkout = DateHelper.parseMonthDate(checkoutMonth);
    DateHelper.validateDateRange(checkin, checkout);

    const conflictingBookings = await this.bookingRepository.find({
      where: {
        roomId,
        status: In(BOOKING_STATUSES),
        checkInDate: LessThan(checkout),
        checkOutDate: MoreThan(checkin)
      },
      order: { checkInDate: 'ASC' }
    });

    if (conflictingBookings.length === 0) return { isAvailable: true };

    const conflicts = conflictingBookings.map(b => ({
      bookingId: b.id,
      checkinMonth: b.checkInDate,
      checkoutMonth: b.checkOutDate,
      status: b.status
    }));

    return { isAvailable: false, conflicts };
  }

  async getRoomWithCalendar(roomId: string): Promise<RoomWithCalendarResponse> {
  const room = await this.roomRepository.findOne({
    where: { id: roomId, isActive: true },
    relations: ['building'] // Add building relation if needed
  });

  if (!room) {
    throw new NotFoundException('Room not found');
  }

  // Get calendar months
  const calendar = await this.getRoomCalendarForNext12Months(roomId);

  // Format room details
  const roomDetails = this.formatRoomDetails(room);

  return new RoomWithCalendarResponse(roomDetails, calendar);
}

private formatRoomDetails(room: Rooms): RoomDetails {
  // Get price from the appropriate field - ensure it's a number
  const priceSAR = this.parsePrice(room.priceSar);

  // Calculate USD price (example: 1 USD = 3.75 SAR)
  const exchangeRate = 3.75;
  const priceUSD = priceSAR / exchangeRate;

  // Format prices to 2 decimal places
  const formattedPriceSAR = parseFloat(priceSAR.toFixed(2));
  const formattedPriceUSD = parseFloat(priceUSD.toFixed(2));
  const isAvailable = room.isAvailable !== undefined ? room.isAvailable : true;

  return new RoomDetails(
    room.id,
    room.nameEn,
    room.nameAr,
    room.building?.type || 'el_souq',
    room.roomType || 'deluxe',
    room.bedType || 'queen_bed',
    room.maxGuests || 2,
    room.roomCount || 1,
    isAvailable,
    room.season || 'medium',
    formattedPriceSAR,
    formattedPriceUSD,
    'SAR',
    'ر.س',
    'USD',
    'دولار',
    room.mainImage || 'https://example.com/image.jpg',
    room.showScreen || true,
    room.showDosh || false,
    room.showWifi || true
  );
}

// Helper method to parse price from string or number
private parsePrice(price: any): number {
  if (typeof price === 'number') {
    return price;
  }

  if (typeof price === 'string') {
    // Remove any non-numeric characters except decimal point
    const numericString = price.replace(/[^0-9.]/g, '');
    const parsed = parseFloat(numericString);
    return isNaN(parsed) ? 0 : parsed;
  }

  // If price is null, undefined, or other types
  return 0;
}

  // ============ Available Rooms for Period ============
  async getAvailableRoomsForPeriod(building: BuildingType, checkinMonth: string, checkoutMonth: string, filters?: any) {
    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms', 'rooms.facilities']
    });

    if (!buildingData?.rooms) {
      return { rooms: [], totalAvailable: 0, totalRooms: 0, availabilityPercentage: 0 };
    }

    const checkin = DateHelper.parseMonthDate(checkinMonth);
    const checkout = DateHelper.parseMonthDate(checkoutMonth);
    DateHelper.validateDateRange(checkin, checkout);

    const roomIds = buildingData.rooms.map(r => r.id);
    const conflictingBookings = await this.getConflictingBookings(roomIds, checkin, checkout);
    const bookedRoomIds = new Set(conflictingBookings.map(b => b.roomId).filter(Boolean));

    let availableRooms = buildingData.rooms.filter(r => r.isActive && r.isAvailable && !bookedRoomIds.has(r.id));
    availableRooms = this.applyFilters(availableRooms, filters);

    const totalRooms = buildingData.rooms.length;
    const availabilityPercentage = totalRooms > 0 ? Math.round((availableRooms.length / totalRooms) * 100) : 0;

    return { rooms: availableRooms, totalAvailable: availableRooms.length, totalRooms, availabilityPercentage };
  }

  private applyFilters(rooms: Rooms[], filters?: any): Rooms[] {
    if (!filters) return rooms;

    let filtered = rooms;
    if (filters.roomType) filtered = filtered.filter(r => r.roomType === filters.roomType);
    if (filters.bedType) filtered = filtered.filter(r => r.bedType === filters.bedType);
    if (filters.minGuests) filtered = filtered.filter(r => r.maxGuests >= filters.minGuests);
    if (filters.maxPriceSar) filtered = filtered.filter(r => r.priceSar <= filters.maxPriceSar);
    if (filters.facilities?.length > 0) {
      filtered = filtered.filter(r =>
        r.facilities && filters.facilities.every(fId => r.facilities.some(f => f.id === fId))
      );
    }
    return filtered;
  }

  // ============ Calendar Availability ============

  async getCalendarAvailabilityByMonth(
    building: BuildingType,
    selectedMonths: string[],
    facilities?: string[],
    lang = 'en',
    currency = 'SAR'
  ) {
    if (!selectedMonths?.length) {
      throw new BadRequestException('No months selected');
    }

    const buildingData = await this.buildingRepository.findOne({
    where: { type: building, isActive: true },
    relations: ['rooms', 'rooms.facilities']
  });


  if (!buildingData?.rooms) {
    return { building, months: this.createEmptyMonthsResponse(selectedMonths, lang) };
  }

  const allRooms = await this.roomRepository.find({
  where: { buildingType: building, isAvailable: true }
});

// Compare with buildingData.rooms
const missingRoomIds = allRooms
  .map(r => r.id)
  .filter(id => !buildingData?.rooms?.some(br => br.id === id));



    // Map user facilities to database filters
    const dbFilters = mapUserFacilitiesToDbFilters(facilities || []);

    const monthsData = await Promise.all(
      selectedMonths.map((monthStr, idx) =>
      this.processMonth(monthStr, idx, buildingData.rooms, facilities || [], lang, currency)
      )
    );

    return { building, months: monthsData };
  }

async getRoomCalendarForNext12Months(roomId: string, lang: string = 'en'): Promise<RoomMonthCalendarItem[]> {
  const room = await this.roomRepository.findOne({
    where: { id: roomId, isActive: true }
  });

  if (!room) {
    throw new NotFoundException('Room not found');
  }

  // Generate next 12 months starting from current month
  const months = this.generateNext12Months();
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-indexed

  const monthsData: RoomMonthCalendarItem[] = [];

  // Get all bookings for the room in the next 12 months
  const yearEnd = new Date(currentYear + 1, currentMonth, 31, 23, 59, 59, 999);
  const bookings = await this.bookingRepository.find({
    where: {
      roomId,
      status: In(BOOKING_STATUSES),
      checkInDate: LessThan(yearEnd),
      checkOutDate: MoreThan(currentDate)
    },
    order: { checkInDate: 'ASC' }
  });

  // Process each month
  for (let i = 0; i < 12; i++) {
    const totalMonth = currentMonth + i;
    const year = currentYear + Math.floor(totalMonth / 12);
    const monthNumber = (totalMonth % 12) + 1; // 1-indexed month
    const monthStr = `${year}-${monthNumber.toString().padStart(2, '0')}`;

    // Get month boundaries
    const monthStart = DateHelper.getMonthStart(year, monthNumber);
    const monthEnd = DateHelper.getMonthEnd(year, monthNumber);

    // Check if room is generally available
    const isRoomAvailable = room.isAvailable;

    // Check if there are bookings for this month
    const monthBookings = bookings.filter(b =>
      b.checkInDate < monthEnd && b.checkOutDate > monthStart
    );

    // Determine if month is disabled
    let disabled = false;
    let disabledReason = '';

    if (!isRoomAvailable) {
      disabled = true;
      disabledReason = 'Room is currently unavailable';
    } else if (monthBookings.length > 0) {
      // Check if the room is fully booked for the entire month
      const isFullyBooked = this.isRoomFullyBookedForMonth(monthBookings, monthStart, monthEnd);
      if (isFullyBooked) {
        disabled = true;
        disabledReason = 'Room is fully booked for this month';
      }
    }

    // Get localized month name
    const monthNames = lang === 'ar' ? MONTH_NAMES_AR : MONTH_NAMES_EN;
    const monthIndex = monthNumber - 1;

    // Use Arabic month names if needed
    const arabicMonthNames = MONTH_NAMES_AR; // Define this constant somewhere

    monthsData.push(new RoomMonthCalendarItem(
      monthStr,
      i, // 0-11 index for the 12-month period
      monthNames[monthIndex],
      arabicMonthNames[monthIndex],
      year,
      disabled,
      disabled ? disabledReason : undefined
    ));
  }

  return monthsData;
}

  // ============ Monthly Availability by Facilities ============
  async getMonthlyAvailabilityByFacilities(building: BuildingType, facilities?: string[], year?: number, lang = 'en') {
    const targetYear = year || new Date().getFullYear();
    DateHelper.validateYearRange(targetYear, new Date().getFullYear());

    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms', 'rooms.facilities']
    });

    if (!buildingData?.rooms) {
      return this.generateEmptyMonthlyAvailability(building, targetYear, facilities);
    }

    let filteredRooms = buildingData.rooms.filter(r => r.isActive && r.isAvailable);

    if (facilities?.length) {
      filteredRooms = filteredRooms.filter(r =>
        r.facilities && facilities.every(fId => r.facilities.some(f => f.id === fId))
      );
    }

    if (filteredRooms.length === 0) {
      return this.generateEmptyMonthlyAvailability(building, targetYear, facilities);
    }

    const roomIds = filteredRooms.map(r => r.id);
    const monthlyAvailability = [];
    let maxAvailabilityCount = 0;
    let maxAvailabilityMonth = '';

    for (let month = 1; month <= 12; month++) {
      const monthStart = DateHelper.getMonthStart(targetYear, month);
      const monthEnd = DateHelper.getMonthEnd(targetYear, month);
      const monthStr = `${targetYear}-${month.toString().padStart(2, '0')}`;

      const monthBookings = await this.bookingRepository.find({
        where: {
          roomId: In(roomIds),
          status: In(BOOKING_STATUSES),
          checkInDate: LessThan(monthEnd),
          checkOutDate: MoreThan(monthStart)
        },
        select: ['roomId']
      });

      const bookedRoomIds = new Set(monthBookings.map(b => b.roomId));
      const availableRoomsCount = filteredRooms.filter(r => !bookedRoomIds.has(r.id)).length;

      if (availableRoomsCount > maxAvailabilityCount) {
        maxAvailabilityCount = availableRoomsCount;
        maxAvailabilityMonth = monthStr;
      }

      monthlyAvailability.push({
        month: monthStr,
        monthName: MONTH_NAMES_EN[month - 1],
        monthNameAr: MONTH_NAMES_AR[month - 1],
        availableRoomsCount,
        totalRoomsCount: filteredRooms.length,
        hasAvailability: availableRoomsCount > 0
      });
    }

    return {
      building,
      year: targetYear,
      facilities: facilities || [],
      monthlyAvailability,
      summary: {
        totalRooms: filteredRooms.length,
        totalAvailableMonths: monthlyAvailability.filter(m => m.hasAvailability).length,
        maxAvailabilityMonth,
        maxAvailabilityCount
      }
    };
  }

  private generateEmptyMonthlyAvailability(building: string, year: number, facilities?: string[]) {
    const monthlyAvailability = Array.from({ length: 12 }, (_, i) => ({
      month: `${year}-${(i + 1).toString().padStart(2, '0')}`,
      monthName: MONTH_NAMES_EN[i],
      monthNameAr: MONTH_NAMES_AR[i],
      availableRoomsCount: 0,
      totalRoomsCount: 0,
      hasAvailability: false
    }));

    return {
      building,
      year,
      facilities: facilities || [],
      monthlyAvailability,
      summary: { totalRooms: 0, totalAvailableMonths: 0, maxAvailabilityMonth: '', maxAvailabilityCount: 0 }
    };
  }

  // ============ Rooms with Facilities for Month ============
  async getRoomsWithFacilitiesForMonth(building: BuildingType, month: string, facilities?: string[], lang = 'en', currency = 'SAR') {
    const monthDate = DateHelper.parseMonthDate(month);
    const monthStart = DateHelper.getMonthStart(monthDate.getFullYear(), monthDate.getMonth() + 1);
    const monthEnd = DateHelper.getMonthEnd(monthDate.getFullYear(), monthDate.getMonth() + 1);

    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms', 'rooms.facilities']
    });

    if (!buildingData?.rooms) return { month, totalRooms: 0, availableRooms: [] };

    let filteredRooms = buildingData.rooms.filter(r => r.isActive && r.isAvailable);

    if (facilities?.length) {
      filteredRooms = filteredRooms.filter(r =>
        r.facilities && facilities.every(fId => r.facilities.some(f => f.id === fId))
      );
    }

    if (filteredRooms.length === 0) return { month, totalRooms: 0, availableRooms: [] };

    const roomIds = filteredRooms.map(r => r.id);
    const monthBookings = await this.bookingRepository.find({
      where: {
        roomId: In(roomIds),
        status: In(BOOKING_STATUSES),
        checkInDate: LessThan(monthEnd),
        checkOutDate: MoreThan(monthStart)
      },
      select: ['roomId']
    });

    const bookedRoomIds = new Set(monthBookings.map(b => b.roomId));
    const availableRooms = filteredRooms.filter(r => !bookedRoomIds.has(r.id));

    const availableRoomsResponse = availableRooms.map(r => ({
      id: r.id,
      name: LocalizationHelper.getLocalizedField(r, 'name', lang),
      nameAr: r.nameAr,
      roomType: r.roomType,
      bedType: r.bedType,
      maxGuests: r.maxGuests,
      price: LocalizationHelper.getLocalizedPrice(r, currency),
      currency: LocalizationHelper.getLocalizedCurrency(r, lang, currency),
      image: r.mainImage,
      facilities: r.facilities?.map(f => ({
        id: f.id,
        name: LocalizationHelper.getLocalizedField(f, 'title', lang),
        nameAr: f.titleAr
      })) || []
    }));

    return { month, totalRooms: filteredRooms.length, availableRooms: availableRoomsResponse };
  }

  // ============ Room Monthly Availability ============
  async getRoomMonthlyAvailability(roomId: string, year: number) {
    DateHelper.validateYearRange(year, new Date().getFullYear());

    const room = await this.roomRepository.findOne({ where: { id: roomId, isActive: true }, relations: ['building'] });
    if (!room) throw new NotFoundException('Room not found');

    const yearStart = new Date(year, 0, 1, 0, 0, 0, 0);
    const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999);

    const bookings = await this.bookingRepository.find({
      where: { roomId, status: In(BOOKING_STATUSES), checkInDate: LessThan(yearEnd), checkOutDate: MoreThan(yearStart) },
      order: { checkInDate: 'ASC' }
    });

    const monthlyAvailability = [];
    let totalMonthsAvailable = 0;
    let totalMonthsUnavailable = 0;
    let nextAvailableMonth: string | undefined;

    for (let month = 1; month <= 12; month++) {
      const monthStart = DateHelper.getMonthStart(year, month);
      const monthEnd = DateHelper.getMonthEnd(year, month);
      const monthStr = `${year}-${month.toString().padStart(2, '0')}`;

      const monthBookings = bookings.filter(b => b.checkInDate < monthEnd && b.checkOutDate > monthStart);
      const isBooked = monthBookings.length > 0;
      const isAvailable = room.isAvailable && !isBooked;

      if (isAvailable && !nextAvailableMonth) nextAvailableMonth = monthStr;
      if (isAvailable) totalMonthsAvailable++; else totalMonthsUnavailable++;

      const bookingDetails = monthBookings.map(b => ({
        bookingId: b.id,
        checkInDate: b.checkInDate,
        checkOutDate: b.checkOutDate,
        status: b.status
      }));

      monthlyAvailability.push({
        month: monthStr,
        monthName: MONTH_NAMES_EN[month - 1],
        monthNameAr: MONTH_NAMES_AR[month - 1],
        isAvailable,
        totalBookingsInMonth: monthBookings.length,
        maxAllowedBookings: 1,
        fullyBooked: isBooked && !room.isAvailable,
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
      summary: { totalMonthsAvailable, totalMonthsUnavailable, isRoomActive: room.isActive, isRoomAvailable: room.isAvailable, nextAvailableMonth }
    };
  }

  // ============ Check Room Availability for Months ============
  async checkRoomAvailabilityForMonths(roomId: string, months: string[]) {
    const room = await this.roomRepository.findOne({ where: { id: roomId, isActive: true } });
    if (!room) throw new NotFoundException('Room not found');

    if (!room.isAvailable) {
      const monthlyChecks = months.map(m => ({
        month: m,
        isAvailable: false,
        conflicts: [{ bookingId: 'room-unavailable', checkInDate: new Date(), checkOutDate: new Date(), status: 'room_unavailable' }]
      }));
      return { roomId, roomName: room.nameEn, roomNameAr: room.nameAr, isAvailableForAllMonths: false, monthlyChecks };
    }

    const monthRanges = months.map(m => {
      const date = DateHelper.parseMonthDate(m);
      return { month: m, start: DateHelper.getMonthStart(date.getFullYear(), date.getMonth() + 1), end: DateHelper.getMonthEnd(date.getFullYear(), date.getMonth() + 1) };
    });

    const minStartDate = new Date(Math.min(...monthRanges.map(r => r.start.getTime())));
    const maxEndDate = new Date(Math.max(...monthRanges.map(r => r.end.getTime())));

    const conflictingBookings = await this.bookingRepository.find({
      where: { roomId, status: In(BOOKING_STATUSES), checkInDate: LessThan(maxEndDate), checkOutDate: MoreThan(minStartDate) },
      order: { checkInDate: 'ASC' }
    });

    const monthlyChecks = [];
    let isAvailableForAllMonths = true;

    for (const range of monthRanges) {
      const monthConflicts = conflictingBookings.filter(b => b.checkInDate < range.end && b.checkOutDate > range.start);
      const isAvailable = monthConflicts.length === 0;
      if (!isAvailable) isAvailableForAllMonths = false;

      monthlyChecks.push({
        month: range.month,
        isAvailable,
        conflicts: monthConflicts.length > 0 ? monthConflicts.map(b => ({ bookingId: b.id, checkInDate: b.checkInDate, checkOutDate: b.checkOutDate, status: b.status })) : undefined
      });
    }

    let recommendations;
    if (!isAvailableForAllMonths) {
      const nextMonths = Array.from({ length: 6 }, (_, i) => {
        const date = new Date();
        date.setMonth(date.getMonth() + i);
        return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      });

      const alternativeChecks = await Promise.all(
        nextMonths.map(async m => {
          const date = DateHelper.parseMonthDate(m);
          const start = DateHelper.getMonthStart(date.getFullYear(), date.getMonth() + 1);
          const end = DateHelper.getMonthEnd(date.getFullYear(), date.getMonth() + 1);
          const conflicts = await this.bookingRepository.count({ where: { roomId, status: In(BOOKING_STATUSES), checkInDate: LessThan(end), checkOutDate: MoreThan(start) } });
          return { month: m, isAvailable: conflicts === 0 };
        })
      );

      recommendations = {
        alternativeMonths: alternativeChecks.filter(c => c.isAvailable).map(c => c.month),
        nextAvailableMonth: alternativeChecks.find(c => c.isAvailable)?.month
      };
    }

    return { roomId, roomName: room.nameEn, roomNameAr: room.nameAr, isAvailableForAllMonths, monthlyChecks, recommendations };
  }

  // ============ Helper Methods ============
  private getConflictingBookings(roomIds: string[], startDate: Date, endDate: Date): Promise<Array<{ roomId: string }>> {
    return this.bookingRepository
      .createQueryBuilder('booking')
      .where('booking.roomId IN (:...roomIds)', { roomIds })
      .andWhere('booking.status IN (:...statuses)', { statuses: BOOKING_STATUSES })
      .andWhere('(booking.checkInDate <= :endDate AND booking.checkOutDate >= :startDate)', { startDate, endDate })
      .select(['booking.roomId'])
      .getMany();
  }

  // private validateSelectedMonths(selectedMonths: string[]): void {
  //   if (!selectedMonths?.length) throw new BadRequestException('No months selected');
  //   if (selectedMonths.length > MAX_CONSECUTIVE_MONTHS) throw new BadRequestException(`Maximum ${MAX_CONSECUTIVE_MONTHS} consecutive months allowed`);

  //   const monthDates = selectedMonths.map(m => {
  //     const date = DateHelper.parseMonthDate(m);
  //     return { original: m, year: date.getFullYear(), month: date.getMonth() };
  //   }).sort((a, b) => a.year - b.year || a.month - b.month);

  //   for (let i = 1; i < monthDates.length; i++) {
  //     const current = monthDates[i];
  //     const previous = monthDates[i - 1];
  //     let expectedYear = previous.year;
  //     let expectedMonth = previous.month + 1;

  //     if (expectedMonth === 12) {
  //       expectedMonth = 0;
  //       expectedYear++;
  //     }

  //     if (current.year !== expectedYear || current.month !== expectedMonth) {
  //       throw new BadRequestException(`Selected months must be consecutive. Gap between ${previous.original} and ${current.original}`);
  //     }
  //   }
  // }

  async getMonthlyAvailabilityCalendar(building: BuildingType, year: number, month: number) {
    const buildingData = await this.buildingRepository.findOne({
      where: { type: building, isActive: true },
      relations: ['rooms']
    });

    if (!buildingData?.rooms) {
      return { month: `${year}-${month.toString().padStart(2, '0')}`, year, totalRooms: 0, dailyAvailability: [] };
    }

    const totalRooms = buildingData.rooms.length;
    const roomIds = buildingData.rooms.map(r => r.id);
    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0);

    const monthBookings = await this.bookingRepository.find({
      where: {
        roomId: In(roomIds),
        status: In(BOOKING_STATUSES),
        checkInDate: LessThan(endOfMonth),
        checkOutDate: MoreThan(startOfMonth)
      }
    });

    const dailyAvailability = [];
    const currentDate = new Date(startOfMonth);

    while (currentDate <= endOfMonth) {
      const bookedRoomsOnDate = this.countBookedRoomsOnDate(monthBookings, roomIds, currentDate);
      dailyAvailability.push({
        date: new Date(currentDate),
        availableRooms: Math.max(0, totalRooms - bookedRoomsOnDate),
        bookedRooms: bookedRoomsOnDate
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return { month: `${year}-${month.toString().padStart(2, '0')}`, year, totalRooms, dailyAvailability };
  }

  private countBookedRoomsOnDate(bookings: Booking[], roomIds: string[], date: Date): number {
    return bookings.filter(b => b.checkInDate <= date && b.checkOutDate > date && b.roomId && roomIds.includes(b.roomId)).length;
  }
private async processMonth(
  monthStr: string,
  index: number,
  rooms: Rooms[],
  userFacilities: string[],
  lang: string,
  currency: string
) {
  const [year, month] = monthStr.split('-').map(Number);
  const startDate = DateHelper.getMonthStart(year, month);
  const endDate = DateHelper.getMonthEnd(year, month);
  const monthLabel = this.getMonthLabel(monthStr, lang);

  const roomIds = rooms.map(r => r.id);
  const conflictingBookings = await this.getConflictingBookings(roomIds, startDate, endDate);
  const bookedRoomIds = new Set(conflictingBookings.map(b => b.roomId).filter(Boolean));

  let availableRooms = rooms.filter(r => r.isAvailable && !bookedRoomIds.has(r.id));

  // Apply facility filters if any exist
  if (userFacilities && userFacilities.length > 0) {
    availableRooms = availableRooms.filter(room => {
      const roomFacilityTypes = room.facilities ? room.facilities.map(f => f.facilityType) : [];
      const roomFacilityIds = room.facilities ? room.facilities.map(f => f.id) : [];

      // Check each requested facility category separately
      return userFacilities.every(userFacility => {
        const mapping = FACILITY_MAPPING[userFacility as UserFacility];
        if (!mapping) return false;

        // Check room property (e.g., showWifi)
        if (mapping.isRoomProperty && room[mapping.isRoomProperty] !== true) {
          return false;
        }

        // Check facility types - room needs at least ONE of the types for this facility category
        if (mapping.dbFacilityTypes.length > 0) {
          const hasType = mapping.dbFacilityTypes.some(type =>
    roomFacilityTypes.includes(type as any)
          );
          if (!hasType) return false;
        }

        // Check facility IDs - room needs at least ONE of the IDs for this facility category
        if (mapping.dbFacilityIds.length > 0) {
          const hasId = mapping.dbFacilityIds.some(id =>
            roomFacilityIds.includes(id)
          );
          if (!hasId) return false;
        }

        return true;
      });
    });
  }

  // Format rooms according to RoomMonthResponse
  const roomsResponse = availableRooms.map(room => {
    // Get price based on currency
    const price = currency === 'USD' ? room.priceUsd : room.priceSar;
    const priceCurrency = currency === 'USD' ?
      (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn) :
      (lang === 'ar' ? room.currencySarAr : room.currencySarEn);

    // Format price string
    const priceString = lang === 'ar' ?
      `${price} ${priceCurrency}` :
      `${priceCurrency} ${price}`;

    return new RoomMonthResponse(
      room.id,
      lang === 'ar' ? room.nameAr : room.nameEn,
      room.roomType,
      room.bedType,
      room.maxGuests,
      room.roomCount,
      room.isAvailable && !bookedRoomIds.has(room.id),
      room.season,
      priceString,
      priceCurrency,
      room.mainImage,
      room.showScreen,
      room.showDosh,
      room.showWifi
    );
  });

  return {
    id: monthStr,
    monthIndex: index,
    label: monthLabel,
    year,
    roomsCount: roomsResponse.length,
    rooms: roomsResponse
  };
}

  private getMonthInfo(date: Date, lang: string): { label: string } {
    const monthIndex = date.getMonth();
    return { label: lang === 'ar' ? MONTH_NAMES_AR[monthIndex] : MONTH_NAMES_EN[monthIndex] };
  }

  private createEmptyMonthsResponse(selectedMonths: string[], lang: string) {
    return selectedMonths.map((monthStr, index) => {
      const [year, month] = monthStr.split('-').map(Number);
      const monthInfo = this.getMonthInfo(new Date(year, month - 1), lang);
      return { id: monthStr, monthIndex: index, label: monthInfo.label, year, roomsCount: 0, rooms: [] };
    });
  }

  // Helper method to generate next 12 months
private generateNext12Months(): string[] {
  const months: string[] = [];
  const monthLabels = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  const currentDate = new Date();

  for (let i = 0; i < 12; i++) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    months.push(`${year}-${month}`);
  }

  return months;
}

private getMonthLabel(monthStr: string, lang: string = 'en'): string {
  const [year, month] = monthStr.split('-').map(Number);
  const monthIndex = month - 1;

  const monthLabels = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  return monthLabels[monthIndex];
}

// Helper method to check if room is fully booked for a month
private isRoomFullyBookedForMonth(bookings: Booking[], monthStart: Date, monthEnd: Date): boolean {
  // Sort bookings by check-in date
  const sortedBookings = [...bookings].sort((a, b) =>
    a.checkInDate.getTime() - b.checkInDate.getTime()
  );

  // Check for coverage of the entire month
  let currentDate = new Date(monthStart);

  for (const booking of sortedBookings) {
    if (booking.checkInDate > currentDate) {
      // Gap found - room is available for some days
      return false;
    }

    if (booking.checkOutDate > currentDate) {
      currentDate = new Date(booking.checkOutDate);
    }

    if (currentDate >= monthEnd) {
      // Entire month is covered by bookings
      return true;
    }
  }

  // If we reach here, there are gaps or not enough bookings to cover the month
  return currentDate >= monthEnd;
}
}