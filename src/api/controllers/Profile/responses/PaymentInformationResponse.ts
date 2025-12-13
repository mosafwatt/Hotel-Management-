import { ApiProperty } from '@nestjs/swagger';

class PaymentInformation {
  @ApiProperty({
    example: 'Credit Card',
    enum: ['Credit Card', 'Debit Card', 'Cash', 'Online Payment', 'Bank Transfer', 'POS Terminal', 'Loyalty Points', 'Corporate Billing']
  })
  payment_method: string;

  @ApiProperty({
    example: '123 Main St, Cairo, Egypt',
    nullable: true
  })
  billing_address: string;

  @ApiProperty({
    example: 'Mohamed Ali',
    nullable: true
  })
  card_holder_name: string;

  @ApiProperty({
    example: '324',
    nullable: true
  })
  card_last_4_digits: string;

  @ApiProperty({
    example: 'yes',
    enum: ['yes', 'no']
  })
  deposit_required: string;
}

export class PaymentInformationResponse {
  @ApiProperty()
  payment_information: PaymentInformation;
}