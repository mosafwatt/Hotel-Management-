import { ApiProperty } from '@nestjs/swagger';

class ReservationPreferences {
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
    example: '0 ground',
    nullable: true
  })
  accessibility_needs: string;

  @ApiProperty({
    example: false,
    default: false
  })
  smoking: boolean;
}

class StayInformation {
  @ApiProperty({
    example: '2024-04-12',
    nullable: true
  })
  check_in_date: string;

  @ApiProperty({
    example: '2024-04-16',
    nullable: true
  })
  check_out_date: string;

  @ApiProperty({
    example: 3,
    nullable: true
  })
  number_of_nights: number;

  @ApiProperty({
    example: { adults: 2, children: 0 }
  })
  number_of_guests: {
    adults: number;
    children: number;
  };
}

class AdditionalNotes {
  @ApiProperty({
    example: 'Late Checkout',
    nullable: true
  })
  special_requests: string;

  @ApiProperty({
    example: 'Gold VIP',
    nullable: true
  })
  vip_status: string;

  @ApiProperty({
    example: '54367',
    nullable: true
  })
  loyalty_program_id: string;
}

export class ReservationPreferencesResponse {
  @ApiProperty()
  reservation_preferences: ReservationPreferences;

  @ApiProperty()
  stay_information: StayInformation;

  @ApiProperty()
  additional_notes: AdditionalNotes;
}