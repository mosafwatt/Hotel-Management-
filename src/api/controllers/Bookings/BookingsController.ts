import { Controller, Get, Post, Body, Param, Delete, HttpCode, HttpStatus, UseGuards, Request, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { BookingService } from '../../services/BookingService';
import { CreateBookingDto } from './requests/CreateBookingDto';
import { BookingResponse } from './responses/BookingResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { CustomerAuthorizationMiddleware } from '../../middlewares/CustomerAuthorizationMiddleware';
import { Logger } from '../../../lib/logger';

@ApiTags('Bookings')
@Controller('bookings')
@UseGuards(CustomerAuthorizationMiddleware)
@ApiBearerAuth()
export class BookingsController {
  private logger: Logger;

  constructor(private readonly bookingService: BookingService) {
    this.logger = new Logger('BookingsController');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new booking' })
  @ApiResponse({ status: 201, description: 'Booking created successfully', type: BookingResponse })
  @ApiResponse({ status: 400, description: 'Invalid booking data' })
  @ApiResponse({ status: 404, description: 'Room or package not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async create(
    @Request() req,
    @Body() createBookingDto: CreateBookingDto
  ): Promise<BookingResponse> {
    const userId = req.user.userId;
    const booking = await this.bookingService.createBooking(userId, createBookingDto);
    return this.mapToResponse(booking);
  }

  @Get()
  @ApiOperation({ summary: 'Get all bookings for current user' })
  @ApiResponse({ status: 200, description: 'Bookings retrieved successfully', type: [BookingResponse] })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findAll(@Request() req): Promise<BookingResponse[]> {
    const userId = req.user.userId;
    const bookings = await this.bookingService.getUserBookings(userId);
    return bookings.map(booking => this.mapToResponse(booking));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking by ID' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({ status: 200, description: 'Booking retrieved successfully', type: BookingResponse })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async findOne(
    @Request() req,
    @Param('id') id: string
  ): Promise<BookingResponse> {
    const userId = req.user.userId;
    const booking = await this.bookingService.getBookingById(id, userId);
    return this.mapToResponse(booking);
  }

  @Put(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({ status: 200, description: 'Booking cancelled successfully', type: SuccessMessageResponse })
  @ApiResponse({ status: 400, description: 'Cannot cancel booking in current status' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async cancel(
    @Request() req,
    @Param('id') id: string
  ): Promise<SuccessMessageResponse> {
    const userId = req.user.userId;
    await this.bookingService.cancelBooking(id, userId);
    return new SuccessMessageResponse('Booking cancelled successfully');
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get booking statistics for current user' })
  @ApiResponse({
    status: 200,
    description: 'Statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalBookings: { type: 'number' },
        activeBookings: { type: 'number' },
        completedBookings: { type: 'number' },
        totalSpent: { type: 'number' }
      }
    }
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getStats(@Request() req) {
    const userId = req.user.userId;
    return await this.bookingService.getBookingStats(userId);
  }

  private mapToResponse(booking: any): BookingResponse {
    return new BookingResponse(
      booking.id,
      booking.bookingReference,
      booking.user?.fullName || 'N/A',
      booking.checkinMonth,
      booking.checkoutMonth,
      booking.numberOfMonths,
      booking.numberOfGuests,
      booking.bookingStatus,
      booking.totalAmount,
      booking.currency,
      booking.specialRequests,
      booking.createdAt,
      booking.updatedAt,
      booking.bookingRooms?.map(br => ({
        roomId: br.room?.id,
        roomName: br.room?.nameEn,
        quantity: br.quantity,
        pricePerMonth: br.pricePerMonth,
        total: br.pricePerMonth * booking.numberOfMonths * br.quantity
      })) || [],
      booking.bookingPackages?.map(bp => ({
        packageId: bp.package?.id,
        packageName: bp.package?.descriptionEn,
        quantity: bp.quantity,
        price: bp.price,
        total: bp.price * bp.quantity
      })) || []
    );
  }
}