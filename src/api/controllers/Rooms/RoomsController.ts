import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query, UseInterceptors, UploadedFile, BadRequestException, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { plainToInstance } from 'class-transformer';
import { RoomService } from '../../services/RoomService';
import { AvailabilityService } from '../../services/AvailabilityService';
import { NotificationService } from '../../services/NotificationService';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';
import { CreateRoomDto } from './requests/CreateRoomDto';
import { UpdateRoomDto } from './requests/UpdateRoomDto';
import { RoomSearchDto, Building, RoomType, Season, Availability, BedType } from './requests/RoomSearchDto';
import { BuildingType } from '../Buildings/requests/BuildingSearchDto';
import { RecommendedRoomsDto } from './requests/RecommendedRoomsDto';
import { RoomAvailabilityCheckDto } from './requests/RoomMonthlyAvailabilityDto';
import { RoomResponse } from './responses/RoomResponse';
import { CalendarAvailabilityResponse } from './responses/CalendarAvailabilityResponse';
import { RoomMonthlyAvailabilityResponse, RoomMonthlyAvailabilityItemResponse, RoomAvailabilityCheckResponse } from './responses/RoomMonthlyAvailabilityResponse';
import { MonthlyFacilityAvailabilityResponse, MonthlyAvailabilityItemResponse } from './responses/MonthlyFacilityAvailabilityResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { ArrayHelper } from '../../../common/helpers/array.helper';
import { LocalizationHelper } from '../../../common/helpers/localization.helper';
import { RoomWithCalendarResponse } from './responses/RoomFullResponse';
import { RoomMonthCalendarItem } from './responses/RoomMonthCalendarResponse';
import { parseUserFacilities } from './enums/facility.enum';

@ApiTags('Rooms')
@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly roomService: RoomService,
    private readonly notificationService: NotificationService,
    private readonly availabilityService: AvailabilityService
  ) {}

  // ============ CRUD Operations ============
  @Post()
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create a new room' })
  @ApiBody({ type: CreateRoomDto })
  @ApiResponse({ status: 201, type: RoomResponse })
  async create(
    @Body() rawBody: any,
    @UploadedFile() imageFile?: Express.Multer.File
  ): Promise<RoomResponse> {
    const createRoomDto = plainToInstance(CreateRoomDto, rawBody, {
      excludeExtraneousValues: false,
      exposeUnsetFields: false
    });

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
  @ApiBody({ type: UpdateRoomDto })
  async update(
    @Param('id') id: string,
    @Body() rawBody: any,
    @UploadedFile() imageFile?: Express.Multer.File
  ): Promise<RoomResponse> {
    const updateRoomDto = plainToInstance(UpdateRoomDto, rawBody, {
      excludeExtraneousValues: false,
      exposeUnsetFields: false
    });

    if (imageFile) {
      updateRoomDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
    }

    const room = await this.roomService.update(id, updateRoomDto);
    return this.mapRoomToResponse(room, 'en', 'SAR');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a room' })
  @ApiResponse({ status: 200, type: SuccessMessageResponse })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.roomService.remove(id);
    return new SuccessMessageResponse('Room deleted successfully');
  }

  // ============ Query Operations ============
  @Get()
  @ApiOperation({ summary: 'Get all active rooms' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiHeader({ name: 'Currency', required: false, example: 'SAR' })
  @ApiResponse({ status: 200, type: [RoomResponse] })
  async findAll(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.findAllActive();
    return rooms.map(r => this.mapRoomToResponse(r, lang, currency));
  }

  @Get('search')
  @ApiOperation({ summary: 'Search rooms with filters' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiHeader({ name: 'Currency', required: false })
  @ApiQuery({ name: 'building', enum: Building, required: false })
  @ApiQuery({ name: 'availability', enum: Availability, required: false })
  @ApiQuery({ name: 'guests', type: Number, required: false })
  @ApiQuery({ name: 'roomType', enum: RoomType, required: false })
  @ApiQuery({ name: 'bedType', enum: BedType, required: false })
  @ApiQuery({ name: 'season', enum: Season, required: false })
  @ApiQuery({ name: 'roomCount', type: Number, required: false })
  @ApiQuery({ name: 'search', type: String, required: false })
  @ApiResponse({ status: 200, type: [RoomResponse] })
  async searchRooms(
    @Query() searchDto: RoomSearchDto,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.searchRooms(searchDto);
    return rooms.map(r => this.mapRoomToResponse(r, lang, currency));
  }

  @Get('filters')
  @ApiOperation({ summary: 'Get available filter options' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  async getFilterOptions(@Headers('Accept-Language') lang: string = 'en'): Promise<any> {
    const [buildings, roomTypes, seasons] = await Promise.all([
      this.roomService.getBuildings(),
      this.roomService.getRoomTypes(),
      this.roomService.getSeasons()
    ]);

    return {
      buildings: buildings.map(b => ({
        value: b.value,
        label: lang === 'ar' ? b.labelAr : b.labelEn
      })),
      roomTypes: roomTypes.map(rt => ({
        value: rt.value,
        label: lang === 'ar' ? rt.labelAr : rt.labelEn
      })),
      seasons: seasons.map(s => ({
        value: s.value,
        label: lang === 'ar' ? s.labelAr : s.labelEn
      })),
      availability: [
        { value: 'available', label: lang === 'ar' ? 'متاح' : 'Available' },
        { value: 'unavailable', label: lang === 'ar' ? 'غير متاح' : 'Unavailable' }
      ]
    };
  }

  @Get('signature')
  @ApiOperation({ summary: 'Get signature apartments' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiHeader({ name: 'Currency', required: false })
  @ApiResponse({ status: 200, type: [RoomResponse] })
  async getSignatureApartments(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.findSignatureApartments(3);
    return rooms.map(r => this.mapRoomToResponse(r, lang, currency));
  }

  @Get('room/by-name')
  @ApiOperation({ summary: 'Search rooms by name' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiHeader({ name: 'Currency', required: false })
  @ApiQuery({ name: 'name', type: String, required: true })
  @ApiResponse({ status: 200, type: [RoomResponse] })
  async searchRoomsByName(
    @Query('name') name: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.searchByName(name, lang);
    return rooms.map(r => this.mapRoomToResponse(r, lang, currency));
  }

  @Get('recommended')
  @ApiOperation({ summary: 'Get recommended rooms' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiHeader({ name: 'Currency', required: false })
  @ApiQuery({ name: 'roomId', type: String, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiQuery({ name: 'building', type: String, required: false })
  @ApiQuery({ name: 'roomType', type: String, required: false })
  @ApiResponse({ status: 200, type: [RoomResponse] })
  async getRecommendedRooms(
    @Query() recommendedDto: RecommendedRoomsDto,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<RoomResponse[]> {
    const rooms = await this.roomService.getRecommendedRooms(recommendedDto);
    return rooms.map(r => this.mapRoomToResponse(r, lang, currency));
  }

  @Get(':id/similar-rooms')
  @ApiOperation({ summary: 'Get similar rooms' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiHeader({ name: 'Currency', required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiResponse({ status: 200, type: [RoomResponse] })
  async getSimilarRooms(
    @Param('id') id: string,
    @Query('limit') limit: number = 4,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<RoomResponse[]> {
    const recommendedDto: RecommendedRoomsDto = { roomId: id, limit };
    const rooms = await this.roomService.getRecommendedRooms(recommendedDto);
    return rooms.map(r => this.mapRoomToResponse(r, lang, currency));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get room by ID with 12-month availability calendar' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiResponse({ status: 200, type: RoomWithCalendarResponse })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomWithCalendarResponse> {
    const result = await this.availabilityService.getRoomWithCalendar(id, lang);
    return result;
  }

  // ============ Availability Operations ============
  @Get('availability/building/:buildingType')
  @ApiOperation({ summary: 'Get building availability' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiQuery({ name: 'checkinMonth', type: String, required: false })
  @ApiQuery({ name: 'checkoutMonth', type: String, required: false })
  async getBuildingAvailability(
    @Param('buildingType') buildingType: BuildingType,
    @Query('checkinMonth') checkinMonth?: string,
    @Query('checkoutMonth') checkoutMonth?: string
  ) {
    return this.availabilityService.getBuildingAvailability(buildingType, checkinMonth, checkoutMonth);
  }

  @Get('availability/room/:roomId')
  @ApiOperation({ summary: 'Check room availability' })
  @ApiQuery({ name: 'checkinMonth', type: String, required: true })
  @ApiQuery({ name: 'checkoutMonth', type: String, required: true })
  async checkRoomAvailability(
    @Param('roomId') roomId: string,
    @Query('checkinMonth') checkinMonth: string,
    @Query('checkoutMonth') checkoutMonth: string
  ) {
    return this.availabilityService.checkRoomAvailability(roomId, checkinMonth, checkoutMonth);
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
    @Query('maxPrice') maxPrice?: number
  ) {
    const filters = {
      roomType,
      bedType,
      minGuests: minGuests ? parseInt(minGuests.toString()) : undefined,
      maxPriceSar: maxPrice ? parseFloat(maxPrice.toString()) : undefined
    };
    return this.availabilityService.getAvailableRoomsForPeriod(building, checkinMonth, checkoutMonth, filters);
  }

  @Get('availability/calendar/:buildingType')
  @ApiOperation({ summary: 'Get monthly availability calendar' })
  @ApiQuery({ name: 'year', type: Number, required: true })
  @ApiQuery({ name: 'month', type: Number, required: true })
  async getAvailabilityCalendar(
    @Param('buildingType') buildingType: BuildingType,
    @Query('year') year: number,
    @Query('month') month: number
  ) {
    return this.availabilityService.getMonthlyAvailabilityCalendar(buildingType, year, month);
  }

@Get('calendar/availability')
@ApiOperation({ summary: 'Get calendar availability for next 12 months' })
@ApiHeader({ name: 'Accept-Language', required: false })
@ApiHeader({ name: 'Currency', required: false })
@ApiQuery({ name: 'building', enum: BuildingType, required: true })
@ApiQuery({ name: 'selectedMonths', type: String, required: false })
@ApiQuery({
  name: 'facilities',
  type: String,
  description: 'Comma-separated list of facilities: food,wifi,relaxation,laundry,roomService,swimming,cleanliness,porter',
  required: false
})
@ApiResponse({ status: 200, type: CalendarAvailabilityResponse })
async getCalendarAvailability(
  @Query('building') building: BuildingType,
  @Query('selectedMonths') selectedMonthsParam?: string,
  @Query('facilities') facilitiesParam?: string,
  @Headers('Accept-Language') lang: string = 'en',
  @Headers('Currency') currency: string = 'SAR'
): Promise<CalendarAvailabilityResponse> {
  let selectedMonths: string[];

  // Parse and process months
  if (selectedMonthsParam) {
    selectedMonths = ArrayHelper.parseCommaSeparated(selectedMonthsParam);
    if (selectedMonths.length === 0) {
      throw new BadRequestException('No months specified');
    }
  } else {
    selectedMonths = this.generateNext12Months();
  }

  // Parse and validate facilities using the utility function
  const userFacilities = parseUserFacilities(facilitiesParam);

  const availability = await this.availabilityService.getCalendarAvailabilityByMonth(
    building,
    selectedMonths,
    userFacilities.length > 0 ? userFacilities : undefined,
    lang,
    currency
  );

  return new CalendarAvailabilityResponse(
    availability.building,
    availability.months,
    { facilities: userFacilities || [] }
  );
}

  @Get('availability/monthly-by-facilities')
  @ApiOperation({ summary: 'Get monthly availability by facilities' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiQuery({ name: 'building', enum: BuildingType, required: true })
  @ApiQuery({ name: 'facilities', type: String, required: false })
  @ApiQuery({ name: 'year', type: Number, required: false })
  @ApiResponse({ status: 200, type: MonthlyFacilityAvailabilityResponse })
  async getMonthlyAvailabilityByFacilities(
    @Query('building') building: BuildingType,
    @Query('facilities') facilitiesParam?: string,
    @Query('year') year?: number,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<MonthlyFacilityAvailabilityResponse> {
    const facilities = ArrayHelper.parseCommaSeparated(facilitiesParam);
    const availability = await this.availabilityService.getMonthlyAvailabilityByFacilities(
      building,
      facilities.length > 0 ? facilities : undefined,
      year,
      lang
    );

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
  @ApiOperation({ summary: 'Get rooms with facilities for a month' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiHeader({ name: 'Currency', required: false })
  @ApiQuery({ name: 'building', enum: BuildingType, required: true })
  @ApiQuery({ name: 'month', type: String, required: true })
  @ApiQuery({ name: 'facilities', type: String, required: false })
  async getRoomsWithFacilities(
    @Query('building') building: BuildingType,
    @Query('month') month: string,
    @Query('facilities') facilitiesParam?: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<any> {
    const facilities = ArrayHelper.parseCommaSeparated(facilitiesParam);
    return this.availabilityService.getRoomsWithFacilitiesForMonth(
      building,
      month,
      facilities.length > 0 ? facilities : undefined,
      lang,
      currency
    );
  }

  @Get(':id/availability/monthly')
  @ApiOperation({ summary: 'Get monthly availability for room' })
  @ApiQuery({ name: 'year', type: Number, required: true })
  @ApiResponse({ status: 200, type: RoomMonthlyAvailabilityResponse })
  async getRoomMonthlyAvailability(
    @Param('id') roomId: string,
    @Query('year') year: number
  ): Promise<RoomMonthlyAvailabilityResponse> {
    const availability = await this.availabilityService.getRoomMonthlyAvailability(roomId, year);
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
  @ApiOperation({ summary: 'Check room availability for months' })
  @ApiBody({ type: RoomAvailabilityCheckDto })
  @ApiResponse({ status: 200, type: RoomAvailabilityCheckResponse })
  async checkRoomAvailabilityForMonths(
    @Body() checkDto: RoomAvailabilityCheckDto
  ): Promise<RoomAvailabilityCheckResponse> {
    const months = ArrayHelper.parseCommaSeparated(checkDto.months);
    const result = await this.availabilityService.checkRoomAvailabilityForMonths(checkDto.roomId, months);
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
  @ApiOperation({ summary: 'Request availability notification' })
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

  // ============ Helper Methods ============
  private mapRoomToResponse(room: any, lang: string, currency: string): RoomResponse {
    const price = LocalizationHelper.getLocalizedPrice(room, currency);
    const currencyStr = LocalizationHelper.getLocalizedCurrency(room, lang, currency);
    const name = LocalizationHelper.getLocalizedField(room, 'name', lang);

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
      currencyStr,
      room.mainImage,
      room.showScreen,
      room.showDosh,
      room.showWifi
    );
  }
  private generateNext12Months(): string[] {
    const months: string[] = [];
    const currentDate = new Date();

    for (let i = 0; i < 12; i++) {
      const targetDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      const year = targetDate.getFullYear();
      const month = targetDate.getMonth() + 1; // JavaScript months are 0-indexed

      months.push(`${year}-${month.toString().padStart(2, '0')}`);
    }

    return months;
  }
}