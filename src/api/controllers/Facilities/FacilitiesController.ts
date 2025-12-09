import { Controller, Put, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { FacilityService } from '../../services/FacilityService';
import { CreateFacilityDto } from '../../controllers/Facilities/requests/CreateFacilityDto';
import { UpdateFacilityDto } from '../../controllers/Facilities/requests/UpdateFacilityDto';
import { StructuredFacilitiesResponse } from './responses/FacilityResponse';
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
import { FacilityItemResponse } from './responses/FacilityResponse';

@ApiTags('Facilities')
@Controller('facilities')
export class FacilitiesController {
  constructor(private readonly facilityService: FacilityService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new facility item' })
  @ApiResponse({
    status: 201,
    description: 'Facility created successfully',
    type: FacilityItemResponse,
  })
  async create(
    @Body() createFacilityDto: CreateFacilityDto,
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.create(createFacilityDto);
    return this.mapToResponse(facility, lang);
  }

 @Get()
@ApiOperation({ summary: 'Get all facilities in structured format' })
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiResponse({
  status: 200,
  description: 'Facilities retrieved successfully',
  type: StructuredFacilitiesResponse,
})
async getStructuredFacilities(
  @Headers('Accept-Language') lang: string = 'en',
): Promise<StructuredFacilitiesResponse> {
  const structuredData = await this.facilityService.getStructuredFacilities(lang);
  return new StructuredFacilitiesResponse(structuredData);
}

  // @Get('laundry')
  // @ApiOperation({ summary: 'Get laundry services with dropdown options' })
  // @ApiHeader({
  //   name: 'Accept-Language',
  //   description: 'Language preference (en/ar)',
  //   required: false,
  //   example: 'en',
  // })
  // async getLaundryServices(
  //   @Headers('Accept-Language') lang: string = 'en',
  // ): Promise<any> {
  //   return this.facilityService.getLaundryServices(lang);
  // }

  @Get(':id')
  @ApiOperation({ summary: 'Get a facility by ID' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiResponse({
    status: 200,
    description: 'Facility retrieved successfully',
    type: FacilityItemResponse,
  })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.findOne(id, lang);
    return this.mapToResponse(facility, lang);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a facility' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiResponse({
    status: 200,
    description: 'Facility updated successfully',
    type: FacilityItemResponse,
  })
  async update(
    @Param('id') id: string,
    @Body() updateFacilityDto: UpdateFacilityDto,
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.update(id, updateFacilityDto);
    return this.mapToResponse(facility, lang);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a facility' })
  @ApiResponse({
    status: 200,
    description: 'Facility deleted successfully',
    type: SuccessMessageResponse,
  })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.facilityService.remove(id);
    return new SuccessMessageResponse('Facility deleted successfully');
  }

  private mapToResponse(facility: any, lang: string = 'en'): FacilityItemResponse {
    const title = lang === 'ar' ? facility.titleAr : facility.titleEn;
    const titleAr = facility.titleAr;
    const titleEn = facility.titleEn;
    const description = lang === 'ar' ? facility.descriptionAr : facility.descriptionEn;
    const descriptionAr = facility.descriptionAr;
    const descriptionEn = facility.descriptionEn;

    // Map options if they exist
    let options = [];
    if (facility.options && Array.isArray(facility.options)) {
      options = facility.options.map(opt => ({
        id: opt.id,
        title: lang === 'ar' ? opt.titleAr : opt.titleEn,
        titleAr: opt.titleAr,
        titleEn: opt.titleEn,
        priceSar: opt.priceSar,
        description: lang === 'ar' ? opt.descriptionAr : opt.descriptionEn,
        descriptionAr: opt.descriptionAr,
        descriptionEn: opt.descriptionEn,
      }));
    }

    // Map children as subItems if they exist
    let subItems = [];
    if (facility.children && Array.isArray(facility.children)) {
      subItems = facility.children.map(child => ({
        id: child.id,
        title: lang === 'ar' ? child.titleAr : child.titleEn,
        titleAr: child.titleAr,
        titleEn: child.titleEn,
        priceSar: child.priceSar,
        serviceType: child.serviceType,
      }));
    }

    // Format price if exists
    const price = facility.priceSar ? `${facility.priceSar} SAR` : undefined;

    return new FacilityItemResponse(
      facility.id,
      title,
      titleAr,
      titleEn,
      facility.facilityType,
      facility.icon,
      price,
      description,
      descriptionAr,
      descriptionEn,
      facility.serviceCategory,
      facility.serviceType,
      options,
      subItems,
      facility.orderIndex || 0
    );
  }

  @Post(':id/facilities')
@ApiOperation({ summary: 'Add facilities to a room' })
@ApiResponse({
  status: 200,
  description: 'Facilities added to room successfully',
  type: RoomFacilityUpdateResponse,
})
async addFacilitiesToRoom(
  @Param('id') roomId: string,
  @Body() addFacilitiesDto: AddFacilitiesToRoomDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<RoomFacilityUpdateResponse> {
  const room = await this.facilityService.addFacilitiesToRoom(
    roomId,
    addFacilitiesDto.facilityIds
  );

  const facilities = room.facilities?.map(facility => ({
    id: facility.id,
    name: lang === 'ar' ? facility.titleAr : facility.titleEn,
    nameAr: facility.titleAr,
    facilityType: facility.facilityType
  })) || [];

  return new RoomFacilityUpdateResponse(
    room.id,
    lang === 'ar' ? room.nameAr : room.nameEn,
    room.nameAr,
    facilities,
    'Facilities added successfully'
  );
}

@Delete(':id/facilities')
@ApiOperation({ summary: 'Remove facilities from a room' })
@ApiResponse({
  status: 200,
  description: 'Facilities removed from room successfully',
  type: RoomFacilityUpdateResponse,
})
async removeFacilitiesFromRoom(
  @Param('id') roomId: string,
  @Body() removeFacilitiesDto: RemoveFacilitiesFromRoomDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<RoomFacilityUpdateResponse> {
  const room = await this.facilityService.removeFacilitiesFromRoom(
    roomId,
    removeFacilitiesDto.facilityIds
  );

  const facilities = room.facilities?.map(facility => ({
    id: facility.id,
    name: lang === 'ar' ? facility.titleAr : facility.titleEn,
    nameAr: facility.titleAr,
    facilityType: facility.facilityType
  })) || [];

  return new RoomFacilityUpdateResponse(
    room.id,
    lang === 'ar' ? room.nameAr : room.nameEn,
    room.nameAr,
    facilities,
    'Facilities removed successfully'
  );
}

@Put(':id/facilities')
@ApiOperation({ summary: 'Replace all facilities for a room' })
@ApiResponse({
  status: 200,
  description: 'Room facilities replaced successfully',
  type: RoomFacilityUpdateResponse,
})
async setRoomFacilities(
  @Param('id') roomId: string,
  @Body() setFacilitiesDto: SetRoomFacilitiesDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<RoomFacilityUpdateResponse> {
  const room = await this.facilityService.setRoomFacilities(
    roomId,
    setFacilitiesDto.facilityIds
  );

  const facilities = room.facilities?.map(facility => ({
    id: facility.id,
    name: lang === 'ar' ? facility.titleAr : facility.titleEn,
    nameAr: facility.titleAr,
    facilityType: facility.facilityType
  })) || [];

  return new RoomFacilityUpdateResponse(
    room.id,
    lang === 'ar' ? room.nameAr : room.nameEn,
    room.nameAr,
    facilities,
    'Facilities replaced successfully'
  );
}

@Delete(':id/facilities/all')
@ApiOperation({ summary: 'Remove all facilities from a room' })
@ApiResponse({
  status: 200,
  description: 'All facilities removed from room',
  type: RoomFacilityUpdateResponse,
})
async clearRoomFacilities(
  @Param('id') roomId: string,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<RoomFacilityUpdateResponse> {
  const room = await this.facilityService.clearRoomFacilities(roomId);

  return new RoomFacilityUpdateResponse(
    room.id,
    lang === 'ar' ? room.nameAr : room.nameEn,
    room.nameAr,
    [],
    'All facilities removed successfully'
  );
}

@Get(':id/facilities')
@ApiOperation({ summary: 'Get all facilities for a room' })
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiResponse({
  status: 200,
  description: 'Room facilities retrieved successfully',
  type: RoomFacilityResponse,
})
async getRoomFacilities(
  @Param('id') roomId: string,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<RoomFacilityResponse> {
  const result = await this.facilityService.getRoomFacilities(roomId, lang);

  return new RoomFacilityResponse(
    result.roomId,
    result.roomName,
    result.roomNameAr,
    result.facilities
  );
}

@Get('search/by-facilities')
@ApiOperation({
  summary: 'Find rooms that have ALL specified facilities',
  description: 'Returns rooms that contain all the specified facilities'
})
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiQuery({
  name: 'facilities',
  type: String,
  required: true,
  description: 'Comma-separated list of facility IDs'
})
@ApiQuery({
  name: 'building',
  type: String,
  required: false,
  description: 'Optional building filter'
})
@ApiResponse({
  status: 200,
  description: 'Rooms found successfully',
  type: RoomsByFacilitiesResponse,
})
async findRoomsByFacilities(
  @Query() findDto: FindRoomsByFacilitiesDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<RoomsByFacilitiesResponse> {
  // Parse facilities from comma-separated string
  const facilityIds = findDto.facilities
    .split(',')
    .map(f => f.trim())
    .filter(f => f.length > 0);

  const result = await this.facilityService.getRoomsByFacilities(
    facilityIds,
    findDto.building,
    lang
  );

  const rooms = result.rooms.map(room =>
    new RoomWithFacilitiesResponse(
      room.id,
      room.name,
      room.nameAr,
      room.buildingType,
      room.roomType,
      room.maxGuests,
      room.priceSar,
      room.isAvailable,
      room.matchedFacilities
    )
  );

  return new RoomsByFacilitiesResponse(
    rooms,
    result.totalRooms,
    facilityIds,
    findDto.building
  );
}

@Post(':id/facilities/check')
@ApiOperation({ summary: 'Check if a room has specific facilities' })
@ApiResponse({
  status: 200,
  description: 'Facility check completed',
  type: RoomFacilityCheckResponse,
})
async checkRoomFacilities(
  @Param('id') roomId: string,
  @Body() checkDto: CheckRoomFacilitiesDto,
): Promise<RoomFacilityCheckResponse> {
  // Parse facilities from comma-separated string
  const facilityIds = checkDto.facilities
    .split(',')
    .map(f => f.trim())
    .filter(f => f.length > 0);

  const result = await this.facilityService.checkRoomHasFacilities(
    roomId,
    facilityIds
  );

  return new RoomFacilityCheckResponse(
    result.roomId,
    result.hasAllFacilities,
    result.missingFacilities,
    result.existingFacilities
  );
}
}