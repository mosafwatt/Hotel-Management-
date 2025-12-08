import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { FacilityService } from '../../services/FacilityService';
import { CreateFacilityDto } from '../../controllers/Facilities/requests/CreateFacilityDto';
import { UpdateFacilityDto } from '../../controllers/Facilities/requests/UpdateFacilityDto';
import { StructuredFacilitiesResponse } from './responses/FacilityResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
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
}