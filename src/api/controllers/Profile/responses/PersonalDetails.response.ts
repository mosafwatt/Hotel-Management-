import { ApiProperty } from '@nestjs/swagger';
import { UpdatePersonalDetailsDto } from '../requests/PersonalDetails.dto';
import { SystemMetadataDto } from './ProfileResponse';

class PersonalDetailsResponse {
  @ApiProperty({ type: UpdatePersonalDetailsDto })
  personal_details: UpdatePersonalDetailsDto;

  @ApiProperty({ type: SystemMetadataDto })
  system_metadata: SystemMetadataDto;
}

export { PersonalDetailsResponse };