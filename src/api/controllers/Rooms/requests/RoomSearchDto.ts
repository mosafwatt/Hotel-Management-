import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, IsEnum, IsDateString } from 'class-validator';

export enum RoomType {
  SINGLE = 'single',
  DOUBLE = 'double',
  STANDARD = 'standard',
  DELUXE = 'deluxe',
  TWIN = 'twin',
  SUITE = 'suite',
  EXECUTIVE_SUITE = 'executive_suite',
  CONNECTING_ROOM = 'connecting_room'
}

export enum BedType {
  SINGLE_BED = 'single_bed',
  TWIN_BEDS = 'twin_beds',
  QUEEN_BED = 'queen_bed',
  KING_BED = 'king_bed',
  EXTRA_BED = 'extra_bed',
  SOFA_BED = 'sofa_bed',
  BUNK_BED = 'bunk_bed'
}

export enum Building {
  EL_SOUQ = 'el_souq',
  GARDEN = 'garden'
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

  @ApiProperty({
    enum: RoomType,
    required: false,
    description: 'Room types: single, double, standard, deluxe, twin, suite, executive_suite, connecting_room'
  })
  @IsOptional()
  @IsEnum(RoomType)
  roomType?: RoomType;

  @ApiProperty({
    enum: BedType,
    required: false,
    description: 'Bed types: single_bed, twin_beds, queen_bed, king_bed, extra_bed, sofa_bed, bunk_bed'
  })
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