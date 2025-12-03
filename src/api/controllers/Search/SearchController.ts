import { Controller, Get, Query, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
import { RoomService } from '../../services/RoomService';
import { PackageService } from '../../services/PackageService';
import { BuildingService } from '../../services/BuildingService';
import { FacilityService } from '../../services/FacilityService';
import { RoomResponse } from '../Rooms/responses/RoomResponse';
import { PackageResponse } from '../Packages/responses/PackageResponse';
import { BuildingResponse } from '../Rooms/responses/BuildingResponse';
import { FacilitiesResponse } from '../Facilities/responses/FacilityResponse';

@ApiTags('Search')
@Controller('search')
export class SearchController {
  constructor(
    private readonly roomService: RoomService,
    private readonly packageService: PackageService,
    private readonly buildingService: BuildingService,
    private readonly facilityService: FacilityService,
  ) {}

  @Get('rooms')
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

  @Get('packages')
  @ApiOperation({ summary: 'Search packages by name' })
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
    description: 'Packages retrieved successfully',
    type: [PackageResponse],
  })
  async searchPackagesByName(
    @Query('name') name: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<PackageResponse[]> {
    const packages = await this.packageService.searchByName(name, lang);
    return packages.map(pkg => {
      const isUSD = currencyHeader === 'USD';
      const currency = isUSD
        ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
        : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);
      const price = isUSD ? pkg.priceUsd : pkg.priceSar;
      const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;
      const offerKind = lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn;
      const packagesText = lang === 'ar' ? pkg.packagesAr : pkg.packagesEn;

      return new PackageResponse(
        pkg.id,
        description,
        price,
        currency,
        pkg.image,
        pkg.badge,
        offerKind,
        packagesText,
      );
    });
  }

  @Get('buildings/rooms')
  @ApiOperation({ summary: 'Get all rooms and packages for a building' })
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
  @ApiQuery({ name: 'buildingType', type: String, required: true })
  @ApiResponse({
    status: 200,
    description: 'Building data retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        building: { type: 'object' },
        rooms: { type: 'array' },
        packages: { type: 'array' },
        facilities: { type: 'object' }
      }
    }
  })
  async getBuildingData(
    @Query('buildingType') buildingType: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ) {
    const [building, rooms, packages, facilities] = await Promise.all([
      this.buildingService.findOne(buildingType),
      this.roomService.getRoomsByBuilding(buildingType),
      this.packageService.getPackagesByBuilding(buildingType),
      this.facilityService.getAllFacilities(lang),
    ]);

    // Map rooms to response
    const roomResponses = rooms.map(room => {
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

    // Map packages to response
    const packageResponses = packages.map(pkg => {
      const isUSD = currencyHeader === 'USD';
      const currency = isUSD
        ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
        : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);
      const price = isUSD ? pkg.priceUsd : pkg.priceSar;
      const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;
      const offerKind = lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn;
      const packagesText = lang === 'ar' ? pkg.packagesAr : pkg.packagesEn;

      return new PackageResponse(
        pkg.id,
        description,
        price,
        currency,
        pkg.image,
        pkg.badge,
        offerKind,
        packagesText,
      );
    });

    // Map building to response
    const buildingResponse = new BuildingResponse(
      building.type,
      building.descriptionEn,
      building.descriptionAr,
      0, // priceSar
      0, // priceUsd
      'ر.س',
      'SAR',
      'دولار',
      'USD',
      building.imageUrl,
      building.badge,
      building.offerKindEn,
      building.offerKindAr,
      building.packagesEn,
      building.packagesAr,
      building.type,
      rooms.length,
      rooms.filter(r => r.isAvailable).length,
    );

    // Map facilities
    const facilitiesResponse = new FacilitiesResponse(
      facilities.amenities,
      facilities.roomService,
      facilities.luggageService,
      facilities.dropdownMenList,
      facilities.dropdownWomenList,
      facilities.dropdownKidsList,
    );

    return {
      building: buildingResponse,
      rooms: roomResponses,
      packages: packageResponses,
      facilities: facilitiesResponse,
    };
  }
}