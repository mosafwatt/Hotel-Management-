// src/controllers/Rooms/requests/RoomFacilityDto.ts

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsArray, IsOptional, ArrayNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class AddFacilitiesToRoomDto {
  @ApiProperty({
    type: [String],
    example: ['facility-1-uuid', 'facility-2-uuid'],
    description: 'Array of facility IDs to add to the room'
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  facilityIds: string[];
}

export class RemoveFacilitiesFromRoomDto {
  @ApiProperty({
    type: [String],
    example: ['facility-1-uuid', 'facility-2-uuid'],
    description: 'Array of facility IDs to remove from the room'
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  facilityIds: string[];
}

export class SetRoomFacilitiesDto {
  @ApiProperty({
    type: [String],
    example: ['facility-1-uuid', 'facility-2-uuid'],
    description: 'Array of facility IDs to set for the room (replaces all existing)'
  })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  facilityIds: string[];
}

export class FindRoomsByFacilitiesDto {
  @ApiProperty({
    type: String,
    example: 'facility-1-uuid,facility-2-uuid',
    description: 'Comma-separated list of facility IDs'
  })
  @IsString()
  @IsNotEmpty()
  facilities: string;

  @ApiProperty({
    example: 'el_souq',
    description: 'Optional building filter',
    required: false
  })
  @IsString()
  @IsOptional()
  building?: string;
}

export class CheckRoomFacilitiesDto {
  @ApiProperty({
    type: String,
    example: 'facility-1-uuid,facility-2-uuid',
    description: 'Comma-separated list of facility IDs to check'
  })
  @IsString()
  @IsNotEmpty()
  facilities: string;
}