import { Controller, Put, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { FacilityService } from '../../services/FacilityService';
import { CreateFacilityDto } from './requests/CreateFacilityDto';
import { UpdateFacilityDto } from './requests/UpdateFacilityDto';
import { StructuredFacilitiesResponse, FacilityItemResponse } from './responses/FacilityResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import {
  AddFacilitiesToRoomDto,
  RemoveFacilitiesFromRoomDto,
  SetRoomFacilitiesDto,
  FindRoomsByFacilitiesDto,
  CheckRoomFacilitiesDto
} from './requests/RoomFacilityDto';
import {
  RoomFacilityResponse,
  RoomsByFacilitiesResponse,
  RoomWithFacilitiesResponse,
  RoomFacilityCheckResponse,
  RoomFacilityUpdateResponse
} from './responses/RoomFacilityResponse';

import { ArrayHelper } from '../../../common/helpers/array.helper';
import { LocalizationHelper } from '../../../common/helpers/localization.helper';
import { FacilityType } from '../../models/Facilities.entity';

@ApiTags('Facilities')
@Controller('facilities')
export class FacilitiesController {
  constructor(private readonly facilityService: FacilityService) {}

  // ============ CRUD Operations ============
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create facility' })
  @ApiResponse({ status: 201, type: FacilityItemResponse })
  async create(
    @Body() createFacilityDto: CreateFacilityDto,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.create(createFacilityDto);
    return this.mapToResponse(facility, lang);
  }

  @Get()
  @ApiOperation({ summary: 'Get all facilities' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiResponse({ status: 200, type: StructuredFacilitiesResponse })
  async getStructuredFacilities(
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<StructuredFacilitiesResponse> {
    const structuredData = await this.facilityService.getStructuredFacilities(lang);
    return new StructuredFacilitiesResponse(structuredData);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get facility by ID' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiResponse({ status: 200, type: FacilityItemResponse })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.findOne(id, lang);
    return this.mapToResponse(facility, lang);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update facility' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiResponse({ status: 200, type: FacilityItemResponse })
  async update(
    @Param('id') id: string,
    @Body() updateFacilityDto: UpdateFacilityDto,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.update(id, updateFacilityDto);
    return this.mapToResponse(facility, lang);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete facility' })
  @ApiResponse({ status: 200, type: SuccessMessageResponse })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.facilityService.remove(id);
    return new SuccessMessageResponse('Facility deleted successfully');
  }

  // ============ Room Facility Management ============
  @Post(':id/facilities')
  @ApiOperation({ summary: 'Add facilities to room' })
  @ApiResponse({ status: 200, type: RoomFacilityUpdateResponse })
  async addFacilitiesToRoom(
    @Param('id') roomId: string,
    @Body() addFacilitiesDto: AddFacilitiesToRoomDto,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomFacilityUpdateResponse> {
    const room = await this.facilityService.addFacilitiesToRoom(roomId, addFacilitiesDto.facilityIds);
    return this.mapRoomFacilityUpdateResponse(room, lang, 'Facilities added successfully');
  }

  @Delete(':id/facilities')
  @ApiOperation({ summary: 'Remove facilities from room' })
  @ApiResponse({ status: 200, type: RoomFacilityUpdateResponse })
  async removeFacilitiesFromRoom(
    @Param('id') roomId: string,
    @Body() removeFacilitiesDto: RemoveFacilitiesFromRoomDto,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomFacilityUpdateResponse> {
    const room = await this.facilityService.removeFacilitiesFromRoom(roomId, removeFacilitiesDto.facilityIds);
    return this.mapRoomFacilityUpdateResponse(room, lang, 'Facilities removed successfully');
  }

  @Put(':id/facilities')
  @ApiOperation({ summary: 'Replace all facilities' })
  @ApiResponse({ status: 200, type: RoomFacilityUpdateResponse })
  async setRoomFacilities(
    @Param('id') roomId: string,
    @Body() setFacilitiesDto: SetRoomFacilitiesDto,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomFacilityUpdateResponse> {
    const room = await this.facilityService.setRoomFacilities(roomId, setFacilitiesDto.facilityIds);
    return this.mapRoomFacilityUpdateResponse(room, lang, 'Facilities replaced successfully');
  }

  @Delete(':id/facilities/all')
  @ApiOperation({ summary: 'Remove all facilities' })
  @ApiResponse({ status: 200, type: RoomFacilityUpdateResponse })
  async clearRoomFacilities(
    @Param('id') roomId: string,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomFacilityUpdateResponse> {
    const room = await this.facilityService.clearRoomFacilities(roomId);
    return this.mapRoomFacilityUpdateResponse(room, lang, 'All facilities removed successfully');
  }

  @Get(':id/facilities')
  @ApiOperation({ summary: 'Get room facilities' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiResponse({ status: 200, type: RoomFacilityResponse })
  async getRoomFacilities(
    @Param('id') roomId: string,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomFacilityResponse> {
    const result = await this.facilityService.getRoomFacilities(roomId, lang);
    return new RoomFacilityResponse(result.roomId, result.roomName, result.roomNameAr, result.facilities);
  }

  // ============ Search Operations ============
  @Get('search/by-facilities')
  @ApiOperation({ summary: 'Find rooms by facilities' })
  @ApiHeader({ name: 'Accept-Language', required: false })
  @ApiQuery({ name: 'facilities', type: String, required: true, description: 'Comma-separated facility IDs' })
  @ApiQuery({ name: 'building', type: String, required: false })
  @ApiResponse({ status: 200, type: RoomsByFacilitiesResponse })
  async findRoomsByFacilities(
    @Query() findDto: FindRoomsByFacilitiesDto,
    @Headers('Accept-Language') lang: string = 'en'
  ): Promise<RoomsByFacilitiesResponse> {
    const facilityIds = ArrayHelper.parseCommaSeparated(findDto.facilities);
    const result = await this.facilityService.getRoomsByFacilities(facilityIds, findDto.building, lang);

    const rooms = result.rooms.map(r =>
      new RoomWithFacilitiesResponse(
        r.id,
        r.name,
        r.nameAr,
        r.buildingType,
        r.roomType,
        r.maxGuests,
        r.priceSar,
        r.isAvailable,
        r.matchedFacilities
      )
    );

    return new RoomsByFacilitiesResponse(rooms, result.totalRooms, facilityIds, findDto.building);
  }

  @Post(':id/facilities/check')
  @ApiOperation({ summary: 'Check room facilities' })
  @ApiResponse({ status: 200, type: RoomFacilityCheckResponse })
  async checkRoomFacilities(
    @Param('id') roomId: string,
    @Body() checkDto: CheckRoomFacilitiesDto
  ): Promise<RoomFacilityCheckResponse> {
    const facilityIds = ArrayHelper.parseCommaSeparated(checkDto.facilities);
    const result = await this.facilityService.checkRoomHasFacilities(roomId, facilityIds);
    return new RoomFacilityCheckResponse(
      result.roomId,
      result.hasAllFacilities,
      result.missingFacilities,
      result.existingFacilities
    );
  }

  // ============ Helper Methods ============
  private mapToResponse(facility: any, lang: string = 'en'): FacilityItemResponse {
    const title = LocalizationHelper.getLocalizedField(facility, 'title', lang);
    const description = LocalizationHelper.getLocalizedField(facility, 'description', lang);

    const options = facility.options?.map(opt => ({
      id: opt.id,
      title: LocalizationHelper.getLocalizedField(opt, 'title', lang),
      titleAr: opt.titleAr,
      titleEn: opt.titleEn,
      priceSar: opt.priceSar,
      quantity: opt.quantity || 1, // Add quantity for options
      description: LocalizationHelper.getLocalizedField(opt, 'description', lang),
      descriptionAr: opt.descriptionAr,
      descriptionEn: opt.descriptionEn
    })) || [];

    const subItems = facility.children?.map(child => ({
      id: child.id,
      title: LocalizationHelper.getLocalizedField(child, 'title', lang),
      titleAr: child.titleAr,
      titleEn: child.titleEn,
      priceSar: child.priceSar,
      serviceType: child.serviceType,
      quantity: child.quantity || 1
    })) || [];

    const price = facility.priceSar ? `${facility.priceSar} SAR` : undefined;

    // Determine if we should include quantity in response
    let quantity: number | undefined;
    if (facility.facilityType === FacilityType.HYGIENE_TOILETRIES ||
        facility.facilityType === FacilityType.FOOD_BEVERAGES) {
      quantity = facility.quantity || 1;
    }

    return new FacilityItemResponse(
      facility.id,
      title,
      facility.titleAr,
      facility.titleEn,
      facility.facilityType,
      facility.icon,
      price,
      quantity,
      description,
      facility.descriptionAr,
      facility.descriptionEn,
      facility.serviceCategory,
      facility.serviceType,
      options,
      subItems,
      facility.orderIndex || 0
    );
  }

  private mapRoomFacilityUpdateResponse(room: any, lang: string, message: string): RoomFacilityUpdateResponse {
    const facilities = room.facilities?.map(f => {
      // Determine if we should include quantity
      let quantity: number | undefined;
      if (f.facilityType === FacilityType.HYGIENE_TOILETRIES ||
          f.facilityType === FacilityType.FOOD_BEVERAGES) {
        quantity = f.quantity || 1;
      }

      return {
        id: f.id,
        name: LocalizationHelper.getLocalizedField(f, 'title', lang),
        nameAr: f.titleAr,
        facilityType: f.facilityType,
        quantity // Add quantity to room facility response
      };
    }) || [];

    return new RoomFacilityUpdateResponse(
      room.id,
      LocalizationHelper.getLocalizedField(room, 'name', lang),
      room.nameAr,
      facilities,
      message
    );
  }
}