import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsBoolean, IsNumber, IsDateString, IsEnum } from 'class-validator';

export enum PaymentMethodEnum {
  CREDIT_CARD = 'credit_card',
  DEBIT_CARD = 'debit_card',
  CASH = 'cash',
  ONLINE_PAYMENT = 'online_payment',
  BANK_TRANSFER = 'bank_transfer',
  POS_TERMINAL = 'pos_terminal',
  LOYALTY_POINTS = 'loyalty_points',
  CORPORATE_BILLING = 'corporate_billing'
}

export class UpdatePaymentInformationDto {
  @ApiProperty({
    required: false,
    example: 'Credit Card',
    description: 'Can be display name (Credit Card) or database value (credit_card)'
  })
  @IsOptional()
  @IsString()
  payment_method?: string;

  @ApiProperty({ required: false, example: '123 Main St, Cairo, Egypt' })
  @IsOptional()
  @IsString()
  billing_address?: string;

  @ApiProperty({ required: false, example: 'Mohamed Ali' })
  @IsOptional()
  @IsString()
  card_holder_name?: string;

  @ApiProperty({ required: false, example: '4321' })
  @IsOptional()
  @IsString()
  card_last_4_digits?: string;

  @ApiProperty({
    required: false,
    example: 'yes',
    enum: ['yes', 'no']
  })
  @IsOptional()
  @IsString() 
  @IsEnum(['yes', 'no'])
  deposit_required?: string;


  // @ApiProperty({ required: false, example: 1000, description: 'Optional' })
  // @IsOptional()
  // @IsNumber()
  // amount?: number;

  // @ApiProperty({ required: false, example: '2024-04-12' })
  // @IsOptional()
  // @IsDateString()
  // payment_date?: string;
}