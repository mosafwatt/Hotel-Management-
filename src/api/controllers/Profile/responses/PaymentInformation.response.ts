import { ApiProperty } from '@nestjs/swagger';
import { UpdatePaymentInformationDto } from '../requests/PaymentInformation.dto';

class PaymentInformationResponse {
  @ApiProperty({ type: UpdatePaymentInformationDto })
  payment_information: UpdatePaymentInformationDto;
}

export { PaymentInformationResponse };