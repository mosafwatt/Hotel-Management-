
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsArray, IsOptional, IsEnum } from 'class-validator';
import { BuildingType } from '../../Buildings/requests/BuildingSearchDto';

export class CalendarAvailabilityQueryDto {
  @ApiProperty({
    enum: BuildingType,
    example: 'el_souq',
    description: 'Building type (el_souq or garden)'
  })
  @IsEnum(BuildingType)
  @IsNotEmpty()
  building: BuildingType;

  @ApiProperty({
    type: String,
    example: '2025-01,2025-02,2025-03',
    description: 'Comma-separated list of consecutive months in YYYY-MM format (1-12 months)'
  })
  @IsString()
  @IsNotEmpty()
  selectedMonths: string;

  @ApiProperty({
    type: String,
    example: 'facility-1-uuid,facility-2-uuid',
    description: 'Optional comma-separated list of facility IDs to filter rooms',
    required: false
  })
  @IsString()
  @IsOptional()
  facilities?: string;
}