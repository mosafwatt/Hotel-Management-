import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsBoolean, IsOptional, IsEnum } from 'class-validator';
import { Building, RoomType, Season } from './RoomSearchDto';

export class CreateRoomDto {
  @ApiProperty({ example: 'Deluxe Twin Room' })
  @IsString()
  @IsNotEmpty()
  nameEn: string;

  @ApiProperty({ example: 'غرفة توأم ديلوكس' })
  @IsString()
  @IsNotEmpty()
  nameAr: string;

  @ApiProperty({ enum: Building, example: Building.EL_SOUQ })
  @IsEnum(Building)
  @IsNotEmpty()
  buildingType: Building;

  @ApiProperty({ enum: RoomType, example: RoomType.TWIN })
  @IsEnum(RoomType)
  @IsNotEmpty()
  roomType: RoomType;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @IsNotEmpty()
  maxGuests: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  roomCount: number;

  @ApiProperty({ enum: Season, example: Season.MEDIUM })
  @IsEnum(Season)
  @IsNotEmpty()
  season: Season;

  @ApiProperty({ example: 3800 })
  @IsNumber()
  @IsNotEmpty()
  priceSar: number;

  @ApiProperty({ example: 1013 })
  @IsNumber()
  @IsNotEmpty()
  priceUsd: number;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Room main image',
    required: false
  })
  @IsOptional()
  image?: any;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  showScreen?: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  showDosh?: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  showWifi?: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}