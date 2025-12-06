import { ApiProperty } from '@nestjs/swagger';

export class StaySummary {
  @ApiProperty({
    example: '3 Months',
    description: 'Duration of the stay plan'
  })
  stay_plan: string;

  @ApiProperty({
    example: '2025-01-01',
    description: 'Start date of the stay'
  })
  start_date: string;

  @ApiProperty({
    example: '2025-03-31',
    description: 'End date of the stay'
  })
  end_date: string;

  @ApiProperty({
    example: '36,000 SAR',
    description: 'Total rent amount for the entire stay'
  })
  total_rent: string;

  @ApiProperty({
    example: '12,000 SAR',
    description: 'Monthly rent amount'
  })
  monthly_rent: string;

  @ApiProperty({
    example: 'Active',
    enum: ['Active', 'Inactive'],
    description: 'Current status of the stay'
  })
  status: string;
}

export class MonthlyPaymentStatusItem {
  @ApiProperty({
    example: 'January',
    description: 'Month name'
  })
  month: string;

  @ApiProperty({
    example: '12,000 SAR',
    description: 'Rent amount for the month'
  })
  rent_amount: string;

  @ApiProperty({
    example: 'Paid',
    enum: ['Paid', 'Unpaid'],
    description: 'Payment status for the month'
  })
  status: string;
}

export class ServiceUsed {
  @ApiProperty({
    example: 'Room Cleaning',
    description: 'Name of the service used'
  })
  service: string;

  @ApiProperty({
    example: '150 SAR',
    description: 'Amount charged for the service'
  })
  rent_amount: string;

  @ApiProperty({
    example: 'Paid',
    enum: ['Paid', 'Unpaid'],
    description: 'Payment status for the service'
  })
  status: string;
}

export class PaymentHistoryResponse {
  @ApiProperty()
  stay_summary: StaySummary;

  @ApiProperty({
    type: [MonthlyPaymentStatusItem],
    description: 'Empty array for now - will be implemented later'
  })
  monthly_payment_status: MonthlyPaymentStatusItem[];

  @ApiProperty({
    type: [ServiceUsed],
    description: 'Empty array for now - will be implemented later'
  })
  services_used: ServiceUsed[];
}