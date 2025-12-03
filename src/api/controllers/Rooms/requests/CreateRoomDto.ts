import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsBoolean, IsOptional, IsEnum, IsArray, Min, Max } from 'class-validator';

export enum BedType {
  SINGLE = 'single',
  DOUBLE = 'double',
  TWIN = 'twin'
}

export enum RoomType {
  SINGLE = 'single',
  DOUBLE = 'double',
  TWIN = 'twin'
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

  @ApiProperty({ example: 'double', enum: BedType })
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

  @ApiProperty({ example: true })
  @IsBoolean()
  isAvailable: boolean;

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

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  showDosh?: boolean;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  showScreen?: boolean;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  showWifi?: boolean;


}