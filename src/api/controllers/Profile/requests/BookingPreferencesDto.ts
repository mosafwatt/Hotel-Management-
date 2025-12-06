import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsBoolean, IsNumber, IsObject } from 'class-validator';

export class BookingPreferencesDto {
    

    @ApiPropertyOptional({
    description: 'Room type preference',
    enum: ['single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room']
  })
  @IsOptional()
  @IsEnum(['single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room'])
  roomTypePreference?: 'single' | 'double' | 'standard' | 'deluxe' | 'twin' | 'suite' | 'executive_suite' | 'connecting_room';

  @ApiPropertyOptional({
    description: 'Bed type preference',
    enum: ['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed']
  })
  @IsOptional()
  @IsEnum(['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed'])
  bedTypePreference?: 'single_bed' | 'twin_beds' | 'queen_bed' | 'king_bed' | 'extra_bed' | 'sofa_bed' | 'bunk_bed';

  @ApiPropertyOptional({ description: 'Payment method preference' })
  @IsOptional()
  @IsEnum(['credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'])
  paymentMethodPreference?: 'credit_card' | 'debit_card' | 'cash' | 'online_payment' | 'bank_transfer' | 'pos_terminal' | 'loyalty_points' | 'corporate_billing';

  @ApiPropertyOptional({ description: 'Special request flags' })
  @IsOptional()
  @IsObject()
  specialRequestFlags?: {
    early_check_in?: boolean;
    late_check_out?: boolean;
    baby_crib?: boolean;
    extra_bed?: boolean;
    connecting_rooms?: boolean;
    high_floor?: boolean;
    low_floor?: boolean;
    extra_pillows?: boolean;
  };

  @ApiPropertyOptional({ description: 'VIP status' })
  @IsOptional()
  @IsEnum(['regular_guest', 'vip', 'vip_gold', 'vip_platinum', 'corporate_vip', 'high_profile'])
  vipStatus?: 'regular_guest' | 'vip' | 'vip_gold' | 'vip_platinum' | 'corporate_vip' | 'high_profile';

  @ApiPropertyOptional({ description: 'Profile status' })
  @IsOptional()
  @IsEnum(['active', 'inactive'])
  profileStatus?: 'active' | 'inactive';
  @ApiPropertyOptional({ description: 'Preferred room type' })
  @IsOptional()
  @IsString()
  preferredRoomType?: string;

  @ApiPropertyOptional({
    description: 'Preferred bed type',
    enum: ['single', 'double', 'queen', 'king', 'twin']
  })
  @IsOptional()
  @IsEnum(['single', 'double', 'queen', 'king', 'twin'])
  preferredBedType?: 'single' | 'double' | 'queen' | 'king' | 'twin';

  @ApiPropertyOptional({ description: 'Smoking preference' })
  @IsOptional()
  @IsBoolean()
  smokingPreference?: boolean;

  @ApiPropertyOptional({ description: 'Preferred floor level' })
  @IsOptional()
  @IsNumber()
  preferredFloorLevel?: number;

  @ApiPropertyOptional({ description: 'Accessibility needs' })
  @IsOptional()
  @IsString()
  accessibilityNeeds?: string;

  @ApiPropertyOptional({ description: 'Special requests' })
  @IsOptional()
  @IsString()
  specialRequests?: string;

  @ApiPropertyOptional({ description: 'Loyalty program ID' })
  @IsOptional()
  @IsString()
  loyaltyProgramId?: string;

}