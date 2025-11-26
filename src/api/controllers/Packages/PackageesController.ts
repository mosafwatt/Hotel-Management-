import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers} from '@nestjs/common';
import {ApiTags, ApiOperation, ApiResponse, ApiHeader} from '@nestjs/swagger';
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
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new package' })
  @ApiResponse({
    status: 201,
    description: 'Package created successfully',
    type: PackageResponse,
  })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  async create(@Body() createPackageDto: CreatePackageDto): Promise<PackageResponse> {
    const pkg = await this.packageService.create(createPackageDto);
    return new PackageResponse(
      pkg.id,
      pkg.descriptionEn,
      pkg.priceSar,
      pkg.currencySarEn,
      pkg.image,
      pkg.badge,
    );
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
  @ApiResponse({
    status: 200,
    description: 'All packages retrieved successfully',
    type: [PackageResponse],
  })
  async getAllPackages(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currencyHeader: string = 'SAR',
  ): Promise<PackageResponse[]> {
    const packages = await this.packageService.findAllActive();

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

  @Patch(':id')
  @ApiOperation({ summary: 'Update a package' })
  @ApiResponse({
    status: 200,
    description: 'Package updated successfully',
    type: PackageResponse,
  })
  @ApiResponse({ status: 404, description: 'Package not found' })
  async update(
    @Param('id') id: string,
    @Body() updatePackageDto: UpdatePackageDto,
  ): Promise<PackageResponse> {
    const pkg = await this.packageService.update(id, updatePackageDto);
    return new PackageResponse(
      pkg.id,
      pkg.descriptionEn,
      pkg.priceSar,
      pkg.currencySarEn,
      pkg.image,
      pkg.badge,
      pkg.offerKindEn,
      pkg.packagesEn,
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
}