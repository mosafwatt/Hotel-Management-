import { ApiProperty } from '@nestjs/swagger';

export class AdditionalNotesResponse {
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

    @ApiProperty({
    example: 'Customer prefers a room with a sea view and extra pillows.',
    nullable: true
  })
  additional_notes: string;

  @ApiProperty({
    example: '2024-04-12T10:00:00Z'
  })
  updated_at: string;
}