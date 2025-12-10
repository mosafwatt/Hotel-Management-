import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsBoolean, IsOptional, IsEnum, IsArray, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export enum BedType {
  SINGLE_BED = 'single_bed',
  TWIN_BEDS = 'twin_beds',
  QUEEN_BED = 'queen_bed',
  KING_BED = 'king_bed',
  EXTRA_BED = 'extra_bed',
  SOFA_BED = 'sofa_bed',
  BUNK_BED = 'bunk_bed'
}

export enum RoomType {
  SINGLE = 'single',
  DOUBLE = 'double',
  STANDARD = 'standard',
  DELUXE = 'deluxe',
  TWIN = 'twin',
  SUITE = 'suite',
  EXECUTIVE_SUITE = 'executive_suite',
  CONNECTING_ROOM = 'connecting_room'
}

export class CreateRoomDto {
  @ApiProperty({ example: 'Deluxe Room' })
  @IsString()
  nameEn: string;

  @ApiProperty({ example: 'غرفة ديلوكس' })
  @IsString()
  nameAr: string;

  @ApiProperty({ example: 'el_souq' })
  @IsString()
  buildingType: string;

  @ApiProperty({ example: 'deluxe', enum: RoomType })
  @IsEnum(RoomType)
  roomType: RoomType;

  @ApiProperty({ example: 'queen_bed', enum: BedType })
  @IsEnum(BedType)
  bedType: BedType;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(1)
  @Max(10)
  maxGuests: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  roomCount: number;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value; // Let class-validator handle invalid values
  })
  isAvailable?: boolean;

  @ApiProperty({ example: 'medium' })
  @IsString()
  season: string;

  @ApiProperty({ example: 500.00 })
  @IsNumber()
  priceSar: number;

  @ApiProperty({ example: 133.33 })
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
  image?: string;


  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  showDosh?: boolean;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  showScreen?: boolean;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  showWifi?: boolean;

}