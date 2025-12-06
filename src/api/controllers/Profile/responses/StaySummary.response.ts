import { ApiProperty } from '@nestjs/swagger';
import { StaySummaryDto } from '../responses/CompleteCustomerProfileResponse';
import { MonthlyPaymentStatusDto } from '../responses/CompleteCustomerProfileResponse';

class StaySummaryResponse {
  @ApiProperty({ type: StaySummaryDto })
  stay_summary: StaySummaryDto;

  @ApiProperty({ type: [MonthlyPaymentStatusDto] })
  monthly_payment_status: MonthlyPaymentStatusDto[];
}

export { StaySummaryResponse };