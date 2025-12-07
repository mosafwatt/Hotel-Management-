import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query, UseInterceptors, UploadedFile} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { PackageService } from '../../services/PackageService';
import { CreatePackageDto } from './requests/CreatePackageDto';
import { UpdatePackageDto } from './requests/UpdatePackageDto';
import { PackageResponse } from './responses/PackageResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';

@ApiTags('Packages')
@Controller('packages')
export class PackagesController {
  constructor(private readonly packageService: PackageService) {}

@Post()
@UseInterceptors(FileInterceptor('image'))
@ApiConsumes('multipart/form-data')
@ApiOperation({ summary: 'Create a new package' })
async create(
  @Body() createPackageDto: CreatePackageDto,
  @UploadedFile() imageFile?: Express.Multer.File,
): Promise<PackageResponse> {
  if (imageFile) {
    createPackageDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
  }
  const pkg = await this.packageService.create(createPackageDto);
  return this.mapPackageToResponse(pkg, 'en', 'SAR');
}

@Patch(':id')
@UseInterceptors(FileInterceptor('image'))
@ApiConsumes('multipart/form-data')
async update(
  @Param('id') id: string,
  @Body() updatePackageDto: UpdatePackageDto,
  @UploadedFile() imageFile?: Express.Multer.File,
): Promise<PackageResponse> {
  if (imageFile) {
    updatePackageDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
  }
  const pkg = await this.packageService.update(id, updatePackageDto);
  return this.mapPackageToResponse(pkg, 'en', 'SAR');
}

  @Get()
  @ApiOperation({ summary: 'Get packages for home page' })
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
    description: 'Packages retrieved successfully',
    type: [PackageResponse],
  })
  async getHomePagePackages(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<PackageResponse[]> {
    const packages = await this.packageService.findHomePagePackages(3);

    return packages.map(pkg => {
      const isUSD = currencyHeader === 'USD';
      const currency = isUSD
        ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
        : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);
      const price = isUSD ? pkg.priceUsd : pkg.priceSar;
      const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;

      return new PackageResponse(
        pkg.id,
        description,
        price,
        currency,
        pkg.image,
        pkg.badge,
      );
    });
  }

// Update the controller with building type header
@Get('all')
@ApiOperation({ summary: 'Get all packages for packages page' })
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
@ApiHeader({
  name: 'Building-Type', // New header for building type filter
  description: 'Filter by building type (e.g., el_souq, garden)',
  required: false,
  example: 'el_souq',
})
@ApiResponse({
  status: 200,
  description: 'All packages retrieved successfully',
  type: [PackageResponse],
})
async getAllPackages(
  @Headers('Accept-Language') lang: string = 'en',
  @Headers('Currency') currencyHeader: string = 'SAR',
  @Headers('Building-Type') buildingType: string,
): Promise<PackageResponse[]> {
  const packages = await this.packageService.findAllActive(buildingType);

  return packages.map(pkg => {
    const isUSD = currencyHeader === 'USD';
    const currency = isUSD
      ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
      : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);
    const price = isUSD ? pkg.priceUsd : pkg.priceSar;
    const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;
    const offerKind = lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn;
    const packages = lang === 'ar' ? pkg.packagesAr : pkg.packagesEn;

    return new PackageResponse(
      pkg.id,
      description,
      price,
      currency,
      pkg.image,
      pkg.badge,
      offerKind,
      packages,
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

  @Get(':id')
  @ApiOperation({ summary: 'Get a package by ID' })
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
    description: 'Package retrieved successfully',
    type: PackageResponse,
  })
  @ApiResponse({ status: 404, description: 'Package not found' })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<PackageResponse> {
    const pkg = await this.packageService.findOne(id);

    const isUSD = currencyHeader === 'USD';
    const currency = isUSD
      ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
      : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);
    const price = isUSD ? pkg.priceUsd : pkg.priceSar;
    const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;
    const offerKind = lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn;
    const packages = lang === 'ar' ? pkg.packagesAr : pkg.packagesEn;

    return new PackageResponse(
      pkg.id,
      description,
      price,
      currency,
      pkg.image,
      pkg.badge,
      offerKind,
      packages,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a package' })
  @ApiResponse({
    status: 200,
    description: 'Package deleted successfully',
    type: SuccessMessageResponse,
  })
  @ApiResponse({ status: 404, description: 'Package not found' })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.packageService.remove(id);
    return new SuccessMessageResponse('Package deleted successfully');
  }
private mapPackageToResponse(
    pkg: any,
    lang: string = 'en',
    currencyHeader: string = 'SAR'
  ): PackageResponse {
    const isUSD = currencyHeader === 'USD';

    // Determine currency and price based on headers
    const currency = isUSD
      ? (lang === 'ar' ? pkg.currencyUSDAr : pkg.currencyUSDEn)
      : (lang === 'ar' ? pkg.currencySarAr : pkg.currencySarEn);

    const price = isUSD ? pkg.priceUsd : pkg.priceSar;

    // Determine text content based on language
    const description = lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn;
    const offerKind = lang === 'ar' ? pkg.offerKindAr : pkg.offerKindEn;
    const packages = lang === 'ar' ? pkg.packagesAr : pkg.packagesEn;

    return new PackageResponse(
      pkg.id,
      description,
      price,
      currency,
      pkg.image,
      pkg.badge,
      offerKind,
      packages,
    );
  }
}