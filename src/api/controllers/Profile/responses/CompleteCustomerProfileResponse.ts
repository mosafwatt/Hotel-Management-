import { ApiProperty } from '@nestjs/swagger';

class PersonalDetails {
  @ApiProperty({ example: 'GST703197' })
  guest_id: string;

  @ApiProperty({ example: 'Mohamed Ali' })
  full_name: string;

  @ApiProperty({
    example: 'male',
    enum: ['male', 'female'],
    nullable: true
  })
  gender: string;

  @ApiProperty({
    example: '1994-03-12',
    nullable: true
  })
  date_of_birth: string;

  @ApiProperty({
    example: 'Egyptian',
    nullable: true
  })
  nationality: string;

  @ApiProperty({
    example: '4356786',
    nullable: true
  })
  passport_number: string;

   @ApiProperty({ example: '+201230455465' })
  contact_number: string;

  @ApiProperty({ example: 'ahmedhamdy@gmail.com' })
  email_address: string;

  @ApiProperty({
    example: 'https://cdn.example.com/u1.png',
    nullable: true
  })
  profile_image: string;

  @ApiProperty({
    example: '+201112223334',
    nullable: true
  })
  secondary_contact_number: string;

  @ApiProperty({
    example: 'secondary.email@gmail.com',
    nullable: true
  })
  secondary_email: string;
}

class SystemMetadata {
  @ApiProperty({ example: '2024-04-02' })
  created_at: string;

  @ApiProperty({ example: '2024-04-02' })
  updated_at: string;

  @ApiProperty({
    example: 'active',
    enum: ['active', 'inactive']
  })
  profile_status: string;
}

class ReservationPreferences {
  @ApiProperty({
    example: 'Double',
    nullable: true
  })
  room_type_preference: string;

  @ApiProperty({
    example: 'Twin',
    nullable: true
  })
  bed_type_preference: string;

  @ApiProperty({
    example: 4,
    nullable: true
  })
  preferred_floor_level: number;

  @ApiProperty({
    example: '0 ground',
    nullable: true
  })
  accessibility_needs: string;

  @ApiProperty({
    example: false
  })
  smoking: boolean;
}

class StayInformation {
  @ApiProperty({
    example: '2024-04-12'
  })
  check_in_date: string;

  @ApiProperty({
    example: '2024-04-16'
  })
  check_out_date: string;

  @ApiProperty({
    example: 3
  })
  number_of_nights: number;

  @ApiProperty({
    example: 3,
    description: 'Total number of guests (adults + children)'
  })
  number_of_guests: number;
}

class AdditionalNotes {
  @ApiProperty({
    example: 'Late Checkout',
    nullable: true
  })
  special_requests: string;

  @ApiProperty({
    example: 'Gold VIP',
    nullable: true
  })
  vip_status: string;

  @ApiProperty({
    example: '54367',
    nullable: true
  })
  loyalty_program_id: string;
}

class PaymentInformation {
  @ApiProperty({
    example: 'Credit Card'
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

class StaySummary {
  @ApiProperty({ example: '3 Months' })
  stay_plan: string;

  @ApiProperty({ example: '2025-01-01' })
  start_date: string;

  @ApiProperty({ example: '2025-03-31' })
  end_date: string;

  @ApiProperty({ example: '16,000 SAR' })
  total_rent: string;

  @ApiProperty({ example: '12,000 SAR' })
  monthly_rent: string;

  @ApiProperty({
    example: 'Active',
    enum: ['Active', 'Inactive']
  })
  status: string;
}

class MonthlyPaymentStatusItem {
  @ApiProperty({ example: 'January' })
  month: string;

  @ApiProperty({ example: '12,000 SAR' })
  rent_amount: string;

  @ApiProperty({ example: '1 Jan' })
  date: string;

  @ApiProperty({ example: '2025-01-01' })
  payment_date: string;

  @ApiProperty({
    example: 'Paid',
    enum: ['Paid', 'Unpaid']
  })
  status: string;
}

class ServiceUsed {
  @ApiProperty({ example: 'Room Cleaning' })
  service: string;

  @ApiProperty({ example: '12,000 SAR' })
  rent_amount: string;

  @ApiProperty({ example: '2025-01-15' })
  date: string;

  @ApiProperty({ example: '2025-01-15' })
  payment_date: string;

  @ApiProperty({
    example: 'Paid',
    enum: ['Paid', 'Unpaid']
  })
  status: string;
}

class PaymentHistory {
  @ApiProperty()
  stay_summary: StaySummary;

  @ApiProperty({ type: [MonthlyPaymentStatusItem] })
  monthly_payment_status: MonthlyPaymentStatusItem[];

  @ApiProperty({ type: [ServiceUsed] })
  services_used: ServiceUsed[];
}

export class CompleteCustomerProfileResponse {
  @ApiProperty()
  personal_details: PersonalDetails;

  @ApiProperty()
  system_metadata: SystemMetadata;

  @ApiProperty()
  reservation_preferences: ReservationPreferences;

  @ApiProperty()
  stay_information: StayInformation;

  @ApiProperty()
  additional_notes: AdditionalNotes;

  @ApiProperty()
  payment_information: PaymentInformation;

  @ApiProperty()
  payment_history: PaymentHistory;
}