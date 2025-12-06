import { ApiProperty } from '@nestjs/swagger';

class PaymentInfo {
  @ApiProperty({
    description: 'Payment method',
    enum: ['credit_card', 'debit_card', 'bank_transfer', 'cash']
  })
  paymentMethod: string;

  @ApiProperty({ description: 'Card holder name' })
  cardHolderName: string;

  @ApiProperty({ description: 'Card last 4 digits' })
  cardLastFour: string;

  @ApiProperty({ description: 'Billing address' })
  billingAddress: string;

  @ApiProperty({ description: 'Deposit required' })
  depositRequired: boolean;

  @ApiProperty({ description: 'Deposit amount' })
  depositAmount: number;
}

class PaymentHistory {
  @ApiProperty({ description: 'Payment ID' })
  paymentId: string;

  @ApiProperty({ description: 'Amount' })
  amount: number;

  @ApiProperty({ description: 'Currency' })
  currency: string;

  @ApiProperty({
    description: 'Status',
    enum: ['pending', 'completed', 'failed', 'refunded']
  })
  status: string;

  @ApiProperty({ description: 'Payment date' })
  paymentDate: Date;

  @ApiProperty({ description: 'Transaction ID' })
  transactionId: string;

  @ApiProperty({ description: 'Booking reference' })
  bookingReference: string;
}

export class PaymentHistoryResponse {
  @ApiProperty({ type: PaymentInfo })
  paymentInformation: PaymentInfo;

  @ApiProperty({ type: [PaymentHistory] })
  paymentHistory: PaymentHistory[];
}