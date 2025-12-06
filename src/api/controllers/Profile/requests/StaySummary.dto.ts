import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber } from 'class-validator';


export class MonthlyPaymentUpdateDto {
  @ApiProperty({ example: 'January' })
  @IsString()
  month: string;

  @ApiProperty({ example: '12000 SAR' })
  @IsString()
  rent_amount: string;

  @ApiProperty({ example: '1 Jan' })
  @IsString()
  date: string;

  @ApiProperty({ example: '2025-01-05' })
  @IsString()
  payment_date: string;

  @ApiProperty({ example: 'Paid' })
  @IsString()
  status: string;
}

export class UpdateStaySummaryDto {
  @ApiProperty({ required: false, example: '3 Months' })
  @IsOptional()
  @IsString()
  stay_plan?: string;

  @ApiProperty({ required: false, example: '2025-01-01' })
  @IsOptional()
  @IsString()
  start_date?: string;

  @ApiProperty({ required: false, example: '2025-03-31' })
  @IsOptional()
  @IsString()
  end_date?: string;

  @ApiProperty({ required: false, example: '36000 SAR' })
  @IsOptional()
  @IsString()
  total_rent?: string;

  @ApiProperty({ required: false, example: '12000 SAR' })
  @IsOptional()
  @IsString()
  monthly_rent?: string;

  @ApiProperty({ required: false, example: 'Active' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ required: false, type: [MonthlyPaymentUpdateDto] })
  @IsOptional()
  monthly_payment_status?: MonthlyPaymentUpdateDto[];
}