import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class CreatePackageDto {
  @ApiProperty({ example: 'Stay 3 nights and get 1 night free' })
  @IsString()
  @IsNotEmpty()
  descriptionEn: string;

  @ApiProperty({ example: 'أقم 3 ليالٍ واحصل على ليلة مجانية' })
  @IsString()
  @IsNotEmpty()
  descriptionAr: string;

  @ApiProperty({ example: 2000 })
  @IsNumber()
  @IsNotEmpty()
  priceSar: number;

  @ApiProperty({ example: 533 })
  @IsNumber()
  @IsNotEmpty()
  priceUsd: number;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Package image',
    required: false
  })
  @IsOptional()
  image?: any;

  @ApiProperty({ example: 'Hot Deal' })
  @IsString()
  @IsOptional()
  badge?: string;

  @ApiProperty({ example: 'Comfort' })
  @IsString()
  @IsOptional()
  offerKindEn?: string;

  @ApiProperty({ example: 'راحة' })
  @IsString()
  @IsOptional()
  offerKindAr?: string;

  @ApiProperty({ example: 'Room, cleaning, food and delivery' })
  @IsString()
  @IsOptional()
  packagesEn?: string;

  @ApiProperty({ example: 'غرفة، تنظيف، طعام وتوصيل' })
  @IsString()
  @IsOptional()
  packagesAr?: string;
}