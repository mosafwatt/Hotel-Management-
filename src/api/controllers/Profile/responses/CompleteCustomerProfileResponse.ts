import { ApiProperty } from '@nestjs/swagger';

export class PersonalDetailsDto {
  @ApiProperty({ example: '76031847' })
  guest_id: string;

  @ApiProperty({ example: 'Mohamed Ali' })
  full_name: string;

  @ApiProperty({ example: 'male' })
  gender: string;

  @ApiProperty({ example: '1994-12-31' })
  date_of_birth: string;

  @ApiProperty({ example: 'Egyptian' })
  nationality: string;

  @ApiProperty({ example: '4356786' })
  passport_number: string;

  @ApiProperty({ example: '+20123435465' })
  contact_number: string;

  @ApiProperty({ example: 'Ahmedhamdy@gmail.com' })
  email_address: string;

  @ApiProperty({ example: 'https://cdn.example.com/u1.png' })
  profile_image: string;
}

export class SystemMetadataDto {
  @ApiProperty({ example: '2024-02-04' })
  created_at: string;

  @ApiProperty({ example: '2024-02-04' })
  updated_at: string;

  @ApiProperty({ example: 'active' })
  profile_status: string;
}

export class NumberOfGuestsDto {
  @ApiProperty({ example: 2 })
  adults: number;

  @ApiProperty({ example: 0 })
  children: number;
}

export class StayInformationDto {
  @ApiProperty({ example: '2024-04-12' })
  check_in_date: string;

  @ApiProperty({ example: '2024-04-16' })
  check_out_date: string;

  @ApiProperty({ example: 3 })
  number_of_nights: number;

  @ApiProperty({ type: NumberOfGuestsDto })
  number_of_guests: NumberOfGuestsDto;
}

export class AdditionalNotesDto {
  @ApiProperty({ example: 'Late Checkout' })
  special_requests: string;

  @ApiProperty({ example: '' })
  vip_status: string;

  @ApiProperty({ example: '54367' })
  loyalty_program_id: string;
}

export class PaymentInformationDto {
  @ApiProperty({ example: 'CreditCard' })
  payment_method: string;

  @ApiProperty({ example: '56743' })
  billing_address: string;

  @ApiProperty({ example: 'Mohamed Ali' })
  card_holder_name: string;

  @ApiProperty({ example: '4321' })
  card_last_4_digits: string;

  @ApiProperty({ example: false })
  deposit_required: boolean;
}

export class StaySummaryDto {
  @ApiProperty({ example: '3 Months' })
  stay_plan: string;

  @ApiProperty({ example: '2025-01-01' })
  start_date: string;

  @ApiProperty({ example: '2025-03-31' })
  end_date: string;

  @ApiProperty({ example: '36000 SAR' })
  total_rent: string;

  @ApiProperty({ example: '12000 SAR' })
  monthly_rent: string;

  @ApiProperty({ example: 'Active' })
  status: string;
}

export class MonthlyPaymentStatusDto {
  @ApiProperty({ example: 'January' })
  month: string;

  @ApiProperty({ example: '12000 SAR' })
  rent_amount: string;

  @ApiProperty({ example: '1 Jan' })
  date: string;

  @ApiProperty({ example: '2025-01-05' })
  payment_date: string;

  @ApiProperty({ example: 'Paid' })
  status: string;
}

export class ServicesUsedDto {
  @ApiProperty({ example: 'Room Cleaning' })
  service: string;

  @ApiProperty({ example: '12000 SAR' })
  rent_amount: string;

  @ApiProperty({ example: '2025-08-15' })
  date: string;

  @ApiProperty({ example: '2025-08-15' })
  payment_date: string;

  @ApiProperty({ example: 'Paid' })
  status: string;
}

export class PaymentHistoryDto {
  @ApiProperty({ type: StaySummaryDto })
  stay_summary: StaySummaryDto;

  @ApiProperty({ type: [MonthlyPaymentStatusDto] })
  monthly_payment_status: MonthlyPaymentStatusDto[];

  @ApiProperty({ type: [ServicesUsedDto] })
  services_used: ServicesUsedDto[];
}

export class ReservationPreferencesDto {
  @ApiProperty({ example: 'Double' })
  room_type_preference: string;

  @ApiProperty({ example: 'Twin' })
  bed_type_preference: string;

  @ApiProperty({ example: 4 })
  preferred_floor_level: number;

  @ApiProperty({ example: '' })
  accessibility_needs: string;

  @ApiProperty({ example: false })
  smoking: boolean;
}

export class CompleteCustomerProfileResponse {
  @ApiProperty({ type: PersonalDetailsDto })
  personal_details: PersonalDetailsDto;

  @ApiProperty({ type: SystemMetadataDto })
  system_metadata: SystemMetadataDto;

  @ApiProperty({ type: ReservationPreferencesDto })
  reservation_preferences: ReservationPreferencesDto;

  @ApiProperty({ type: StayInformationDto })
  stay_information: StayInformationDto;

  @ApiProperty({ type: AdditionalNotesDto })
  additional_notes: AdditionalNotesDto;

  @ApiProperty({ type: PaymentInformationDto })
  payment_information: PaymentInformationDto;

  @ApiProperty({ type: PaymentHistoryDto })
  payment_history: PaymentHistoryDto;
}