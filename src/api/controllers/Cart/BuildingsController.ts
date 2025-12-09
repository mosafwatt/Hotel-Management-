import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query, UseInterceptors, UploadedFile} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { BuildingService } from '../../services/BuildingService';
import { BuildingSearchDto, CreateBuildingDto, UpdateBuildingDto, BuildingType } from '../Buildings/requests/BuildingSearchDto';
import { BuildingResponse } from '../Buildings/responses/BuildingResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { CURRENCIES, Language } from '@/utils/constants/currencies.constants';

@ApiTags('Buildings')
@Controller('buildings')
export class BuildingsController {
  constructor(private readonly buildingService: BuildingService) {}

  @Post()
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create a new building' })
  @ApiBody({
    description: 'Create building with image upload',
    type: CreateBuildingDto,
  })
  @ApiResponse({
    status: 201,
    description: 'Building created successfully',
    type: BuildingResponse,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  async create(
    @Body() createBuildingDto: CreateBuildingDto,
    @UploadedFile() imageFile?: Express.Multer.File,
  ): Promise<BuildingResponse> {
    // Convert uploaded file to base64 if provided
    if (imageFile) {
      createBuildingDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
    }

    const building = await this.buildingService.create(createBuildingDto);
    return this.mapBuildingToResponse(building, 'en');
  }

  @Patch(':type')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Update a building' })
  @ApiBody({
    description: 'Update building with optional image upload',
    type: UpdateBuildingDto,
  })
  @ApiResponse({
    status: 200,
    description: 'Building updated successfully',
    type: BuildingResponse,
  })
  @ApiResponse({ status: 404, description: 'Building not found' })
  async update(
    @Param('type') type: string,
    @Body() updateBuildingDto: UpdateBuildingDto,
    @UploadedFile() imageFile?: Express.Multer.File,
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<BuildingResponse> {
    // Convert uploaded file to base64 if provided
    if (imageFile) {
      updateBuildingDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
    }

    const building = await this.buildingService.update(type, updateBuildingDto);
    return this.mapBuildingToResponse(building, lang);
  }

  @Get()
  @ApiOperation({ summary: 'Get all buildings' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiResponse({
    status: 200,
    description: 'Buildings retrieved successfully',
    type: [BuildingResponse],
  })
  async findAll(
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<BuildingResponse[]> {
    const buildings = await this.buildingService.findAll();
    return buildings.map(building => this.mapBuildingToResponse(building, lang));
  }

  @Get(':type')
  @ApiOperation({ summary: 'Get a building by type' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiResponse({
    status: 200,
    description: 'Building retrieved successfully',
    type: BuildingResponse,
  })
  @ApiResponse({ status: 404, description: 'Building not found' })
  async findOne(
    @Param('type') type: string,
    @Headers('Accept-Language') lang: string = 'en',
  ): Promise<BuildingResponse> {
    const building = await this.buildingService.findOne(type);
    return this.mapBuildingToResponse(building, lang);
  }

  @Delete(':type')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a building' })
  @ApiResponse({
    status: 200,
    description: 'Building deleted successfully',
    type: SuccessMessageResponse,
  })
  @ApiResponse({ status: 404, description: 'Building not found' })
  async remove(@Param('type') type: string): Promise<SuccessMessageResponse> {
    await this.buildingService.remove(type);
    return new SuccessMessageResponse('Building deleted successfully');
  }

  @Post('initialize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Initialize default buildings' })
  @ApiResponse({
    status: 200,
    description: 'Default buildings initialized successfully',
    type: SuccessMessageResponse,
  })
  async initializeDefaultBuildings(): Promise<SuccessMessageResponse> {
    await this.buildingService.initializeDefaultBuildings();
    return new SuccessMessageResponse('Default buildings initialized successfully');
  }

  @Get('building-search')
@ApiOperation({ summary: 'Search rooms by building with optional filters' })
@ApiHeader({
  name: 'Accept-Language',
  description: 'Language preference (en/ar)',
  required: false,
  example: 'en',
})
@ApiQuery({ name: 'building', enum: BuildingType, required: true })
@ApiQuery({ name: 'checkinDate', type: String, required: false })
@ApiQuery({ name: 'checkoutDate', type: String, required: false })
@ApiQuery({ name: 'persons', type: Number, required: false })
@ApiResponse({
  status: 200,
  description: 'Building rooms retrieved successfully',
  type: BuildingResponse,
})
async searchByBuilding(
  @Query() buildingSearchDto: BuildingSearchDto,
  @Headers('Accept-Language') lang: string = 'en',
): Promise<BuildingResponse> {
  const buildingData = await this.buildingService.searchByBuilding(buildingSearchDto);

  // Get availability based on dates
  const availability = await this.buildingService.getBuildingAvailability(
    buildingSearchDto.building,
    buildingSearchDto.checkinDate,
    buildingSearchDto.checkoutDate
  );

  // Use the same mapping method as your other endpoints
  return this.mapBuildingToResponse({
    ...buildingData,
    rooms: [], // Add empty rooms array since you're calculating availability separately
  }, lang);
}

private mapBuildingToResponse(building: any, lang: string = 'en'): BuildingResponse {
// Validate language input
  const language: Language = (lang === 'ar' || lang === 'en') ? lang : 'en';

  // Select language-specific values
  const description = language === 'ar' ? building.descriptionAr : building.descriptionEn;
  const offerKind = language === 'ar' ? building.offerKindAr : building.offerKindEn;
  const packages = language === 'ar' ? building.packagesAr : building.packagesEn;

  // Get currency values from constants
  const currencySar = CURRENCIES.SAR[language];
  const currencyUSD = CURRENCIES.USD[language];

  // Calculate room stats
  const totalRooms = building.rooms?.length || 0;
  const availableRooms = building.rooms?.filter(room => room.isAvailable).length || 0;

  return new BuildingResponse(
    building.id,
    description,
    building.priceSar || 0,
    building.priceUsd || 0,
    currencySar,
    currencyUSD,
    building.imageUrl,
    building.badge,
    offerKind,
    packages,
    building.type,
    totalRooms,
    availableRooms,
  );
}
}