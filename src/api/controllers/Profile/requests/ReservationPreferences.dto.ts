import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsBoolean, IsEnum } from 'class-validator';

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
  })
  @IsOptional()
  @IsString()
  room_type_preference?: string;

  @ApiProperty({
    required: false,
    example: 'Twin',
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
  smoking_preference?: boolean;

  // @ApiProperty({
  //   required: false,
  //   enum: ['credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'],
  //   example: 'credit_card'
  // })
  // @IsOptional()
  // @IsString()
  // payment_method_preference?: string;

  // @ApiProperty({
  //   required: false,
  //   type: 'object',
  //   example: {
  //     early_check_in: true,
  //     late_check_out: false,
  //     baby_crib: true,
  //     extra_bed: false,
  //     connecting_rooms: false,
  //     high_floor: true,
  //     low_floor: false,
  //     extra_pillows: true
  //   }
  // })
  // @IsOptional()
  // special_requests?: {
  //   early_check_in: boolean;
  //   late_check_out: boolean;
  //   baby_crib: boolean;
  //   extra_bed: boolean;
  //   connecting_rooms: boolean;
  //   high_floor: boolean;
  //   low_floor: boolean;
  //   extra_pillows: boolean;
  // };
}