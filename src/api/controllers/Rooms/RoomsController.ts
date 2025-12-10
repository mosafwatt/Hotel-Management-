import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Request, UseGuards, Query, UseInterceptors, UploadedFile, BadRequestException} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody,ApiBearerAuth } from '@nestjs/swagger';
import { ValidationPipe, UsePipes } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { FileInterceptor } from '@nestjs/platform-express';
import { RoomService } from '../../services/RoomService';
import { AvailabilityService } from '../../services/AvailabilityService'
import { NotificationService } from '../../services/NotificationService';
import { Rooms } from '../../models/Room.entity';
import { CreateRoomDto } from './requests/CreateRoomDto';
import { UpdateRoomDto } from './requests/UpdateRoomDto';
import { RoomSearchDto, Building, RoomType, Season, Availability, BedType } from './requests/RoomSearchDto';
import { BuildingSearchDto, BuildingType } from '../Buildings/requests/BuildingSearchDto';
import { RoomResponse } from './responses/RoomResponse';
import { CalendarAvailabilityResponse, AvailableRoomResponse } from './responses/CalendarAvailabilityResponse';
import { RoomMonthlyAvailabilityItemResponse, RoomAvailabilityCheckResponse } from './responses/RoomMonthlyAvailabilityResponse';
import { RoomAvailabilityCheckDto } from './requests/RoomMonthlyAvailabilityDto';
import { RoomMonthlyAvailabilityResponse } from './responses/RoomMonthlyAvailabilityResponse';
import { MonthlyFacilityAvailabilityResponse, MonthlyAvailabilityItemResponse } from './responses/MonthlyFacilityAvailabilityResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { RecommendedRoomsDto } from './requests/RecommendedRoomsDto';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';


@ApiTags('Rooms')
@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly roomService: RoomService,
    private readonly notificationService: NotificationService,
  private readonly availabilityService: AvailabilityService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image'))
    @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create a new room' })
  @ApiBody({ description: 'Create room with image upload', type: CreateRoomDto})
  @ApiResponse({
    status: 201,
    description: 'Room created successfully',
    type: RoomResponse,
  })
  async create(
    @Body() createRoomDto: CreateRoomDto,
    @UploadedFile() imageFile?: Express.Multer.File,
  ): Promise<RoomResponse> {
    if (imageFile) {
      createRoomDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
    }

    const room = await this.roomService.create(createRoomDto);
    return this.mapRoomToResponse(room, 'en', 'SAR');
  }

 @Patch(':id')
@UseInterceptors(FileInterceptor('image'))
@ApiConsumes('multipart/form-data')
@ApiOperation({ summary: 'Update a room' })
@ApiBody({ description: 'Update room with optional image upload', type: UpdateRoomDto })
async update(
  @Param('id') id: string,
  @Body() rawBody: any,                         // ← let Multer do its thing
  @UploadedFile() imageFile?: Express.Multer.File,
): Promise<RoomResponse> {
  // THIS IS THE MAGIC LINE
  const updateRoomDto = plainToInstance(UpdateRoomDto, rawBody, {
    excludeExtraneousValues: false,
    exposeUnsetFields: false,
  });

  // Now your @Transform() decorators have run → booleans are correct
  if (imageFile) {
    updateRoomDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
  }

  const room = await this.roomService.update(id, updateRoomDto);
  return this.mapRoomToResponse(room, 'en', 'SAR');
}

  @Get('search')
  @ApiOperation({ summary: 'Search rooms with filters' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiQuery({ name: 'building', enum: Building, required: false })
  @ApiQuery({ name: 'availability', enum: Availability, required: false })
  @ApiQuery({ name: 'guests', type: Number, required: false })
  @ApiQuery({
  name: 'roomType',
  enum: RoomType,
  description: 'Room types: single, double, standard, deluxe, twin, suite, executive_suite, connecting_room',
  required: false
})
@ApiQuery({
  name: 'bedType',
  enum: BedType,
  description: 'Bed types: single_bed, twin_beds, queen_bed, king_bed, extra_bed, sofa_bed, bunk_bed',
  required: false
})
  @ApiQuery({ name: 'season', enum: Season, required: false })
  @ApiQuery({ name: 'roomCount', type: Number, required: false })
  @ApiQuery({ name: 'search', type: String, required: false })
  @ApiResponse({
    status: 200,
    description: 'Rooms retrieved successfully',
    type: [RoomResponse],
  })
  async searchRooms(
    @Query() searchDto: RoomSearchDto,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.searchRooms(searchDto);
    return rooms.map(room => this.mapRoomToResponse(room, lang, currencyHeader));
  }

  @Get('filters')
  @ApiOperation({ summary: 'Get available filter options' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiResponse({
    status: 200,
    description: 'Filter options retrieved successfully',
  })
  async getFilterOptions(
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<any> {
    const [buildings, roomTypes, seasons] = await Promise.all([
      this.roomService.getBuildings(),
      this.roomService.getRoomTypes(),
      this.roomService.getSeasons(),
    ]);

    return {
      buildings: buildings.map(b => ({
        value: b.value,
        label: lang === 'ar' ? b.labelAr : b.labelEn,
      })),
      roomTypes: roomTypes.map(rt => ({
        value: rt.value,
        label: lang === 'ar' ? rt.labelAr : rt.labelEn,
      })),
      seasons: seasons.map(s => ({
        value: s.value,
        label: lang === 'ar' ? s.labelAr : s.labelEn,
      })),
      availability: [
        { value: 'available', label: lang === 'ar' ? 'متاح' : 'Available' },
        { value: 'unavailable', label: lang === 'ar' ? 'غير متاح' : 'Unavailable' },
      ],
    };
  }

  @Get('signature')
  @ApiOperation({ summary: 'Get signature apartments for home page' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 200,
    description: 'Signature apartments retrieved successfully',
    type: [RoomResponse],
  })
  async getSignatureApartments(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.findSignatureApartments(3);
    return rooms.map(room => this.mapRoomToResponse(room, lang, currencyHeader));
  }

    @Get('room/by-name')
  @ApiOperation({ summary: 'Search rooms by name' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiQuery({ name: 'name', type: String, required: true })
  @ApiResponse({
    status: 200,
    description: 'Rooms retrieved successfully',
    type: [RoomResponse],
  })
  async searchRoomsByName(
    @Query('name') name: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.searchByName(name, lang);
    return rooms.map(room => {
      const isUSD = currencyHeader === 'USD';
      const currency = isUSD
        ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
        : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);
      const price = isUSD ? room.priceUsd : room.priceSar;
      const roomName = lang === 'ar' ? room.nameAr : room.nameEn;

      return new RoomResponse(
        room.id,
        roomName,
        room.buildingType,
        room.roomType,
        room.bedType,
        room.maxGuests,
        room.roomCount,
        room.isAvailable,
        room.season,
        price,
        currency,
        room.mainImage,
        room.showScreen,
        room.showDosh,
        room.showWifi,
      );
    });
  }

  @Get()
  @ApiOperation({ summary: 'Get all active rooms' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 200,
    description: 'Rooms retrieved successfully',
    type: [RoomResponse],
  })
  async findAll(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.findAllActive();
    return rooms.map(room => this.mapRoomToResponse(room, lang, currencyHeader));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a room' })
  @ApiResponse({
    status: 200,
    description: 'Room deleted successfully',
    type: SuccessMessageResponse,
  })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.roomService.remove(id);
    return new SuccessMessageResponse('Room deleted successfully');
  }

  @Get('recommended')
  @ApiOperation({ summary: 'Get recommended rooms with similar amenities' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiQuery({ name: 'roomId', type: String, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiQuery({ name: 'building', type: String, required: false })
  @ApiQuery({ name: 'roomType', type: String, required: false })
  @ApiResponse({
    status: 200,
    description: 'Recommended rooms retrieved successfully',
    type: [RoomResponse],
  })
  async getRecommendedRooms(
    @Query() recommendedDto: RecommendedRoomsDto,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.getRecommendedRooms(recommendedDto);
    return rooms.map(room => this.mapRoomToResponse(room, lang, currencyHeader));
  }

  @Get(':id/similar-rooms')
  @ApiOperation({ summary: 'Get rooms with similar amenities to specific room' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiResponse({
    status: 200,
    description: 'Similar rooms retrieved successfully',
    type: [RoomResponse],
  })
  async getSimilarRooms(
    @Param('id') id: string,
    @Query('limit') limit: number = 4,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse[]> {
    const recommendedDto: RecommendedRoomsDto = {
      roomId: id,
      limit: limit
    };

    const rooms = await this.roomService.getRecommendedRooms(recommendedDto);
    return rooms.map(room => this.mapRoomToResponse(room, lang, currencyHeader));
  }

    @Get(':id')
  @ApiOperation({ summary: 'Get a room by ID' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 200,
    description: 'Room retrieved successfully',
    type: RoomResponse,
  })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<RoomResponse> {
    const room = await this.roomService.findOne(id);
    return this.mapRoomToResponse(room, lang, currencyHeader);
  }

  private mapRoomToResponse(room: Rooms, lang: string, currencyHeader: string): RoomResponse {
    const isUSD = currencyHeader === 'USD';
    const currency = isUSD
      ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
      : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);
    const price = isUSD ? room.priceUsd : room.priceSar;
    const name = lang === 'ar' ? room.nameAr : room.nameEn;

    return new RoomResponse(
      room.id,
      name,
      room.buildingType,
      room.roomType,
      room.bedType,
      room.maxGuests,
      room.roomCount,
      room.isAvailable,
      room.season,
      price,
      currency,
      room.mainImage,
      room.showScreen,
      room.showDosh,
      room.showWifi,
    );
  }
 @Get('availability/building/:buildingType')
  @ApiOperation({ summary: 'Get building availability' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiQuery({ name: 'checkinMonth', type: String, required: false })
  @ApiQuery({ name: 'checkoutMonth', type: String, required: false })
  async getBuildingAvailability(
    @Param('buildingType') buildingType: BuildingType,
    @Query('checkinMonth') checkinMonth?: string,
    @Query('checkoutMonth') checkoutMonth?: string,
  ) {
    return await this.availabilityService.getBuildingAvailability(
      buildingType,
      checkinMonth,
      checkoutMonth
    );
  }

  @Get('availability/room/:roomId')
  @ApiOperation({ summary: 'Check room availability' })
  @ApiQuery({ name: 'checkinMonth', type: String, required: true })
  @ApiQuery({ name: 'checkoutMonth', type: String, required: true })
  async checkRoomAvailability(
    @Param('roomId') roomId: string,
    @Query('checkinMonth') checkinMonth: string,
    @Query('checkoutMonth') checkoutMonth: string,
  ) {
    return await this.availabilityService.checkRoomAvailability(
      roomId,
      checkinMonth,
      checkoutMonth
    );
  }

  @Get('availability/available-rooms')
  @ApiOperation({ summary: 'Get available rooms for period' })
  async getAvailableRooms(
    @Query('building') building: BuildingType,
    @Query('checkinMonth') checkinMonth: string,
    @Query('checkoutMonth') checkoutMonth: string,
    @Query('roomType') roomType?: string,
    @Query('bedType') bedType?: string,
    @Query('minGuests') minGuests?: number,
    @Query('maxPrice') maxPrice?: number,
  ) {
    const filters = {
      roomType,
      bedType,
      minGuests: minGuests ? parseInt(minGuests.toString()) : undefined,
      maxPriceSar: maxPrice ? parseFloat(maxPrice.toString()) : undefined,
    };

    return await this.availabilityService.getAvailableRoomsForPeriod(
      building,
      checkinMonth,
      checkoutMonth,
      filters
    );
  }

  @Get('availability/calendar/:buildingType')
  @ApiOperation({ summary: 'Get monthly availability calendar' })
  @ApiQuery({ name: 'year', type: Number, required: true })
  @ApiQuery({ name: 'month', type: Number, required: true })
  async getAvailabilityCalendar(
    @Param('buildingType') buildingType: BuildingType,
    @Query('year') year: number,
    @Query('month') month: number,
  ) {
    return await this.availabilityService.getMonthlyAvailabilityCalendar(
      buildingType,
      year,
      month
    );
  }
@Get('calendar/availability')
@ApiOperation({
  summary: 'Get available rooms for selected months with optional facility filters',
  description: 'Get rooms available for 1 or more consecutive months (up to 12). Optionally filter by facilities.'
})
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiHeader({
  name: 'Currency',
  description: 'Currency preference (SAR/USD)',
  required: false,
  example: 'SAR',
})
@ApiQuery({
  name: 'building',
  enum: BuildingType,
  required: true,
  description: 'Building type (el_souq or garden)'
})
@ApiQuery({
  name: 'selectedMonths',
  type: String,
  required: true,
  description: 'Comma-separated list of consecutive months in YYYY-MM format (1-12 months)',
  example: '2025-01,2025-02,2025-03'
})
@ApiQuery({
  name: 'facilities',
  type: String,
  required: false,
  description: 'Optional comma-separated list of facility IDs to filter rooms',
  example: 'facility-1-uuid,facility-2-uuid'
})
@ApiResponse({
  status: 200,
  description: 'Available rooms retrieved successfully',
  type: CalendarAvailabilityResponse,
})
@ApiResponse({
  status: 400,
  description: 'Invalid months format or non-consecutive months'
})
async getCalendarAvailability(
  @Query('building') building: BuildingType,
  @Query('selectedMonths') selectedMonthsParam: string,
  @Query('facilities') facilitiesParam?: string,
  @Headers('Accept-Language') lang: string = 'en',
  @Headers('Currency') currency: string = 'SAR',
): Promise<CalendarAvailabilityResponse> {
  // Parse selected months from comma-separated string
  const selectedMonths = selectedMonthsParam
    .split(',')
    .map(m => m.trim())
    .filter(m => m.length > 0);

  if (selectedMonths.length === 0) {
    throw new BadRequestException('No months specified');
  }

  // Parse facilities from comma-separated string if provided
  const facilities = facilitiesParam ?
    facilitiesParam.split(',').map(f => f.trim()).filter(f => f.length > 0) :
    undefined;

  // Get availability from service
  const availability = await this.availabilityService.getCalendarAvailability(
    building,
    selectedMonths,
    facilities,
    lang,
    currency
  );

  // Map available rooms to response format
  const availableRooms = availability.availableRooms.map(room =>
    new AvailableRoomResponse(
      room.id,
      room.name,
      room.nameAr,
      room.roomType,
      room.bedType,
      room.maxGuests,
      room.price,
      room.currency,
      room.image,
      room.facilities
    )
  );

  return new CalendarAvailabilityResponse(
    availability.building,
    availability.selectedMonths,
    availability.totalRooms,
    availability.availableRooms.length,
    availableRooms,
    availability.availabilityPercentage,
    availability.periodInfo,
    { facilities: facilities || [] }
  );
}

// src/controllers/Rooms.controller.ts (add these methods)

@Get('availability/monthly-by-facilities')
@ApiOperation({
  summary: 'Get monthly room availability count based on selected facilities',
  description: 'Returns how many rooms are available each month for rooms that have ALL selected facilities'
})
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiQuery({
  name: 'building',
  enum: BuildingType,
  required: true,
  description: 'Building type'
})
@ApiQuery({
  name: 'facilities',
  type: String,
  required: false,
  description: 'Comma-separated list of facility IDs'
})
@ApiQuery({
  name: 'year',
  type: Number,
  required: false,
  description: 'Year to check (defaults to current year)'
})
@ApiResponse({
  status: 200,
  description: 'Monthly availability retrieved successfully',
  type: MonthlyFacilityAvailabilityResponse,
})
async getMonthlyAvailabilityByFacilities(
  @Query('building') building: BuildingType,
  @Query('facilities') facilitiesParam?: string,
  @Query('year') year?: number,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<MonthlyFacilityAvailabilityResponse> {
  // Parse facilities from comma-separated string
  const facilities = facilitiesParam ?
    facilitiesParam.split(',').map(f => f.trim()).filter(f => f.length > 0) :
    undefined;

  const availability = await this.availabilityService.getMonthlyAvailabilityByFacilities(
    building,
    facilities,
    year,
    lang
  );

  // Map to response format
  const monthlyAvailability = availability.monthlyAvailability.map(item =>
    new MonthlyAvailabilityItemResponse(
      item.month,
      item.monthName,
      item.monthNameAr,
      item.availableRoomsCount,
      item.totalRoomsCount,
      item.hasAvailability
    )
  );

  return new MonthlyFacilityAvailabilityResponse(
    availability.building,
    availability.year,
    availability.facilities,
    monthlyAvailability,
    availability.summary
  );
}

@Get('availability/rooms-with-facilities')
@ApiOperation({
  summary: 'Get rooms with specific facilities for a month',
  description: 'Returns actual room details for rooms with selected facilities in a specific month'
})
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiHeader({
  name: 'Currency',
  description: 'Currency preference (SAR/USD)',
  required: false,
  example: 'SAR',
})
@ApiQuery({
  name: 'building',
  enum: BuildingType,
  required: true,
})
@ApiQuery({
  name: 'month',
  type: String,
  required: true,
  description: 'Month in YYYY-MM format'
})
@ApiQuery({
  name: 'facilities',
  type: String,
  required: false,
  description: 'Comma-separated list of facility IDs'
})
@ApiResponse({
  status: 200,
  description: 'Rooms retrieved successfully',
})
async getRoomsWithFacilities(
  @Query('building') building: BuildingType,
  @Query('month') month: string,
  @Query('facilities') facilitiesParam?: string,
  @Headers('Accept-Language') lang: string = 'en',
  @Headers('Currency') currency: string = 'SAR',
): Promise<any> {
  const facilities = facilitiesParam ?
    facilitiesParam.split(',').map(f => f.trim()).filter(f => f.length > 0) :
    undefined;

  return await this.availabilityService.getRoomsWithFacilitiesForMonth(
    building,
    month,
    facilities,
    lang,
    currency
  );
}

@Get(':id/availability/monthly')
@ApiOperation({
  summary: 'Get monthly availability for a specific room',
  description: 'Returns availability for each month of a year for a specific room'
})
@ApiQuery({
  name: 'year',
  type: Number,
  required: true,
  description: 'Year to check (current year or next year only)'
})
@ApiResponse({
  status: 200,
  description: 'Room monthly availability retrieved successfully',
  type: RoomMonthlyAvailabilityResponse,
})
@ApiResponse({
  status: 404,
  description: 'Room not found'
})
async getRoomMonthlyAvailability(
  @Param('id') roomId: string,
  @Query('year') year: number,
): Promise<RoomMonthlyAvailabilityResponse> {
  const availability = await this.availabilityService.getRoomMonthlyAvailability(roomId, year);

  // Map to response format
  const monthlyAvailability = availability.monthlyAvailability.map(item =>
    new RoomMonthlyAvailabilityItemResponse(
      item.month,
      item.monthName,
      item.monthNameAr,
      item.isAvailable,
      item.totalBookingsInMonth,
      item.maxAllowedBookings,
      item.fullyBooked,
      item.bookingDetails
    )
  );

  return new RoomMonthlyAvailabilityResponse(
    availability.roomId,
    availability.roomName,
    availability.roomNameAr,
    availability.buildingType,
    availability.year,
    monthlyAvailability,
    availability.summary
  );
}

@Post('availability/check-months')
@ApiOperation({
  summary: 'Check if a room is available for specific months',
  description: 'Check availability for multiple months at once'
})
@ApiBody({ type: RoomAvailabilityCheckDto })
@ApiResponse({
  status: 200,
  description: 'Availability check completed',
  type: RoomAvailabilityCheckResponse,
})
async checkRoomAvailabilityForMonths(
  @Body() checkDto: RoomAvailabilityCheckDto,
): Promise<RoomAvailabilityCheckResponse> {
  // Parse months from comma-separated string
  const months = checkDto.months
    .split(',')
    .map(m => m.trim())
    .filter(m => m.length > 0);

  const result = await this.availabilityService.checkRoomAvailabilityForMonths(
    checkDto.roomId,
    months
  );

  return new RoomAvailabilityCheckResponse(
    result.roomId,
    result.roomName,
    result.roomNameAr,
    result.isAvailableForAllMonths,
    result.monthlyChecks,
    result.recommendations
  );
}
@Post(':id/notify-me')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@ApiOperation({ summary: 'Request notification when room becomes available' })
@UseGuards(JwtAuthGuard)
async requestAvailabilityNotification(
  @Param('id') roomId: string,
  @Request() req,
  @Body() body: { expectedDate?: string }
): Promise<SuccessMessageResponse> {
  const userId = req.user.id;
  const expectedDate = body.expectedDate ? new Date(body.expectedDate) : undefined;

  await this.notificationService.addRoomNotification(userId, roomId, expectedDate);

  return new SuccessMessageResponse('You will be notified when this room becomes available');
}
}