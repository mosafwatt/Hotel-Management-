import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query, UseInterceptors, UploadedFile} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { RoomService } from '../../services/RoomService';
import { AvailabilityService } from '../../services/AvailabilityService'
import { Rooms } from '../../models/Room.entity';
import { CreateRoomDto } from './requests/CreateRoomDto';
import { UpdateRoomDto } from './requests/UpdateRoomDto';
import { RoomSearchDto, Building, RoomType, Season, Availability, BedType } from './requests/RoomSearchDto';
import { BuildingSearchDto, BuildingType } from '../Buildings/requests/BuildingSearchDto';
import { RoomResponse } from './responses/RoomResponse';
import { BuildingResponse } from '../Buildings/responses/BuildingResponse'
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { RecommendedRoomsDto } from './requests/RecommendedRoomsDto';

@ApiTags('Rooms')
@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly roomService: RoomService,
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
  @ApiBody({description: 'Update room with optional image upload', type: UpdateRoomDto,})
  async update(
    @Param('id') id: string,
    @Body() updateRoomDto: UpdateRoomDto,
    @UploadedFile() imageFile?: Express.Multer.File,
  ): Promise<RoomResponse> {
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

  // @Get('building-search')
  // @ApiOperation({ summary: 'Search rooms by building with optional filters' })
  // @ApiHeader({
  //   name: 'Accept-Language',
  //   description: 'Language preference (en/ar)',
  //   required: false,
  //   example: 'en',
  // })
  // @ApiQuery({ name: 'building', enum: BuildingType, required: true })
  // @ApiQuery({ name: 'checkinDate', type: String, required: false })
  // @ApiQuery({ name: 'checkoutDate', type: String, required: false })
  // @ApiQuery({ name: 'persons', type: Number, required: false })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Building rooms retrieved successfully',
  //   type: BuildingResponse,
  // })
  // async searchByBuilding(
  //   @Query() buildingSearchDto: BuildingSearchDto,
  //   @Headers('Accept-Language') lang: string = 'en',
  // ): Promise<BuildingResponse> {
  //   const buildingData = await this.roomService.searchByBuilding(buildingSearchDto);

  //   // Get availability based on dates
  //   const availability = await this.roomService.getBuildingAvailability(
  //     buildingSearchDto.building,
  //     buildingSearchDto.checkinDate,
  //     buildingSearchDto.checkoutDate
  //   );

  //   return new BuildingResponse(
  //     buildingData.id,
  //     buildingData.descriptionEn,
  //     buildingData.descriptionAr,
  //     buildingData.priceSar,
  //     buildingData.priceUsd,
  //     buildingData.currencySarAr,
  //     buildingData.currencySarEn,
  //     buildingData.currencyUSDAr,
  //     buildingData.currencyUSDEn,
  //     buildingData.image,
  //     buildingData.badge,
  //     buildingData.offerKindEn,
  //     buildingData.offerKindAr,
  //     buildingData.packagesEn,
  //     buildingData.packagesAr,
  //     buildingData.buildingType,
  //     availability.totalRooms,
  //     availability.availableRooms,
  //   );
  // }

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


}