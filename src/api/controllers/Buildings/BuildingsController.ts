import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query, UseInterceptors, UploadedFile} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { BuildingService } from '../../services/BuildingService';
import { CreateBuildingDto, UpdateBuildingDto } from './requests/BuildingSearchDto';
import { BuildingResponse } from '../Rooms/responses/BuildingResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';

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

  private mapBuildingToResponse(building: any, lang: string = 'en'): BuildingResponse {
    const description = lang === 'ar' ? building.descriptionAr : building.descriptionEn;
    const offerKind = lang === 'ar' ? building.offerKindAr : building.offerKindEn;
    const packages = lang === 'ar' ? building.packagesAr : building.packagesEn;

    // Calculate room stats
    const totalRooms = building.rooms ? building.rooms.length : 0;
    const availableRooms = building.rooms ? building.rooms.filter(room => room.isAvailable).length : 0;

    return new BuildingResponse(
      building.type,
      description,
      description,
      building.priceSar || 0,
      building.priceUsd || 0,
      'ر.س',
      'SAR',
      'دولار',
      'USD',
      building.imageUrl,
      building.badge,
      offerKind,
      offerKind,
      packages,
      packages,
      building.type,
      totalRooms,
      availableRooms,
    );
  }
}