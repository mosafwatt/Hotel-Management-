import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsEnum, ValidateNested } from 'class-validator';
import { FacilityType } from './CreateFacilityDto';
import { FacilityOptionDto } from './CreateFacilityDto';
import { Type } from 'class-transformer';

export class UpdateFacilityOptionDto {
  @ApiProperty({ example: 'option-1', required: false })
  @IsString()
  @IsOptional()
  id?: string;

  @ApiProperty({ example: 'Option 1', required: false })
  @IsString()
  @IsOptional()
  titleEn?: string;

  @ApiProperty({ example: 'الخيار 1', required: false })
  @IsString()
  @IsOptional()
  titleAr?: string;

  @ApiProperty({ example: 'option 1', required: false })
  @IsString()
  @IsOptional()
  values?: string;
}

export class UpdateFacilityDto {
  @ApiProperty({
    enum: FacilityType,
    example: FacilityType.AMENITIES,
    required: false
  })
  @IsEnum(FacilityType)
  @IsOptional()
  facilityType?: FacilityType;

  @ApiProperty({
    example: 'Soap',
    required: false
  })
  @IsString()
  @IsOptional()
  titleEn?: string;

  @ApiProperty({
    example: 'صابون',
    required: false
  })
  @IsString()
  @IsOptional()
  titleAr?: string;

  @ApiProperty({
    type: [UpdateFacilityOptionDto],
    required: false
  })
  @ValidateNested({ each: true })
  @Type(() => UpdateFacilityOptionDto)
  @IsArray()
  @IsOptional()
  options?: UpdateFacilityOptionDto[];

  @ApiProperty({
    example: 'Toiletries',
    required: false
  })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiProperty({
    example: 'quick',
    required: false
  })
  @IsString()
  @IsOptional()
  serviceType?: string;
}