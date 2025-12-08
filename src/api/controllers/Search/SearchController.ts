// import { Controller, Get, Query, Headers } from '@nestjs/common';
// import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery } from '@nestjs/swagger';
// import { RoomService } from '../../services/RoomService';
// import { PackageService } from '../../services/PackageService';
// import { BuildingService } from '../../services/BuildingService';
// import { FacilityService } from '../../services/FacilityService';
// import { RoomResponse } from '../Rooms/responses/RoomResponse';
// import { PackageResponse } from '../Packages/responses/PackageResponse';
// import { BuildingResponse } from '../Buildings/responses/BuildingResponse';
// import { FacilitiesResponse } from '../Facilities/responses/FacilityResponse';

// @ApiTags('Search')
// @Controller('search')
// export class SearchController {
//   constructor(
//     private readonly roomService: RoomService,
//     private readonly packageService: PackageService,
//     private readonly buildingService: BuildingService,
//     private readonly facilityService: FacilityService,
//   ) {}

//   @Get('rooms')
//   @ApiOperation({ summary: 'Search rooms by name' })
//   @ApiHeader({
//     name: 'Accept-Language',
//     description: 'Language preference (en/ar)',
//     required: false,
//     example: 'en',
//   })
//   @ApiHeader({
//     name: 'Currency',
//     description: 'Currency preference (SAR/USD)',
//     required: false,
//     example: 'SAR',
//   })
//   @ApiQuery({ name: 'name', type: String, required: true })
//   @ApiResponse({
//     status: 200,
//     description: 'Rooms retrieved successfully',
//     type: [RoomResponse],
//   })
//   async searchRoomsByName(
//     @Query('name') name: string,
//     @Headers('Accept-Language') lang: string = 'en',
//     @Headers('Currency') currencyHeader: string = 'SAR',
//   ): Promise<RoomResponse[]> {
//     const rooms = await this.roomService.searchByName(name, lang);
//     return rooms.map(room => {
//       const isUSD = currencyHeader === 'USD';
//       const currency = isUSD
//         ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
//         : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);
//       const price = isUSD ? room.priceUsd : room.priceSar;
//       const roomName = lang === 'ar' ? room.nameAr : room.nameEn;

//       return new RoomResponse(
//         room.id,
//         roomName,
//         room.buildingType,
//         room.roomType,
//         room.maxGuests,
//         room.roomCount,
//         room.isAvailable,
//         room.season,
//         price,
//         currency,
//         room.mainImage,
//         room.showScreen,
//         room.showDosh,
//         room.showWifi,
//       );
//     });
//   }

//   @Get('packages')
//   @ApiOperation({ summary: 'Search packages by name' })
//   @ApiHeader({
//     name: 'Accept-Language',
//     description: 'Language preference (en/ar)',
//     required: false,
//     example: 'en',
//   })
//   @ApiHeader({
//     name: 'Currency',
//     description: 'Currency preference (SAR/USD)',
//     required: false,
//     example: 'SAR',
//   })
//   @ApiQuery({ name: 'name', type: String, required: true })
//   @ApiResponse({
//     status: 200,
//     description: 'Packages retrieved successfully',
//     type: [PackageResponse],
//   })
//   async searchPackagesByName(
//     @Query('name') name: string,
//     @Headers('Accept-Language') lang: string = 'en',
//     @Headers('Currency') currencyHeader: string = 'SAR',
//   ): Promise<PackageResponse[]> {
//     const packages = await this.packageService.searchByName(name, lang);
//     return packages.map(pkg => {
//       const isUSD = currencyHeader === 'USD';
//       const currency = isUSD
//         ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
//         : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);
//       const price = isUSD ? pkg.priceUsd : pkg.priceSar;
//       const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;
//       const offerKind = lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn;
//       const packagesText = lang === 'ar' ? pkg.packagesAr : pkg.packagesEn;

//       return new PackageResponse(
//         pkg.id,
//         description,
//         price,
//         currency,
//         pkg.image,
//         pkg.badge,
//         offerKind,
//         packagesText,
//       );
//     });
//   }

// //   async getBuildingData(
// //   @Query('buildingType') buildingType: string,
// //   @Headers('Accept-Language') lang: string = 'en',
// //   @Headers('Currency') currencyHeader: string = 'SAR',
// // ) {
// //   const [building, rooms, packages, facilities] = await Promise.all([
// //     this.buildingService.findOne(buildingType),
// //     this.roomService.getRoomsByBuilding(buildingType),
// //     this.packageService.getPackagesByBuilding(buildingType),
// //     this.facilityService.getAllFacilities(lang),
// //   ]);

// //   // Create building response with room stats
// //   const buildingResponse = this.mapBuildingToResponse(building, lang, currencyHeader);
// //   buildingResponse.totalRooms = rooms.length;
// //   buildingResponse.availableRooms = rooms.filter(r => r.isAvailable).length;

// //   // Map rooms and packages
// //   const roomResponses = rooms.map(room =>
// //     this.mapRoomToResponse(room, lang, currencyHeader)
// //   );

// //   const packageResponses = packages.map(pkg =>
// //     this.mapPackageToResponse(pkg, lang, currencyHeader)
// //   );

// //   return {
// //     building: buildingResponse,
// //     rooms: roomResponses,
// //     packages: packageResponses,
// //     facilities: facilities,
// //   };
// // }

// private mapBuildingToResponse(building: any, lang: string = 'en', currency: string = 'SAR'): BuildingResponse {
//   const isUSD = currency === 'USD';

//   return new BuildingResponse(
//     building.type,
//     lang === 'ar' ? building.descriptionAr : building.descriptionEn,
//     isUSD ? 0 : building.priceSar || 0,
//     isUSD ? building.priceUsd || 0 : 0,
//     isUSD ? (lang === 'ar' ? 'دولار' : 'USD') : (lang === 'ar' ? 'ر.س' : 'SAR'),
//     !isUSD ? (lang === 'ar' ? 'ر.س' : 'SAR') : (lang === 'ar' ? 'دولار' : 'USD'),
//     building.imageUrl,
//     building.badge,
//     lang === 'ar' ? building.offerKindAr : building.offerKindEn,
//     lang === 'ar' ? building.packagesAr : building.packagesEn,
//     building.type,
//     0, // totalRooms - will be set separately
//     0, // availableRooms - will be set separately
//   );
// }

// private mapRoomToResponse(room: any, lang: string = 'en', currency: string = 'SAR'): RoomResponse {
//   const isUSD = currency === 'USD';
//   const price = isUSD ? room.priceUsd : room.priceSar;
//   const currencyText = isUSD
//     ? (lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn)
//     : (lang === 'ar' ? room.currencySarAr : room.currencySarEn);

//   return new RoomResponse(
//     room.id,
//     lang === 'ar' ? room.nameAr : room.nameEn,
//     room.buildingType,
//     room.roomType,
//     room.maxGuests,
//     room.roomCount,
//     room.isAvailable,
//     room.season,
//     price,
//     currencyText,
//     room.mainImage,
//     room.showScreen,
//     room.showDosh,
//     room.showWifi,
//   );
// }

// private mapPackageToResponse(pkg: any, lang: string = 'en', currency: string = 'SAR'): PackageResponse {
//   const isUSD = currency === 'USD';
//   const price = isUSD ? pkg.priceUsd : pkg.priceSar;
//   const currencyText = isUSD
//     ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
//     : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);

//   return new PackageResponse(
//     pkg.id,
//     lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn,
//     price,
//     currencyText,
//     pkg.image,
//     pkg.badge,
//     lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn,
//     lang === 'ar' ? pkg.packagesAr : pkg.packagesEn,
//   );
// }
// }