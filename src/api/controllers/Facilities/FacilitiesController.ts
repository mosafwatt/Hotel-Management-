import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { FacilityService } from '../../services/FacilityService';
import { CreateFacilityDto } from './requests/CreateFacilityDto';
import { UpdateFacilityDto } from './requests/UpdateFacilityDto';
import { FacilitiesResponse, FacilityItemResponse } from './responses/FacilityResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';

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
@ApiResponse({ status: 400, description: 'Bad Request' })
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
async create(
  @Body() createFacilityDto: CreateFacilityDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<FacilityItemResponse> {
  const facility = await this.facilityService.create(createFacilityDto);

  // Debug logging
  console.log('Created facility from service:', {
    id: facility.id,
    options: facility.options,
    optionsType: typeof facility.options,
  });

  // Ensure options are properly parsed
  let options = facility.options || [];
  if (typeof options === 'string') {
    try {
      options = JSON.parse(options);
    } catch (e) {
      console.error('Failed to parse options in create controller:', e);
      options = [];
    }
  }

  if (Array.isArray(options) && options.length === 1 && Array.isArray(options[0])) {
    options = options[0];
  }

  return new FacilityItemResponse(
    facility.id,
    lang === 'ar' ? facility.titleAr : facility.titleEn,
    options.map(opt => ({
      id: opt.id,
      title: lang === 'ar' ? opt.titleAr : opt.titleEn,
      values: opt.values,
    })),
    facility.category,
    facility.serviceType
  );
}

  @Get()
  @ApiOperation({ summary: 'Get all facilities grouped by type' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiResponse({
    status: 200,
    description: 'Facilities retrieved successfully',
    type: FacilitiesResponse,
  })
  async findAll(
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<FacilitiesResponse> {
    const facilities = await this.facilityService.getAllFacilities(lang);

    return new FacilitiesResponse(
      facilities.amenities,
      facilities.roomService,
      facilities.luggageService,
      facilities.dropdownMenList,
      facilities.dropdownWomenList,
      facilities.dropdownKidsList,
    );
  }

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
  @ApiResponse({ status: 404, description: 'Facility not found' })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<FacilityItemResponse> {
    const facility = await this.facilityService.findOne(id);
    return new FacilityItemResponse(
      facility.id,
      lang === 'ar' ? facility.titleAr : facility.titleEn,
      facility.options?.map(opt => ({
        id: opt.id,
        title: lang === 'ar' ? opt.titleAr : opt.titleEn,
        values: opt.values,
      }))
    );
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
@ApiResponse({ status: 404, description: 'Facility not found' })
async update(
  @Param('id') id: string,
  @Body() updateFacilityDto: UpdateFacilityDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<FacilityItemResponse> {
  const facility = await this.facilityService.update(id, updateFacilityDto);

  // Ensure options are properly parsed
  let options = facility.options || [];
  if (typeof options === 'string') {
    try {
      options = JSON.parse(options);
    } catch (e) {
      options = [];
    }
  }

  return new FacilityItemResponse(
    facility.id,
    lang === 'ar' ? facility.titleAr : facility.titleEn,
    options.map(opt => ({
      id: opt.id,
      title: lang === 'ar' ? opt.titleAr : opt.titleEn,
      values: opt.values,
    })),
    facility.category,
    facility.serviceType
  );
}

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a facility' })
  @ApiResponse({
    status: 200,
    description: 'Facility deleted successfully',
    type: SuccessMessageResponse,
  })
  @ApiResponse({ status: 404, description: 'Facility not found' })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.facilityService.remove(id);
    return new SuccessMessageResponse('Facility deleted successfully');
  }

}