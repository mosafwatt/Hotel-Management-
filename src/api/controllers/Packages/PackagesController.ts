import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, Headers, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader, ApiQuery, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';

import { PackageService } from '../../services/PackageService';
import { CreatePackageDto } from './requests/CreatePackageDto';
import { UpdatePackageDto } from './requests/UpdatePackageDto';
import { PackageResponse } from './responses/PackageResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { Package } from '../../models/Package.entity';
import { LocalizationHelper } from '../../../common/helpers/localization.helper';
import { PackageWithCalendarResponse } from './responses/PackageWithCalendarResponse';
import { FullPackageResponse } from './responses/FullPackageResponse';

@ApiTags('Packages')
@Controller('packages')
export class PackagesController {
  constructor(private readonly packageService: PackageService) {}

  // ============ CRUD Operations ============
  @Post()
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Create a new package' })
  async create(
    @Body() createPackageDto: CreatePackageDto,
    @UploadedFile() imageFile?: Express.Multer.File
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
  @ApiOperation({ summary: 'Update package' })
  async update(
    @Param('id') id: string,
    @Body() updatePackageDto: UpdatePackageDto,
    @UploadedFile() imageFile?: Express.Multer.File
  ): Promise<PackageResponse> {
    if (imageFile) {
      updatePackageDto.image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString('base64')}`;
    }
    const pkg = await this.packageService.update(id, updatePackageDto);
    return this.mapPackageToResponse(pkg, 'en', 'SAR');
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a package' })
  @ApiResponse({ status: 200, type: SuccessMessageResponse })
  @ApiResponse({ status: 404, description: 'Package not found' })
  async remove(@Param('id') id: string): Promise<SuccessMessageResponse> {
    await this.packageService.remove(id);
    return new SuccessMessageResponse('Package deleted successfully');
  }

  // ============ Query Operations ============
  @Get()
  @ApiOperation({ summary: 'Get packages for home page' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiHeader({ name: 'Currency', required: false, example: 'SAR' })
  @ApiResponse({ status: 200, type: [PackageResponse] })
  async getHomePagePackages(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<PackageResponse[]> {
    const packages = await this.packageService.findHomePagePackages(3);
    return packages.map(pkg => this.mapPackageToResponse(pkg, lang, currency));
  }

  @Get('all')
  @ApiOperation({ summary: 'Get all packages' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiHeader({ name: 'Currency', required: false, example: 'SAR' })
  @ApiHeader({ name: 'Building-Type', required: false, example: 'el_souq' })
  @ApiResponse({ status: 200, type: [PackageResponse] })
  async getAllPackages(
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR',
    @Headers('Building-Type') buildingType?: string
  ): Promise<PackageResponse[]> {
    const packages = await this.packageService.findAllActive(buildingType);
    return packages.map(pkg => this.mapPackageToResponse(pkg, lang, currency));
  }

  @Get('packages')
  @ApiOperation({ summary: 'Search packages by name' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiHeader({ name: 'Currency', required: false, example: 'SAR' })
  @ApiQuery({ name: 'name', type: String, required: true })
  @ApiResponse({ status: 200, type: [PackageResponse] })
  async searchPackagesByName(
    @Query('name') name: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<PackageResponse[]> {
    const packages = await this.packageService.searchByName(name, lang);
    return packages.map(pkg => this.mapPackageToResponse(pkg, lang, currency));
  }

   // ============ Helper Methods ============
  private mapPackageToResponse(pkg: Package, lang: string, currency: string): PackageResponse {
    const price = LocalizationHelper.getLocalizedPrice(pkg, currency);
    const currencyStr = LocalizationHelper.getLocalizedCurrency(pkg, lang, currency);
    const description = LocalizationHelper.getLocalizedField(pkg, 'description', lang);
    const offerKind = LocalizationHelper.getLocalizedField(pkg, 'offerKind', lang);
    const packages = LocalizationHelper.getLocalizedField(pkg, 'packages', lang);

    return new PackageResponse(
      pkg.id,
      description,
      price,
      currencyStr,
      pkg.image,
      pkg.badge,
      offerKind,
      packages,
      pkg.bedType
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get package by ID with 12-month calendar' })
  @ApiHeader({ name: 'Accept-Language', required: false, example: 'en' })
  @ApiHeader({ name: 'Currency', required: false, example: 'SAR' })
  @ApiResponse({ status: 200, type: PackageWithCalendarResponse })
  @ApiResponse({ status: 404, description: 'Package not found' })
  async findOne(
    @Param('id') id: string,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Currency') currency: string = 'SAR'
  ): Promise<PackageWithCalendarResponse> {
    const pkg = await this.packageService.findOne(id);
    const calendar = await this.packageService.getPackageCalendarForNext12Months(id, lang, currency);
    const packageResponse = this.mapFullPackageToResponse(pkg, lang, currency);

    return new PackageWithCalendarResponse(packageResponse, calendar);
  }

  private mapFullPackageToResponse(pkg: any, lang: string, currency: string): FullPackageResponse {
    // Get localized fields
    const descriptionEn = pkg.descriptionEn || pkg.description || '';
    const descriptionAr = pkg.descriptionAr || pkg.description || '';

    const offerKindEn = pkg.offerKindEn || pkg.offerKind || '';
    const offerKindAr = pkg.offerKindAr || pkg.offerKind || '';

    const packagesEn = pkg.packagesEn || pkg.packages || '';
    const packagesAr = pkg.packagesAr || pkg.packages || '';

    // Get price in SAR (assuming pkg has price field in SAR)
    const priceSAR = pkg.price || pkg.priceSAR || 0;

    // Calculate USD price (example: 1 USD = 3.75 SAR)
    const exchangeRate = 3.75;
    const priceUSD = priceSAR / exchangeRate;

    // Format prices to 2 decimal places
    const formattedPriceSAR = parseFloat(priceSAR.toFixed(2));
    const formattedPriceUSD = parseFloat(priceUSD.toFixed(2));

    return new FullPackageResponse(
      pkg.id,
      descriptionEn,
      descriptionAr,
      formattedPriceSAR,
      formattedPriceUSD,
      'SAR',
      'ر.س',
      'USD',
      'دولار',
      pkg.image || '',
      pkg.badge || '',
      offerKindEn,
      offerKindAr,
      packagesEn,
      packagesAr,
      pkg.bedType || ''
    );
  }
}
