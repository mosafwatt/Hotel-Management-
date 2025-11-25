import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsBoolean, IsOptional } from 'class-validator';

export class CreateRoomDto {
  @ApiProperty({ example: 'Deluxe Twin Room' })
  @IsString()
  @IsNotEmpty()
  nameEn: string;

  @ApiProperty({ example: 'غرفة توأم ديلوكس' })
  @IsString()
  @IsNotEmpty()
  nameAr: string;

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
}
