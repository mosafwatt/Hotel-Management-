import { ApiProperty } from '@nestjs/swagger';

export class StaySummaryResponse {
  @ApiProperty({ example: '3 Months' })
  stay_plan: string;

  @ApiProperty({ example: '2025-01-01' })
  start_date: string;

  @ApiProperty({ example: '2025-03-31' })
  end_date: string;

  @ApiProperty({ example: '16,000 SAR' })
  total_rent: string;

  @ApiProperty({ example: '5,333 SAR' })
  monthly_rent: string;

  @ApiProperty({
    example: 'active',
    enum: ['active', 'inactive']
  })
  status: string;

  @ApiProperty({ example: '2024-04-02T10:30:00.000Z' })
  updated_at: string;
}