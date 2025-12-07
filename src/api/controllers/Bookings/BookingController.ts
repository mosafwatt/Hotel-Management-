import { Controller, Post, Body, UseGuards, Request, Get, Param, Headers, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { BookingService } from '../../services/BookingService';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';
import { CheckoutDto } from './requests/CheckoutDto';
import { BookingResponse, BookingsListResponse } from './responses/BookingResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';

@ApiTags('Bookings')
@Controller('bookings')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
export class BookingController {
  constructor(
    private readonly bookingService: BookingService,
  ) {}

  @Post('checkout')
  @ApiOperation({ summary: 'Checkout and create booking from cart' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Accept-Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 201,
    description: 'Booking created successfully',
    type: BookingResponse
  })
  @ApiResponse({ status: 400, description: 'Cart is empty or invalid data' })
  async checkout(
    @Request() req,
    @Body() checkoutDto: CheckoutDto,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Accept-Currency') currency: string = 'SAR'
  ): Promise<BookingResponse> {
    const userId = req.user.id;
    return this.bookingService.createBookingFromCart(userId, checkoutDto, lang, currency);
  }

  @Get()
  @ApiOperation({ summary: 'Get user bookings with pagination' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Accept-Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiQuery({
    name: 'page',
    description: 'Page number',
    required: false,
    type: Number,
    example: 1
  })
  @ApiQuery({
    name: 'limit',
    description: 'Items per page',
    required: false,
    type: Number,
    example: 10
  })
  @ApiResponse({
    status: 200,
    description: 'Bookings retrieved successfully',
    type: BookingsListResponse
  })
  async getUserBookings(
    @Request() req,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Accept-Currency') currency: string = 'SAR',
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10
  ): Promise<BookingsListResponse> {
    const userId = req.user.id;
    const result = await this.bookingService.getUserBookings(userId, lang, currency, page, limit);
    return new BookingsListResponse(
      result.bookings,
      result.total,
      result.page,
      result.limit,
      result.totalPages
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get booking details' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Accept-Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 200,
    description: 'Booking retrieved successfully',
    type: BookingResponse
  })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async getBooking(
    @Request() req,
    @Param('id') bookingId: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Accept-Currency') currency: string = 'SAR'
  ): Promise<BookingResponse> {
    const userId = req.user.id;
    return this.bookingService.getBooking(userId, bookingId, lang, currency);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel booking' })
  @ApiParam({ name: 'id', description: 'Booking ID' })
  @ApiResponse({
    status: 200,
    description: 'Booking cancelled successfully',
    type: SuccessMessageResponse
  })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  @ApiResponse({ status: 400, description: 'Cannot cancel booking' })
  async cancelBooking(
    @Request() req,
    @Param('id') bookingId: string
  ): Promise<SuccessMessageResponse> {
    const userId = req.user.id;
    return this.bookingService.cancelBooking(userId, bookingId);
  }
}