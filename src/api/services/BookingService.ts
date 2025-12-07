import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { Booking } from '../models/Booking.entity';
import { Cart } from '../models/Cart.entity';
import { User } from '../models/User.entity';
import { Rooms } from '../models/Room.entity';
import { Package } from '../models/Package.entity';
import { CheckoutDto } from '../controllers/Bookings/requests/CheckoutDto';
import { BookingResponse, BookingRoomItemResponse, BookingPackageItemResponse } from '../controllers/Bookings/responses/BookingResponse';
import { SuccessMessageResponse } from '../controllers/responses/SuccessMessageResponse';
import { CartService } from './CartService';
import { Logger } from '../../lib/logger';

@Injectable()
export class BookingService {
  private logger: Logger;

  constructor(
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Cart)
    private cartRepository: Repository<Cart>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
    @InjectRepository(Package)
    private packageRepository: Repository<Package>,
    private dataSource: DataSource,
    private cartService: CartService,
  ) {
    this.logger = new Logger('BookingService');
  }

  async createBookingFromCart(
    userId: string,
    checkoutDto: CheckoutDto,
    lang: string = 'en',
    currency: string = 'SAR'
  ): Promise<BookingResponse> {
    const validCurrency = this.validateCurrency(currency);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Get user details
      const user = await queryRunner.manager.findOne(User, { where: { id: userId } });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Get user cart with specific currency
      const cartItems = await queryRunner.manager.find(Cart, {
        where: { userId, currency: validCurrency },
        relations: ['room', 'package'],
      });

      if (cartItems.length === 0) {
        throw new BadRequestException('Cart is empty');
      }

      // Find room in cart
      const roomItem = cartItems.find(item => item.itemType === 'room');
      if (!roomItem || !roomItem.roomId) {
        throw new BadRequestException('No room selected in cart');
      }

      const room = await queryRunner.manager.findOne(Rooms, {
        where: { id: roomItem.roomId, isActive: true, isAvailable: true }
      });

      if (!room) {
        throw new NotFoundException('Room not found or not available');
      }

      // Get packages from cart or from DTO
      let packageItems = cartItems.filter(item => item.itemType === 'package');

      // If packageIds provided in DTO, fetch those packages
      if (checkoutDto.packageIds && checkoutDto.packageIds.length > 0) {
        const packages = await queryRunner.manager.find(Package, {
          where: { id: In(checkoutDto.packageIds), isActive: true }
        });

        // Convert packages to cart-like structure
        packageItems = packages.map(pkg => {
          const cartItem = new Cart();
          cartItem.packageId = pkg.id;
          cartItem.package = pkg;
          cartItem.priceSar = Number(pkg.priceSar);
          cartItem.priceUsd = Number(pkg.priceUsd);
          cartItem.currency = validCurrency;
          cartItem.quantity = 1;
          return cartItem;
        });
      }

      // Calculate stay duration in months
      const checkInDate = new Date(checkoutDto.checkInDate);
      const checkOutDate = new Date(checkoutDto.checkOutDate);
      const months = this.calculateMonthsDifference(checkInDate, checkOutDate);

      // Get price based on currency
      const roomPrice = validCurrency === 'SAR' ? Number(room.priceSar) : Number(room.priceUsd);
      const monthlyRent = roomPrice;
      const roomTotal = roomPrice * months;

      // Calculate package totals
      const packageTotals = packageItems.map(item => {
        const itemPrice = validCurrency === 'SAR' ? Number(item.priceSar) : Number(item.priceUsd);
        return {
          package: item.package,
          price: itemPrice,
          total: itemPrice * (item.quantity || 1)
        };
      });

      const packageTotal = packageTotals.reduce((sum, item) => sum + item.total, 0);

      // Calculate subtotal and VAT
      const subtotal = roomTotal + packageTotal;
      const vatRate = 0.15; // 15% VAT
      const vat = Math.round(subtotal * vatRate);
      const totalAmount = subtotal + vat;

      // Generate booking reference
      const bookingReference = this.generateBookingReference();

      // Create booking
      const booking = queryRunner.manager.create(Booking, {
        userId,
        bookingReference,
        roomId: roomItem.roomId,
        checkInDate,
        checkOutDate,
        numberOfGuests: checkoutDto.numberOfGuests,
        numberOfChildren: checkoutDto.numberOfChildren,
        stayPlan: checkoutDto.stayPlan,
        monthlyRent,
        totalRent: totalAmount,
        status: 'confirmed',
        currency: validCurrency,
        specialRequests: checkoutDto.specialRequests,
      });

      const savedBooking = await queryRunner.manager.save(booking);

      // Associate packages with booking
      if (packageTotals.length > 0) {
        const packages = packageTotals.map(item => item.package);
        savedBooking.packages = packages;
        await queryRunner.manager.save(savedBooking);
      }

      // Clear cart for this currency after successful booking
      await queryRunner.manager.delete(Cart, { userId, currency: validCurrency });

      await queryRunner.commitTransaction();

      this.logger.info(`Booking created for user: ${userId}, booking ID: ${savedBooking.id}`);

      return this.mapToBookingResponse(savedBooking, room, packageTotals, lang, validCurrency);

    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Failed to create booking', error);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getUserBookings(
    userId: string,
    lang: string = 'en',
    currency: string = 'SAR',
    page: number = 1,
    limit: number = 10
  ): Promise<{ bookings: BookingResponse[], total: number, page: number, limit: number, totalPages: number }> {
    const validCurrency = this.validateCurrency(currency);

    const [bookings, total] = await this.bookingRepository.findAndCount({
      where: { userId },
      relations: ['room', 'packages'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const bookingResponses = await Promise.all(
      bookings.map(async (booking) => {
        return this.mapToBookingResponse(booking, booking.room, booking.packages, lang, validCurrency);
      })
    );

    const totalPages = Math.ceil(total / limit);

    return {
      bookings: bookingResponses,
      total,
      page,
      limit,
      totalPages
    };
  }

  async getBooking(
    userId: string,
    bookingId: string,
    lang: string = 'en',
    currency: string = 'SAR'
  ): Promise<BookingResponse> {
    const validCurrency = this.validateCurrency(currency);

    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId, userId },
      relations: ['room', 'packages', 'user'],
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    return this.mapToBookingResponse(booking, booking.room, booking.packages, lang, validCurrency);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<SuccessMessageResponse> {
    const booking = await this.bookingRepository.findOne({
      where: { id: bookingId, userId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check if booking can be cancelled
    const now = new Date();
    const checkInDate = new Date(booking.checkInDate);

    if (now >= checkInDate) {
      throw new BadRequestException('Cannot cancel booking after check-in date');
    }

    if (booking.status === 'cancelled') {
      throw new BadRequestException('Booking is already cancelled');
    }

    booking.status = 'cancelled';
    await this.bookingRepository.save(booking);

    this.logger.info(`Booking cancelled: ${bookingId}`);

    return {
      success: true,
      message: 'Booking cancelled successfully',
    };
  }

  private mapToBookingResponse(
    booking: Booking,
    room?: Rooms,
    packages: any[] = [],
    lang: string = 'en',
    currency: string = 'SAR'
  ): BookingResponse {
    const validCurrency = this.validateCurrency(currency);

    const months = this.calculateMonthsDifference(booking.checkInDate, booking.checkOutDate);

    // Room information
    const roomPrice = validCurrency === 'SAR' ? Number(room?.priceSar || 0) : Number(room?.priceUsd || 0);
    const roomTotal = roomPrice * months;

    const roomItem: BookingRoomItemResponse = {
      roomId: booking.roomId,
      roomName: lang === 'ar' ? (room?.nameAr || '') : (room?.nameEn || 'Room'),
      roomNameAr: room?.nameAr || '',
      quantity: 1,
      pricePerMonth: roomPrice,
      total: roomTotal,
      image: room?.mainImage || '',
    };

    // Package information
    const packageItems: BookingPackageItemResponse[] = packages.map(pkg => {
      const pkgPrice = validCurrency === 'SAR' ? Number(pkg.priceSar) : Number(pkg.priceUsd);
      return {
        packageId: pkg.id,
        packageName: lang === 'ar' ? (pkg.nameAr || '') : (pkg.nameEn || 'Package'),
        packageNameAr: pkg.nameAr || '',
        description: lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn,
        descriptionAr: pkg.descriptionAr || '',
        quantity: 1,
        price: pkgPrice,
        total: pkgPrice,
        image: pkg.image || '',
      };
    });

    const packageTotal = packageItems.reduce((sum, pkg) => sum + pkg.total, 0);
    const subtotal = roomTotal + packageTotal;
    const vatRate = 0.15;
    const vat = Math.round(subtotal * vatRate);
    const totalAmount = subtotal + vat;

    // Get user info
    const user = (booking as any).user;

    return new BookingResponse(
      booking.id,
      booking.bookingReference,
      user?.fullName || 'Customer',
      booking.checkInDate.toISOString().split('T')[0],
      booking.checkOutDate.toISOString().split('T')[0],
      months,
      booking.numberOfGuests,
      booking.numberOfChildren,
      booking.status,
      totalAmount,
      validCurrency,
      booking.specialRequests || '',
      booking.createdAt,
      booking.updatedAt,
      [roomItem],
      packageItems,
      subtotal,
      vat
    );
  }

  private calculateMonthsDifference(startDate: Date, endDate: Date): number {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const yearsDiff = end.getFullYear() - start.getFullYear();
    const monthsDiff = end.getMonth() - start.getMonth();

    return (yearsDiff * 12) + monthsDiff;
  }

  private generateBookingReference(): string {
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `BK-${timestamp}-${randomStr}`;
  }

  private validateCurrency(currency: string): 'SAR' | 'USD' {
    const upperCurrency = currency.toUpperCase();
    if (upperCurrency === 'SAR' || upperCurrency === 'USD') {
      return upperCurrency as 'SAR' | 'USD';
    }
    return 'SAR'; // Default to SAR
  }
}