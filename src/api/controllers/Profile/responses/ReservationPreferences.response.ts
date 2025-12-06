import { ApiProperty } from '@nestjs/swagger';
import { UpdateReservationPreferencesDto } from '../requests/ReservationPreferences.dto';
import { StayInformationDto } from '../responses/CompleteCustomerProfileResponse';
import { AdditionalNotesDto } from '../responses/CompleteCustomerProfileResponse';

class ReservationPreferencesResponse {
  @ApiProperty({ type: UpdateReservationPreferencesDto })
  reservation_preferences: UpdateReservationPreferencesDto;

  @ApiProperty({ type: StayInformationDto })
  stay_information: StayInformationDto;

  @ApiProperty({ type: AdditionalNotesDto })
  additional_notes: AdditionalNotesDto;
}

export { ReservationPreferencesResponse };