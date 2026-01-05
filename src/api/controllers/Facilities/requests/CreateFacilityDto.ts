import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsEnum, ValidateNested, IsNumber, IsInt, Min } from 'class-validator';

export enum FacilityType {
  LAUNDRY_SERVICE = 'laundry_service',
  LUGGAGE_SERVICE = 'luggage_service',
  ROOM_SERVICE = 'room_service',
  AMENITIES = 'amenities',
  FOOD_BEVERAGES = 'food_beverages',
  HYGIENE_TOILETRIES = 'hygiene_toiletries'
}

export enum ServiceCategory {
  LAUNDRY_MEN = 'laundry_men',
  LAUNDRY_WOMEN = 'laundry_women',
  LAUNDRY_KIDS = 'laundry_kids',
  LAUNDRY_GENERAL = 'laundry_general'
}

export enum ServiceType {
  QUICK = 'quick',
  NORMAL = 'normal',
  DRY_WASHING = 'dry_washing',
  STEAM_WASHING = 'steam_washing',
  CLOTHES_IRONING = 'clothes_ironing'
}

export class FacilityOptionDto {
  @ApiProperty({ example: 'option-1' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Option 1' })
  @IsString()
  @IsNotEmpty()
  titleEn: string;

  @ApiProperty({ example: 'الخيار 1' })
  @IsString()
  @IsNotEmpty()
  titleAr: string;

  @ApiProperty({ example: 120.00, required: false })
  @IsNumber()
  @IsOptional()
  priceSar?: number;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for this option (default: 1)'
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  quantity?: number = 1;

  @ApiProperty({ example: 'Description', required: false })
  @IsString()
  @IsOptional()
  descriptionEn?: string;

  @ApiProperty({ example: 'وصف', required: false })
  @IsString()
  @IsOptional()
  descriptionAr?: string;
}

export class SubItemDto {
  @ApiProperty({ example: 'subitem-1' })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ example: 'Sub Item 1' })
  @IsString()
  @IsNotEmpty()
  titleEn: string;

  @ApiProperty({ example: 'عنصر فرعي 1' })
  @IsString()
  @IsNotEmpty()
  titleAr: string;

  @ApiProperty({ example: 120.00, required: false })
  @IsNumber()
  @IsOptional()
  priceSar?: number;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for this sub-item (default: 1)'
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  quantity?: number = 1;

  @ApiProperty({
    enum: ServiceType,
    example: ServiceType.QUICK,
    required: false
  })
  @IsEnum(ServiceType)
  @IsOptional()
  serviceType?: ServiceType;
}

export class CreateFacilityDto {
  @ApiProperty({ enum: FacilityType, example: FacilityType.AMENITIES })
  @IsEnum(FacilityType)
  @IsNotEmpty()
  facilityType: FacilityType;

  @ApiProperty({ example: 'Soap' })
  @IsString()
  @IsNotEmpty()
  titleEn: string;

  @ApiProperty({ example: 'صابون' })
  @IsString()
  @IsNotEmpty()
  titleAr: string;

  @ApiProperty({ example: 'icon-soap', required: false })
  @IsString()
  @IsOptional()
  icon?: string;

  @ApiProperty({ example: 120.00, required: false })
  @IsNumber()
  @IsOptional()
  priceSar?: number;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for the item (default: 1, applies to hygiene_toiletries and food_beverages)'
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  quantity?: number = 1;

  @ApiProperty({ example: 'Description', required: false })
  @IsString()
  @IsOptional()
  descriptionEn?: string;

  @ApiProperty({ example: 'وصف', required: false })
  @IsString()
  @IsOptional()
  descriptionAr?: string;

  @ApiProperty({
    enum: ServiceCategory,
    example: ServiceCategory.LAUNDRY_MEN,
    required: false
  })
  @IsEnum(ServiceCategory)
  @IsOptional()
  serviceCategory?: ServiceCategory;

  @ApiProperty({
    enum: ServiceType,
    example: ServiceType.QUICK,
    required: false
  })
  @IsEnum(ServiceType)
  @IsOptional()
  serviceType?: ServiceType;

  @ApiProperty({ example: 'parent-uuid', required: false })
  @IsString()
  @IsOptional()
  parentId?: string;

  @ApiProperty({ example: 1, required: false })
  @IsNumber()
  @IsOptional()
  orderIndex?: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  hasOptions?: boolean;

  @ApiProperty({ type: [FacilityOptionDto], required: false })
  @ValidateNested({ each: true })
  @Type(() => FacilityOptionDto)
  @IsArray()
  @IsOptional()
  options?: FacilityOptionDto[];

  @ApiProperty({ type: [SubItemDto], required: false })
  @ValidateNested({ each: true })
  @Type(() => SubItemDto)
  @IsArray()
  @IsOptional()
  subItems?: SubItemDto[];
}