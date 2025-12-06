import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsBoolean, IsEnum, IsDateString } from 'class-validator';

export enum RoomTypeEnum {
  SINGLE = 'single',
  DOUBLE = 'double',
  STANDARD = 'standard',
  DELUXE = 'deluxe',
  TWIN = 'twin',
  SUITE = 'suite',
  EXECUTIVE_SUITE = 'executive_suite',
  CONNECTING_ROOM = 'connecting_room'
}

export enum BedTypeEnum {
  SINGLE_BED = 'single_bed',
  TWIN_BEDS = 'twin_beds',
  QUEEN_BED = 'queen_bed',
  KING_BED = 'king_bed',
  EXTRA_BED = 'extra_bed',
  SOFA_BED = 'sofa_bed',
  BUNK_BED = 'bunk_bed'
}

export class UpdateReservationPreferencesDto {
  @ApiProperty({
    required: false,
    example: 'Double',
    description: 'Can be display name (Double) or database value (double)'
  })
  @IsOptional()
  @IsString()
  room_type_preference?: string;

  @ApiProperty({
    required: false,
    example: 'Twin',
    description: 'Can be display name (Twin) or database value (twin_beds)'
  })
  @IsOptional()
  @IsString()
  bed_type_preference?: string;

  @ApiProperty({ required: false, example: 4 })
  @IsOptional()
  @IsNumber()
  preferred_floor_level?: number;

  @ApiProperty({ required: false, example: 'Wheelchair access required' })
  @IsOptional()
  @IsString()
  accessibility_needs?: string;

  @ApiProperty({ required: false, example: false })
  @IsOptional()
  @IsBoolean()
  smoking?: boolean;

  // Stay Information
  @ApiProperty({ required: false, example: '2024-04-12' })
  @IsOptional()
  @IsDateString()
  check_in_date?: string;

  @ApiProperty({ required: false, example: '2024-04-16' })
  @IsOptional()
  @IsDateString()
  check_out_date?: string;

  @ApiProperty({ required: false, example: 2 })
  @IsOptional()
  @IsNumber()
  number_of_guests?: number;

  // Additional Notes
  @ApiProperty({ required: false, example: 'Late Checkout' })
  @IsOptional()
  @IsString()
  special_requests?: string;

  @ApiProperty({
    required: false,
    example: 'Gold',
    enum: ['', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond']
  })
  @IsOptional()
  @IsString()
  vip_status?: string;

  @ApiProperty({ required: false, example: '54367' })
  @IsOptional()
  @IsString()
  loyalty_program_id?: string;
}