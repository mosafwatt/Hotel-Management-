import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsEnum, IsDateString } from 'class-validator';

export enum Building {
  EL_SOUQ = 'el_souq',
  GARDEN = 'garden'
}

export enum RoomType {
  STANDARD = 'standard',
  DELUXE = 'deluxe',
  SUITE = 'suite'
}

export enum Season {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

export enum Availability {
  AVAILABLE = 'available',
  UNAVAILABLE = 'unavailable'
}

export enum BedType {
  SINGLE = 'single',
  DOUBLE = 'double',
  TWIN = 'twin'
}

export class RoomSearchDto {
  @ApiProperty({ enum: Building, required: false })
  @IsOptional()
  @IsEnum(Building)
  building?: Building;

  @ApiProperty({ enum: Availability, required: false })
  @IsOptional()
  @IsEnum(Availability)
  availability?: Availability;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  guests?: number;

  @ApiProperty({ enum: RoomType, required: false })
  @IsOptional()
  @IsEnum(RoomType)
  roomType?: RoomType;

  @ApiProperty({ enum: BedType, required: false })
  @IsOptional()
  @IsEnum(BedType)
  bedType?: BedType;

  @ApiProperty({ enum: Season, required: false })
  @IsOptional()
  @IsEnum(Season)
  season?: Season;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  roomCount?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiProperty({ example: '2024-12-01', required: false })
  @IsOptional()
  @IsDateString()
  checkinMonth?: string;

  @ApiProperty({ example: '2025-02-01', required: false })
  @IsOptional()
  @IsDateString()
  checkoutMonth?: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsString({ each: true })
  facilityIds?: string[];
}