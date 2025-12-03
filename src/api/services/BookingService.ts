import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Booking, BookingRoom, BookingPackage } from '../models/Booking.entity';
import { Rooms } from '../models/Room.entity';
import { Package } from '../models/Package.entity';
import { User } from '../models/User.entity';
import { CreateBookingDto } from '../controllers/Bookings/requests/CreateBookingDto';
import { Logger } from '../../lib/logger';

@Injectable()
export class BookingService {
  private logger: Logger;

  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(BookingRoom)
    private bookingRoomRepository: Repository<BookingRoom>,
    @InjectRepository(BookingPackage)
    private bookingPackageRepository: Repository<BookingPackage>,
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
    @InjectRepository(Package)
    private packageRepository: Repository<Package>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {
    this.logger = new Logger('BookingService');
  }

  async createBooking(userId: string, createBookingDto: CreateBookingDto): Promise<Booking> {
    // Check if user exists
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate dates
    const checkinMonth = new Date(createBookingDto.checkinMonth);
    const checkoutMonth = new Date(createBookingDto.checkoutMonth);

    if (checkinMonth >= checkoutMonth) {
      throw new BadRequestException('Checkout month must be after checkin month');
    }

    if (checkinMonth < new Date()) {
      throw new BadRequestException('Checkin month cannot be in the past');
    }

    // Calculate number of months
    const numberOfMonths = this.calculateMonthsDifference(checkinMonth, checkoutMonth);

    // Validate number of months (e.g., max 12 months)
    if (numberOfMonths > 12) {
      throw new BadRequestException('Maximum booking period is 12 months');
    }

    // Get all rooms and validate availability
    const roomIds = createBookingDto.rooms.map(room => room.roomId);
    const rooms = await this.roomRepository.find({
      where: {
        id: In(roomIds),
        isActive: true,
        isAvailable: true
      }
    });

    if (rooms.length !== roomIds.length) {
      const foundRoomIds = rooms.map(room => room.id);
      const missingRoomIds = roomIds.filter(id => !foundRoomIds.includes(id));
      throw new BadRequestException(`Some rooms are not available or not found: ${missingRoomIds.join(', ')}`);
    }

    // Validate room capacity
    const totalGuests = createBookingDto.numberOfGuests;
    const totalRoomCapacity = rooms.reduce((sum, room) => {
      const roomItem = createBookingDto.rooms.find(r => r.roomId === room.id);
      return sum + (room.maxGuests * (roomItem?.quantity || 0));
    }, 0);

    if (totalGuests > totalRoomCapacity) {
      throw new BadRequestException(`Selected rooms can only accommodate ${totalRoomCapacity} guests, but ${totalGuests} guests requested`);
    }

    // Check for existing bookings for these rooms in the same period using QueryBuilder
    const existingBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoin('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id IN (:...roomIds)', { roomIds })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('(booking.checkin_month < :checkout AND booking.checkout_month > :checkin)', {
        checkin: checkinMonth,
        checkout: checkoutMonth
      })
      .getMany();

    if (existingBookings.length > 0) {
      // Find which rooms are already booked
      const bookedRooms = new Set<string>();
      existingBookings.forEach(booking => {
        booking.bookingRooms?.forEach(br => {
          if (br.roomId) bookedRooms.add(br.roomId);
        });
      });

      throw new BadRequestException(
        `Some rooms are already booked for selected period: ${Array.from(bookedRooms).join(', ')}`
      );
    }

    // Get packages if any
    let packages: Package[] = [];
    if (createBookingDto.packages && createBookingDto.packages.length > 0) {
      const packageIds = createBookingDto.packages.map(pkg => pkg.packageId);
      packages = await this.packageRepository.find({
        where: {
          id: In(packageIds),
          isActive: true
        }
      });

      if (packages.length !== packageIds.length) {
        const foundPackageIds = packages.map(pkg => pkg.id);
        const missingPackageIds = packageIds.filter(id => !foundPackageIds.includes(id));
        throw new BadRequestException(`Some packages are not found: ${missingPackageIds.join(', ')}`);
      }
    }

    // Calculate total amount
    let totalAmount = 0;

    // Calculate room costs
    const roomCosts = await Promise.all(
      createBookingDto.rooms.map(async (roomItem) => {
        const room = rooms.find(r => r.id === roomItem.roomId);
        if (!room) throw new BadRequestException(`Room ${roomItem.roomId} not found`);

        const pricePerMonth = room.priceSar; // Use SAR as base currency
        const roomTotal = pricePerMonth * numberOfMonths * roomItem.quantity;
        totalAmount += roomTotal;

        return {
          room,
          quantity: roomItem.quantity,
          pricePerMonth,
          roomTotal
        };
      })
    );

    // Calculate package costs
    const packageCosts = [];
    if (createBookingDto.packages) {
      for (const pkgItem of createBookingDto.packages) {
        const pkg = packages.find(p => p.id === pkgItem.packageId);
        if (!pkg) throw new BadRequestException(`Package ${pkgItem.packageId} not found`);

        const packagePrice = pkg.priceSar; // Use SAR as base currency
        const packageTotal = packagePrice * pkgItem.quantity;
        totalAmount += packageTotal;

        packageCosts.push({
          pkg,
          quantity: pkgItem.quantity,
          price: packagePrice,
          packageTotal
        });
      }
    }

    // Generate booking reference
    const bookingReference = `BK-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

    // Start transaction
    const queryRunner = this.bookingRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create booking
      const booking = this.bookingRepository.create({
        bookingReference,
        user,
        userId,
        checkinMonth,
        checkoutMonth,
        numberOfMonths,
        numberOfGuests: totalGuests,
        totalAmount,
        currency: 'SAR',
        specialRequests: createBookingDto.specialRequests,
        bookingStatus: 'pending',
      });

      const savedBooking = await queryRunner.manager.save(booking);

      // Create booking rooms
      const bookingRooms = roomCosts.map(roomCost => {
        return this.bookingRoomRepository.create({
          booking: savedBooking,
          bookingId: savedBooking.id,
          room: roomCost.room,
          roomId: roomCost.room.id,
          quantity: roomCost.quantity,
          pricePerMonth: roomCost.pricePerMonth,
        });
      });

      await queryRunner.manager.save(bookingRooms);

      // Create booking packages if any
      if (packageCosts.length > 0) {
        const bookingPackages = packageCosts.map(packageCost => {
          return this.bookingPackageRepository.create({
            booking: savedBooking,
            bookingId: savedBooking.id,
            package: packageCost.pkg,
            packageId: packageCost.pkg.id,
            quantity: packageCost.quantity,
            price: packageCost.price,
          });
        });

        await queryRunner.manager.save(bookingPackages);
      }

      // Update room availability
      for (const room of rooms) {
        room.isAvailable = false;
        await queryRunner.manager.save(room);
      }

      await queryRunner.commitTransaction();
      this.logger.info(`Booking created: ${bookingReference} for user: ${userId}`);

      // Return booking with relations
      return this.bookingRepository.findOne({
        where: { id: savedBooking.id },
        relations: ['bookingRooms', 'bookingRooms.room', 'bookingPackages', 'bookingPackages.package', 'user']
      });

    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Failed to create booking', {
        userId,
        error: error.message,
        stack: error.stack
      });

      // Check for specific errors
      if (error.code === '23505') { // Unique constraint violation
        throw new BadRequestException('Booking reference already exists. Please try again.');
      }

      throw new BadRequestException(`Failed to create booking: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  async getUserBookings(userId: string): Promise<Booking[]> {
    return this.bookingRepository.find({
      where: { userId },
      relations: ['bookingRooms', 'bookingRooms.room', 'bookingPackages', 'bookingPackages.package'],
      order: { createdAt: 'DESC' }
    });
  }

  async getBookingById(bookingId: string, userId?: string): Promise<Booking> {
    const where: any = { id: bookingId };
    if (userId) {
      where.userId = userId;
    }

    const booking = await this.bookingRepository.findOne({
      where,
      relations: ['bookingRooms', 'bookingRooms.room', 'bookingPackages', 'bookingPackages.package', 'user']
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }

  async cancelBooking(bookingId: string, userId: string): Promise<void> {
    const booking = await this.getBookingById(bookingId, userId);

    if (!['pending', 'confirmed'].includes(booking.bookingStatus)) {
      throw new BadRequestException('Cannot cancel booking in current status');
    }

    booking.bookingStatus = 'cancelled';

    // Make rooms available again
    const roomIds = booking.bookingRooms.map(br => br.roomId);
    if (roomIds.length > 0) {
      await this.roomRepository.update(
        { id: In(roomIds) },
        { isAvailable: true }
      );
    }

    await this.bookingRepository.save(booking);
    this.logger.info(`Booking cancelled: ${bookingId} by user: ${userId}`);
  }

  async updateBookingStatus(bookingId: string, status: Booking['bookingStatus']): Promise<Booking> {
    const booking = await this.getBookingById(bookingId);

    // Validate status transition
    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['checked_in', 'cancelled'],
      checked_in: ['checked_out'],
      checked_out: [],
      cancelled: []
    };

    if (!validTransitions[booking.bookingStatus]?.includes(status)) {
      throw new BadRequestException(`Invalid status transition from ${booking.bookingStatus} to ${status}`);
    }

    booking.bookingStatus = status;

    // If checked out, make rooms available
    if (status === 'checked_out') {
      const roomIds = booking.bookingRooms.map(br => br.roomId);
      if (roomIds.length > 0) {
        await this.roomRepository.update(
          { id: In(roomIds) },
          { isAvailable: true }
        );
      }
    }

    const updatedBooking = await this.bookingRepository.save(booking);
    this.logger.info(`Booking ${bookingId} status updated to: ${status}`);
    return updatedBooking;
  }

  async getBookingStats(userId: string): Promise<{
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    totalSpent: number;
  }> {
    const bookings = await this.getUserBookings(userId);

    const totalBookings = bookings.length;
    const activeBookings = bookings.filter(b =>
      ['pending', 'confirmed', 'checked_in'].includes(b.bookingStatus)
    ).length;
    const completedBookings = bookings.filter(b =>
      b.bookingStatus === 'checked_out'
    ).length;
    const totalSpent = bookings
      .filter(b => b.bookingStatus === 'checked_out')
      .reduce((sum, b) => sum + parseFloat(b.totalAmount.toString()), 0);

    return {
      totalBookings,
      activeBookings,
      completedBookings,
      totalSpent
    };
  }

  async checkRoomAvailability(
    roomId: string,
    checkinMonth: Date,
    checkoutMonth: Date
  ): Promise<boolean> {
    const existingBooking = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoin('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id = :roomId', { roomId })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('(booking.checkin_month < :checkout AND booking.checkout_month > :checkin)', {
        checkin: checkinMonth,
        checkout: checkoutMonth
      })
      .getOne();

    return !existingBooking;
  }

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
    const checkin = new Date(checkinMonth);
    const checkout = new Date(checkoutMonth);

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

    // Get conflicting bookings
    const conflictingBookings = await this.bookingRepository
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.bookingRooms', 'bookingRooms')
      .where('bookingRooms.room_id IN (:...roomIds)', { roomIds: existingRoomIds })
      .andWhere('booking.booking_status IN (:...statuses)', {
        statuses: ['pending', 'confirmed', 'checked_in']
      })
      .andWhere('(booking.checkin_month < :checkout AND booking.checkout_month > :checkin)', {
        checkin,
        checkout
      })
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

  private calculateMonthsDifference(start: Date, end: Date): number {
    const startYear = start.getFullYear();
    const startMonth = start.getMonth();
    const endYear = end.getFullYear();
    const endMonth = end.getMonth();

    return (endYear - startYear) * 12 + (endMonth - startMonth);
  }
}