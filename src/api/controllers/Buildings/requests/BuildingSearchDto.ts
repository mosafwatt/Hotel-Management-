
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsDateString, IsInt, Min, IsNotEmpty } from 'class-validator';
import { Base64ImageDto } from '../../../../utils/ImageUploadDto';

export enum BuildingType {
  EL_SOUQ = 'el_souq',
  GARDEN = 'garden'
}

export class BuildingSearchDto {
  @ApiProperty({
    enum: BuildingType,
    example: BuildingType.EL_SOUQ,
    description: 'Building type (required)'
  })
  @IsEnum(BuildingType)
  building: BuildingType;

  @ApiProperty({
    example: '2024-01-15',
    description: 'Check-in date (optional)',
    required: false
  })
  @IsDateString()
  @IsOptional()
  checkinDate?: string;

  @ApiProperty({
    example: '2024-01-20',
    description: 'Check-out date (optional)',
    required: false
  })
  @IsDateString()
  @IsOptional()
  checkoutDate?: string;

  @ApiProperty({
    example: 2,
    description: 'Number of persons (optional)',
    required: false
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  persons?: number;
}

export class CreateBuildingDto extends Base64ImageDto {
  @ApiProperty({ enum: BuildingType, example: BuildingType.EL_SOUQ })
  @IsEnum(BuildingType)
  @IsNotEmpty()
  type: BuildingType;

  @ApiProperty({ example: 'El Souq Building' })
  @IsString()
  @IsNotEmpty()
  nameEn: string;

  @ApiProperty({ example: 'مبنى السوق' })
  @IsString()
  @IsNotEmpty()
  nameAr: string;

  @ApiProperty({ example: 'Luxury accommodations in the heart of the traditional market area' })
  @IsString()
  @IsNotEmpty()
  descriptionEn: string;

  @ApiProperty({ example: 'إقامة فاخرة في قلب منطقة السوق التقليدية' })
  @IsString()
  @IsNotEmpty()
  descriptionAr: string;

  @ApiProperty({ example: 'Traditional Luxury' })
  @IsString()
  @IsOptional()
  offerKindEn?: string;

  @ApiProperty({ example: 'رفاهية تقليدية' })
  @IsString()
  @IsOptional()
  offerKindAr?: string;

  @ApiProperty({ example: 'Premium room, daily cleaning, breakfast, WiFi, market access' })
  @IsString()
  @IsOptional()
  packagesEn?: string;

  @ApiProperty({ example: 'غرفة فاخرة، تنظيف يومي، إفطار، وايفاي، دخول للسوق' })
  @IsString()
  @IsOptional()
  packagesAr?: string;

  @ApiProperty({ example: 'Popular' })
  @IsString()
  @IsOptional()
  badge?: string;
}

export class UpdateBuildingDto extends PartialType(CreateBuildingDto) {}
