import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsBoolean, Min, IsArray, IsEnum } from 'class-validator';

export enum BedType {
  SINGLE_BED = 'single_bed',
  TWIN_BEDS = 'twin_beds',
  QUEEN_BED = 'queen_bed',
  KING_BED = 'king_bed',
  EXTRA_BED = 'extra_bed',
  SOFA_BED = 'sofa_bed',
  BUNK_BED = 'bunk_bed'
}

export class CreatePackageDto {
  @ApiProperty({ example: 'el_souq', required: false })
  @IsOptional()
  @IsString()
  buildingType?: string;

  @ApiProperty({ example: 'Monthly Package', required: false })
  @IsOptional()
  @IsString()
  nameEn?: string;

  @ApiProperty({ example: 'باقة شهرية', required: false })
  @IsOptional()
  @IsString()
  nameAr?: string;

  @ApiProperty({ example: 'All-inclusive monthly package' })
  @IsString()
  descriptionEn: string;

  @ApiProperty({ example: 'باقة شاملة شهرية' })
  @IsString()
  descriptionAr: string;


  @ApiProperty({ example: 1500.00 })
  @IsNumber()
  priceSar: number;

  @ApiProperty({ example: 400.00 })
  @IsNumber()
  priceUsd: number;

  @ApiProperty({ example: 'ر.س', required: false })
  @IsOptional()
  @IsString()
  currencySarAr?: string;

  @ApiProperty({ example: 'SAR', required: false })
  @IsOptional()
  @IsString()
  currencySarEn?: string;

  @ApiProperty({ example: 'دولار', required: false })
  @IsOptional()
  @IsString()
  currencyUSDAr?: string;

  @ApiProperty({ example: 'USD', required: false })
  @IsOptional()
  @IsString()
  currencyUSDEn?: string;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Room image file',
    required: false,
  })
  @IsOptional()
  @IsString()
  image?: string;

    @ApiProperty({
    enum: BedType,
    required: false,
    description: 'Bed types: single_bed, twin_beds, queen_bed, king_bed, extra_bed, sofa_bed, bunk_bed'
  })
  @IsOptional()
  @IsEnum(BedType)
  bedType?: BedType;


  @ApiProperty({ example: 'Best Value', required: false })
  @IsOptional()
  @IsString()
  badge?: string;

  @ApiProperty({ example: 'Special Offer', required: false })
  @IsOptional()
  @IsString()
  offerKindEn?: string;

  @ApiProperty({ example: 'عرض خاص', required: false })
  @IsOptional()
  @IsString()
  offerKindAr?: string;

  @ApiProperty({ example: 'Includes breakfast and laundry', required: false })
  @IsOptional()
  @IsString()
  packagesEn?: string;

  @ApiProperty({ example: 'يشمل الإفطار والغسيل', required: false })
  @IsOptional()
  @IsString()
  packagesAr?: string;

  @ApiProperty({ example: 3 })
  @IsNumber()
  @Min(1)
  durationMonths: number;

  // @ApiProperty({ type: [String], required: false })
  // @IsOptional()
  // @IsArray()
  // facilityIds?: string[];
}