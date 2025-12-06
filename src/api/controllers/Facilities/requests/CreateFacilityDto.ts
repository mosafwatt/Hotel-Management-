import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsEnum, ValidateNested } from 'class-validator';

export enum FacilityType {
  AMENITIES = 'amenities',
  ROOM_SERVICE = 'room_service',
  LUGGAGE_SERVICE = 'luggage_service',
  LAUNDRY_MEN = 'laundry_men',
  LAUNDRY_WOMEN = 'laundry_women',
  LAUNDRY_KIDS = 'laundry_kids'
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

  @ApiProperty({ example: 'option 1', required: false })
  @IsString()
  @IsOptional()
  values?: string;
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

  @ApiProperty({ type: [FacilityOptionDto], required: false })
  @ValidateNested({ each: true })
  @Type(() => FacilityOptionDto)
  @IsArray()
  @IsOptional()
  options?: FacilityOptionDto[];

  @ApiProperty({ example: 'Toiletries', required: false })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiProperty({ example: 'quick', required: false })
  @IsString()
  @IsOptional()
  serviceType?: string;
}