import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsBoolean, IsOptional, IsEnum } from 'class-validator';
import { Building, RoomType, Season } from './RoomSearchDto'

export class CreateRoomDto {
  @ApiProperty({ example: 'Deluxe Twin Room' })
  @IsString()
  @IsNotEmpty()
  nameEn: string;

  @ApiProperty({ example: 'غرفة توأم ديلوكس' })
  @IsString()
  @IsNotEmpty()
  nameAr: string;

  @ApiProperty({enum: Building, example: Building.EL_SOUQ, description: 'filter by building'})
  @IsEnum(Building)
  @IsOptional()
  building?: Building;

    @ApiProperty({enum: RoomType, example: RoomType.DOUBLE, description: 'filter by Room Type'})
    @IsEnum(RoomType)
    @IsOptional()
    roomType?: RoomType;

  @ApiProperty({ example: 2})
  @IsNumber()
  @IsNotEmpty()
  maxGuests: number;


  @ApiProperty({ example: 1})
  @IsNumber()
  @IsNotEmpty()
  roomCount: number;

  @ApiProperty({ enum: Season, example: Season.HIGH})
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

  @ApiProperty({ example: '/home/signature/room.png' })
  @IsString()
  @IsNotEmpty()
  mainImage: string;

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


  @ApiProperty({ example: true})
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;
}
