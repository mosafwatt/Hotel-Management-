import { ApiProperty } from '@nestjs/swagger';

export class StayInformationResponse {
  @ApiProperty({
    example: '2024-04-12'
  })
  check_in_date: string;

  @ApiProperty({
    example: '2024-04-16'
  })
  check_out_date: string;

  @ApiProperty({
    example: 4
  })
  number_of_nights: number;

  @ApiProperty({
    example: { adults: 2, children: 1 }
  })
  number_of_guests: {
    adults: number;
    children: number;
  };

  @ApiProperty({
    example: 'business_trip',
    nullable: true
  })
  stay_purpose?: string;

  @ApiProperty({
    example: 'monthly',
    nullable: true
  })
  stay_frequency?: string;

  @ApiProperty({
    example: '2024-04-12T10:00:00Z'
  })
  updated_at: string;
}