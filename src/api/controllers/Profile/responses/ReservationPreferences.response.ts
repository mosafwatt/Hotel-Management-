import { ApiProperty } from '@nestjs/swagger';

export class ReservationPreferencesResponse {
  @ApiProperty({
    example: 'Double',
    enum: ['Single', 'Double', 'Standard', 'Deluxe', 'Twin', 'Suite', 'Executive Suite', 'Connecting Room'],
    nullable: true
  })
  room_type_preference: string;

  @ApiProperty({
    example: 'Twin',
    enum: ['Single Bed', 'Twin Beds', 'Queen Bed', 'King Bed', 'Extra Bed', 'Sofa Bed', 'Bunk Bed'],
    nullable: true
  })
  bed_type_preference: string;

  @ApiProperty({
    example: 4,
    nullable: true
  })
  preferred_floor_level: number;

  @ApiProperty({
    example: 'Wheelchair access required',
    nullable: true
  })
  accessibility_needs: string;

  @ApiProperty({
    example: false,
    default: false
  })
  smoking: boolean;

  @ApiProperty({
    example: 'Credit Card',
    nullable: true
  })
  payment_method_preference: string;

  @ApiProperty({
    example: {
      early_check_in: true,
      late_check_out: false,
      baby_crib: true,
      extra_bed: false,
      connecting_rooms: false,
      high_floor: true,
      low_floor: false,
      extra_pillows: true
    },
    nullable: true
  })
  special_requests: any;

  @ApiProperty({
    example: '2024-04-12T10:00:00Z'
  })
  updated_at: string;
}