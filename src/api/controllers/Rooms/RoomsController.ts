import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers} from '@nestjs/common';
import {ApiTags, ApiOperation, ApiResponse, ApiHeader} from '@nestjs/swagger';
import { RoomService } from '../../services/RoomService';
import { CreateRoomDto } from './requests/CreateRoomDto';
import { UpdateRoomDto } from './requests/UpdateRoomDto';
import { RoomResponse } from './responses/RoomResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';

@ApiTags('Rooms')
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomService: RoomService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new room' })
  @ApiResponse({
    status: 201,
    description: 'Room created successfully',
    type: RoomResponse,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  async create(@Body() createRoomDto: CreateRoomDto): Promise<RoomResponse> {
    const room = await this.roomService.create(createRoomDto);
    return new RoomResponse(
      room.id,
      room.nameEn,
      room.priceSar,
      room.currencySarEn,
      room.mainImage,
      room.showScreen,
      room.showDosh,
      room.showWifi,
    );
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

    return rooms.map(room => {
      const isUSD = currencyHeader === 'USD';
      const currency = isUSD
        ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
        : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);
      const price = isUSD ? room.priceUsd : room.priceSar;
      const name = lang === 'ar' ? room.nameAr : room.nameEn;

      return new RoomResponse(
        room.id,
        name,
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

    return rooms.map(room => {
      const isUSD = currencyHeader === 'USD';
      const currency = isUSD
        ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
        : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);
      const price = isUSD ? room.priceUsd : room.priceSar;
      const name = lang === 'ar' ? room.nameAr : room.nameEn;

      return new RoomResponse(
        room.id,
        name,
        price,
        currency,
        room.mainImage,
        room.showScreen,
        room.showDosh,
        room.showWifi,
      );
    });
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

    const isUSD = currencyHeader === 'USD';
    const currency = isUSD
      ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
      : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);
    const price = isUSD ? room.priceUsd : room.priceSar;
    const name = lang === 'ar' ? room.nameAr : room.nameEn;

    return new RoomResponse(
      room.id,
      name,
      price,
      currency,
      room.mainImage,
      room.showScreen,
      room.showDosh,
      room.showWifi,
    );
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a room' })
  @ApiResponse({
    status: 200,
    description: 'Room updated successfully',
    type: RoomResponse,
  })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async update(
    @Param('id') id: string,
    @Body() updateRoomDto: UpdateRoomDto,
  ): Promise<RoomResponse> {
    const room = await this.roomService.update(id, updateRoomDto);
    return new RoomResponse(
      room.id,
      room.nameEn,
      room.priceSar,
      room.currencySarEn,
      room.mainImage,
      room.showScreen,
      room.showDosh,
      room.showWifi,
    );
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
}