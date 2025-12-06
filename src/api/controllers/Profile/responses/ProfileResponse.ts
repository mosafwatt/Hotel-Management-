import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfileResponse {
  personalDetails: PersonalDetailsDto;
  systemMetadata: SystemMetadataDto;
  bookingPreferences: BookingPreferencesResponse | null;
}

export class PersonalDetailsDto {
  @ApiProperty({ description: 'User ID' })
  guestId: string;

  @ApiProperty({ description: 'Full name' })
  fullName: string;

  @ApiProperty({ description: 'Gender', enum: ['male', 'female'], required: false })
  gender: string;

  @ApiProperty({ description: 'Date of birth', required: false })
  dateOfBirth: string | null;

  @ApiProperty({ description: 'Nationality', required: false })
  nationality: string;

  @ApiProperty({ description: 'Passport or ID number', required: false })
  passportId: string;

  @ApiProperty({ description: 'Mobile number' })
  mobileNumber: string;

  @ApiProperty({ description: 'Email address' })
  email: string;

  @ApiProperty({ description: 'Profile image URL', required: false })
  profileImage: string;

  @ApiProperty({ description: 'Verification status' })
  isVerified: boolean;
}

export class SystemMetadataDto {
  @ApiProperty({ description: 'Creation date' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt: Date;

  @ApiProperty({
    description: 'Profile status',
    enum: ['active', 'inactive'],
    default: 'active'
  })
  profileStatus: string;
}

export class BookingPreferencesResponse {
  @ApiProperty({ description: 'Preferences ID' })
  id: string;

  @ApiProperty({
    description: 'Preferred room type',
    enum: ['single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room'],
    required: false
  })
  roomTypePreference: string;

  @ApiProperty({
    description: 'Preferred bed type',
    enum: ['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed'],
    required: false
  })
  bedTypePreference: string;

  @ApiProperty({
    description: 'Preferred payment method',
    enum: ['credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'],
    required: false
  })
  paymentMethodPreference: string;

  @ApiProperty({ description: 'Smoking preference', default: false })
  smokingPreference: boolean;

  @ApiProperty({ description: 'Preferred floor level', required: false })
  preferredFloorLevel: number;

  @ApiProperty({ description: 'Accessibility needs', required: false })
  accessibilityNeeds: string;

  @ApiProperty({ description: 'Special requests', required: false })
  specialRequests: string;

  @ApiProperty({
    description: 'Special request flags',
    type: 'object',
    required: false,
    example: {
      early_check_in: false,
      late_check_out: false,
      baby_crib: false,
      extra_bed: false,
      connecting_rooms: false,
      high_floor: false,
      low_floor: false,
      extra_pillows: false
    }
  })
  specialRequestFlags: {
    early_check_in: boolean;
    late_check_out: boolean;
    baby_crib: boolean;
    extra_bed: boolean;
    connecting_rooms: boolean;
    high_floor: boolean;
    low_floor: boolean;
    extra_pillows: boolean;
  };

  @ApiProperty({ description: 'Loyalty program ID', required: false })
  loyaltyProgramId: string;

  @ApiProperty({
    description: 'VIP status',
    enum: ['regular_guest', 'vip', 'vip_gold', 'vip_platinum', 'corporate_vip', 'high_profile'],
    required: false
  })
  vipStatus: string;
}