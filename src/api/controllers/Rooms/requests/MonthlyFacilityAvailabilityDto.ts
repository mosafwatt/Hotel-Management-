
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsArray, IsNumber, Min, Max } from 'class-validator';
import { BuildingType } from '../../Buildings/requests/BuildingSearchDto';

export class MonthlyFacilityAvailabilityDto {
  @ApiProperty({
    enum: BuildingType,
    example: 'el_souq',
    description: 'Building type'
  })
  @IsNotEmpty()
  building: BuildingType;

  @ApiProperty({
    type: String,
    example: 'facility-1-uuid,facility-2-uuid',
    description: 'Comma-separated list of facility IDs',
    required: false
  })
  @IsString()
  @IsOptional()
  facilities?: string;

  @ApiProperty({
    example: 2025,
    description: 'Year to check availability for',
    required: false
  })
  @IsNumber()
  @Min(2024)
  @Max(2027)
  @IsOptional()
  year?: number;
}