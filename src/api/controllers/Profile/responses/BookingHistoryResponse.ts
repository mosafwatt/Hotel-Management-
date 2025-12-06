import { ApiProperty } from '@nestjs/swagger';

class StaySummary {
  @ApiProperty({ description: 'Stay plan' })
  stayPlan: string;

  @ApiProperty({ description: 'Start date' })
  startDate: Date;

  @ApiProperty({ description: 'End date' })
  endDate: Date;

  @ApiProperty({ description: 'Monthly rent' })
  monthlyRent: number;

  @ApiProperty({ description: 'Total rent' })
  totalRent: number;

  @ApiProperty({
    description: 'Status',
    enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']
  })
  status: string;

  @ApiProperty({ description: 'Room name' })
  roomName: string;

  @ApiProperty({ description: 'Number of guests' })
  numberOfGuests: number;
}

class MonthlyPayment {
  @ApiProperty({ description: 'Month' })
  month: string;

  @ApiProperty({ description: 'Amount due' })
  amountDue: number;

  @ApiProperty({ description: 'Amount paid' })
  amountPaid: number;

  @ApiProperty({
    description: 'Payment status',
    enum: ['paid', 'pending', 'overdue']
  })
  status: string;

  @ApiProperty({ description: 'Due date' })
  dueDate: Date;
}

class ServiceUsed {
  @ApiProperty({ description: 'Service name' })
  serviceName: string;

  @ApiProperty({ description: 'Service type' })
  serviceType: string;

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Usage date' })
  usageDate: Date;

  @ApiProperty({ description: 'Status' })
  status: string;
}

export class BookingHistoryResponse {
  @ApiProperty({ type: [StaySummary] })
  staySummaries: StaySummary[];

  @ApiProperty({ type: [MonthlyPayment] })
  monthlyPayments: MonthlyPayment[];

  @ApiProperty({ type: [ServiceUsed] })
  servicesUsed: ServiceUsed[];
}