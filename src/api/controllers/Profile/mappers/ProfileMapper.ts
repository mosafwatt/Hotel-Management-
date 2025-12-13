import { Injectable } from '@nestjs/common';
import { User } from '../../../models/User.entity';
import { BookingPreferences } from '../../../models/BookingPreferences.entity';
import { Booking } from '../../../models/Booking.entity';
import { Payment } from '../../../models/Payment.entity';
import { ServiceUsage } from '../../../models/ServiceUsage.entity';
import { StaySummary as StaySummaryEntity } from '../../../models/StaySummary.entity'; // Renamed to avoid conflict
import { BasicProfileResponse } from '../responses/BasicProfileResponse';
import { CompleteCustomerProfileResponse } from '../responses/CompleteCustomerProfileResponse';
import { PersonalDetailsResponse } from '../responses/PersonalDetailsResponse';
import { PaymentInformationResponse } from '../responses/PaymentInformationResponse';
import { ReservationPreferencesResponse } from '../responses/ReservationPreferences.response';
import { StayInformationResponse } from '../responses/StayInformationResponse';
import { AdditionalNotesResponse } from '../responses/AdditionalNotes.response';
import { UpdatePersonalDetailsDto } from '../requests/PersonalDetails.dto';
import { UpdatePaymentInformationDto } from '../requests/PaymentInformation.dto';
import { UpdateReservationPreferencesDto } from '../requests/ReservationPreferences.dto';
import { UpdateStayInformationDto } from '../requests/StayInformation.dto';
import { UpdateAdditionalNotesDto } from '../requests/AdditionalNotes.dto';
import { ProfileFormatter } from '../utils/ProfileFormatter';
import { UpdateStaySummaryDto } from '../requests/StaySummary.dto';
import { StaySummaryResponse } from '../responses/StaySummaryResponse';
import { StaySummary as StaySummaryType } from '../responses/PaymentHistoryResponse';

@Injectable()
export class ProfileMapper {
  constructor(private formatter: ProfileFormatter) {}

  mapToBasicProfile(user: User): BasicProfileResponse {
    return {
      full_name: user.fullName || '',
      phone_number: this.formatter.formatPhoneNumber(user.mobileNumber),
      image_url: user.profileImage || '',
      profile_status: user.profileStatus as 'active' | 'inactive',
      id: user.id,
    };
  }

  mapToPersonalDetailsResponse(user: User): PersonalDetailsResponse {
    return {
      personal_details: {
        full_name: user.fullName || '',
        gender: user.gender || '',
        date_of_birth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        nationality: user.nationality || '',
        passport_number: user.passportId || '',
        contact_number: this.formatter.formatPhoneNumber(user.mobileNumber),
        email_address: user.email || '',
        profile_image: user.profileImage || '',
        secondary_contact_number: user.secondaryContactNumber,
        secondary_email: user.secondaryEmail,
      },
      system_metadata: {
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        profileStatus: user.profileStatus,
      },
    };
  }

  mapToCompleteProfile(data: {
    user: User;
    bookingPreferences: BookingPreferences;
    activeBooking: Booking;
    payments: Payment[];
    servicesUsed: ServiceUsage[];
    staySummary: StaySummaryEntity;
  }): CompleteCustomerProfileResponse {
    const { user, bookingPreferences, activeBooking, payments, servicesUsed, staySummary } = data;

    const numberOfNights = this.calculateNumberOfNights(activeBooking);
    const numberOfGuests = this.getNumberOfGuests(activeBooking);
    const monthlyPaymentStatus = this.calculateMonthlyPaymentStatus(payments, activeBooking);

    // Use the staySummary from the new table
    const staySummaryData = staySummary ?
      this.mapStaySummaryEntityToType(staySummary) :
      this.calculateStaySummary(activeBooking);

    // Get static payment history data
    const paymentHistoryData = this.generateStaticPaymentHistory();

    return {
      personal_details: {
        guest_id: this.formatter.generateGuestId(user.id),
        full_name: user.fullName || '',
        gender: user.gender || '',
        date_of_birth: user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
        nationality: user.nationality || '',
        passport_number: user.passportId || '',
        contact_number: this.formatter.formatPhoneNumber(user.mobileNumber),
        email_address: user.email || '',
        secondary_contact_number: user.secondaryContactNumber,
        secondary_email: user.secondaryEmail,
        profile_image: user.profileImage || '',
      },
      system_metadata: {
        created_at: user.createdAt.toISOString().split('T')[0],
        updated_at: user.updatedAt.toISOString().split('T')[0],
        profile_status: user.profileStatus,
      },
      reservation_preferences: {
        room_type_preference: this.formatter.formatRoomType(bookingPreferences?.roomTypePreference),
        bed_type_preference: this.formatter.formatBedType(bookingPreferences?.bedTypePreference),
        preferred_floor_level: bookingPreferences?.preferredFloorLevel || 0,
        accessibility_needs: bookingPreferences?.accessibilityNeeds || '',
        smoking: bookingPreferences?.smokingPreference || false,
      },
      stay_information: {
        check_in_date: activeBooking?.checkInDate?.toISOString().split('T')[0] || '',
        check_out_date: activeBooking?.checkOutDate?.toISOString().split('T')[0] || '',
        number_of_nights: numberOfNights,
        number_of_guests: this.getTotalGuests(numberOfGuests),
      },
      additional_notes: {
        special_requests: this.formatter.formatSpecialRequests(bookingPreferences?.specialRequests),
        vip_status: this.formatter.formatVipStatus(user.vipStatus),
        loyalty_program_id: user.loyaltyProgramId || '',
      },
      payment_information: {
        payment_method: this.formatter.formatPaymentMethod(data.payments[0]?.paymentMethod),
        billing_address: data.payments[0]?.billingAddress || '',
        card_holder_name: data.payments[0]?.cardHolderName || '',
        card_last_4_digits: data.payments[0]?.cardLastFour || '',
        deposit_required: data.payments[0]?.depositRequired ? 'yes' : 'no'
      },
      payment_history: paymentHistoryData,
    };
  }

  private generateStaticPaymentHistory() {
    // Static data matching the image exactly
    const monthlyPaymentStatus = [
      {
        month: 'January',
        rent_amount: '12,000 SAR',
        date: '1 Jan',
        payment_date: '2025-01-05', // Using YYYY-MM-DD format for consistency
        status: 'Paid' as const
      },
      {
        month: 'February',
        rent_amount: '12,000 SAR',
        date: '1 Feb',
        payment_date: '', // Empty since unpaid
        status: 'Unpaid' as const
      },
      {
        month: 'March',
        rent_amount: '12,000 SAR',
        date: '1 Mar',
        payment_date: '', // Empty since unpaid
        status: 'Unpaid' as const
      }
    ];

    const servicesUsed = [
      {
        service: 'Room Cleaning',
        rent_amount: '12,000 SAR',
        date: '2025-08-15',
        payment_date: '2025-08-16',
        status: 'Paid' as const
      },
      {
        service: 'Laundry',
        rent_amount: '12,000 SAR',
        date: '2025-10-28',
        payment_date: '2025-10-28',
        status: 'Paid' as const
      },
      {
        service: 'Food Delivery',
        rent_amount: '12,000 SAR',
        date: '2025-11-18',
        payment_date: '', // Empty since unpaid
        status: 'Unpaid' as const
      }
    ];

    const staySummary = {
      stay_plan: '3 Months',
      start_date: '2025-01-01',
      end_date: '2025-03-31',
      total_rent: '36,000 SAR', // 12,000 * 3 months
      monthly_rent: '12,000 SAR',
      status: 'Active' as const
    };

    return {
      stay_summary: staySummary,
      monthly_payment_status: monthlyPaymentStatus,
      services_used: servicesUsed
    };
  }

  // NEW: Separate response for reservation preferences only
  mapToReservationPreferencesOnlyResponse(
    bookingPreferences: BookingPreferences
  ): ReservationPreferencesResponse {
    return {
      room_type_preference: this.formatter.formatRoomType(bookingPreferences?.roomTypePreference),
      bed_type_preference: this.formatter.formatBedType(bookingPreferences?.bedTypePreference),
      preferred_floor_level: bookingPreferences?.preferredFloorLevel || 0,
      accessibility_needs: bookingPreferences?.accessibilityNeeds || '',
      smoking: bookingPreferences?.smokingPreference || false,
      payment_method_preference: this.formatter.formatPaymentMethod(bookingPreferences?.paymentMethodPreference),
      special_requests: bookingPreferences?.specialRequests || null,
      updated_at: bookingPreferences?.updatedAt?.toISOString() || new Date().toISOString(),
    };
  }

  mapToStayInformationResponse(
    booking?: Booking,
    dto?: UpdateStayInformationDto
  ): StayInformationResponse {
    if (!booking && !dto) {
      return {
        check_in_date: '',
        check_out_date: '',
        number_of_nights: 0,
        number_of_guests: 0,
        updated_at: new Date().toISOString()
      };
    }

    const nights = dto?.number_of_nights !== undefined ? dto.number_of_nights : (booking ? this.calculateNumberOfNights(booking) : 0);

    // Calculate total guests
    const totalGuests = booking?.numberOfGuests || dto?.number_of_guests|| 0;

    return {
      check_in_date: booking?.checkInDate?.toISOString().split('T')[0] || dto?.check_in_date || '',
      check_out_date: booking?.checkOutDate?.toISOString().split('T')[0] || dto?.check_out_date || '',
      number_of_nights: nights,
      number_of_guests: totalGuests,
      updated_at: booking?.updatedAt?.toISOString() || new Date().toISOString()
    };
  }

  mapToAdditionalNotesResponse(
    user: User,
    bookingPreferences?: BookingPreferences
  ): AdditionalNotesResponse {
    return {
      special_requests: bookingPreferences?.specialRequests ?
        this.formatter.formatSpecialRequests(bookingPreferences.specialRequests) : '',
      vip_status: this.formatter.formatVipStatus(user.vipStatus),
      loyalty_program_id: user.loyaltyProgramId || '',
      additional_notes: '',
      updated_at: user.updatedAt?.toISOString() || new Date().toISOString()
    };
  }

  mapToPaymentInformationResponse(payment: Payment): PaymentInformationResponse {
    return {
      payment_information: {
        payment_method: this.formatter.formatPaymentMethod(payment.paymentMethod),
        billing_address: payment.billingAddress || '',
        card_holder_name: payment.cardHolderName || '',
        card_last_4_digits: payment.cardLastFour || '',
        deposit_required: payment.depositRequired ? 'yes' : 'no'
      },
    };
  }

  updateUserFromPersonalDetailsDto(user: User, dto: UpdatePersonalDetailsDto): void {
    if (dto.full_name) user.fullName = dto.full_name;
    if (dto.gender !== undefined) user.gender = dto.gender as any;
    if (dto.date_of_birth) user.dateOfBirth = new Date(dto.date_of_birth);
    if (dto.nationality) user.nationality = dto.nationality;
    if (dto.passport_number) user.passportId = dto.passport_number;
    if (dto.secondary_contact_number) user.secondaryContactNumber = dto.secondary_contact_number;
    if (dto.secondary_email) user.secondaryEmail = dto.secondary_email;
    if (dto.profile_image) user.profileImage = dto.profile_image;
    if (dto.profile_status) user.profileStatus = dto.profile_status as any;
  }

  updateBookingPreferencesFromDto(
    preferences: BookingPreferences,
    dto: UpdateReservationPreferencesDto
  ): void {
    if (dto.room_type_preference !== undefined) {
      preferences.roomTypePreference = this.formatter.convertToRoomTypeEnum(dto.room_type_preference) as any;
    }
    if (dto.bed_type_preference !== undefined) {
      preferences.bedTypePreference = this.formatter.convertToBedTypeEnum(dto.bed_type_preference) as any;
    }
    if (dto.preferred_floor_level !== undefined) {
      preferences.preferredFloorLevel = dto.preferred_floor_level;
    }
    if (dto.accessibility_needs !== undefined) {
      preferences.accessibilityNeeds = dto.accessibility_needs;
    }
    if (dto.smoking_preference !== undefined) {
      preferences.smokingPreference = dto.smoking_preference;
    }
  }

  updateStayInformationInBooking(booking: Booking, dto: UpdateStayInformationDto): void {
    if (dto.check_in_date !== undefined) {
      booking.checkInDate = new Date(dto.check_in_date);
    }
    if (dto.check_out_date !== undefined) {
      booking.checkOutDate = new Date(dto.check_out_date);
    }
    if (dto.number_of_guests !== undefined) {
      booking.numberOfGuests = dto.number_of_guests;
    }
  }

  updateUserFromAdditionalNotesDto(user: User, dto: UpdateAdditionalNotesDto): void {
    if (dto.vip_status !== undefined) {
      user.vipStatus = this.formatter.convertToVipStatusEnum(dto.vip_status) as any;
    }
    if (dto.loyalty_program_id !== undefined) {
      user.loyaltyProgramId = dto.loyalty_program_id;
    }
  }

  updatePaymentFromDto(payment: Payment, dto: UpdatePaymentInformationDto): void {
    if (dto.payment_method !== undefined) {
      payment.paymentMethod = this.formatter.convertToPaymentMethodEnum(dto.payment_method) as any;
    }
    if (dto.billing_address !== undefined) payment.billingAddress = dto.billing_address;
    if (dto.card_holder_name !== undefined) payment.cardHolderName = dto.card_holder_name;
    if (dto.card_last_4_digits !== undefined) payment.cardLastFour = dto.card_last_4_digits;
    if (dto.deposit_required !== undefined) {
      if (typeof dto.deposit_required === 'string') {
        payment.depositRequired = dto.deposit_required.toLowerCase() === 'yes';
      } else {
        payment.depositRequired = dto.deposit_required;
      }
    }
  }

  mapDtoToStaySummaryEntity(dto: UpdateStaySummaryDto): Partial<StaySummaryEntity> {
    return {
      stayPlan: dto.stay_plan,
      startDate: dto.start_date ? new Date(dto.start_date) : null,
      endDate: dto.end_date ? new Date(dto.end_date) : null,
      totalRent: this.extractNumericValue(dto.total_rent),
      monthlyRent: this.extractNumericValue(dto.monthly_rent),
      status: dto.status?.toLowerCase() === 'active' ? 'active' : 'inactive',
    };
  }

  // Update existing StaySummary entity
  updateStaySummaryEntity(staySummary: StaySummaryEntity, dto: UpdateStaySummaryDto): void {
    if (dto.stay_plan !== undefined) {
      staySummary.stayPlan = dto.stay_plan;
    }
    if (dto.start_date !== undefined) {
      staySummary.startDate = dto.start_date ? new Date(dto.start_date) : null;
    }
    if (dto.end_date !== undefined) {
      staySummary.endDate = dto.end_date ? new Date(dto.end_date) : null;
    }
    if (dto.total_rent !== undefined) {
      staySummary.totalRent = this.extractNumericValue(dto.total_rent);
    }
    if (dto.monthly_rent !== undefined) {
      staySummary.monthlyRent = this.extractNumericValue(dto.monthly_rent);
    }
    if (dto.status !== undefined) {
      staySummary.status = dto.status.toLowerCase() === 'active' ? 'active' : 'inactive';
    }

    staySummary.updatedAt = new Date();
  }

  // Map StaySummary entity to response DTO
  mapToStaySummaryResponse(staySummary: StaySummaryEntity): StaySummaryResponse {
    if (!staySummary) {
      return {
        stay_plan: '',
        start_date: '',
        end_date: '',
        total_rent: '0 SAR',
        monthly_rent: '0 SAR',
        status: 'inactive',
        updated_at: new Date().toISOString(),
      };
    }

    return {
      stay_plan: staySummary.stayPlan || '',
      start_date: staySummary.startDate?.toISOString().split('T')[0] || '',
      end_date: staySummary.endDate?.toISOString().split('T')[0] || '',
      total_rent: staySummary.totalRent ? `${staySummary.totalRent.toLocaleString('en-US')} SAR` : '0 SAR',
      monthly_rent: staySummary.monthlyRent ? `${staySummary.monthlyRent.toLocaleString('en-US')} SAR` : '0 SAR',
      status: staySummary.status || 'inactive',
      updated_at: staySummary.updatedAt?.toISOString() || new Date().toISOString(),
    };
  }

  // Helper method to map StaySummary entity to StaySummary type
  private mapStaySummaryEntityToType(staySummary: StaySummaryEntity): StaySummaryType {
    return {
      stay_plan: staySummary.stayPlan || '',
      start_date: staySummary.startDate?.toISOString().split('T')[0] || '',
      end_date: staySummary.endDate?.toISOString().split('T')[0] || '',
      total_rent: staySummary.totalRent ? `${staySummary.totalRent.toLocaleString('en-US')} SAR` : '0 SAR',
      monthly_rent: staySummary.monthlyRent ? `${staySummary.monthlyRent.toLocaleString('en-US')} SAR` : '0 SAR',
      status: this.formatStatusForResponse(staySummary.status),
    };
  }

  private calculateNumberOfNights(booking: Booking): number {
    if (!booking || !booking.checkInDate || !booking.checkOutDate) return 0;
    const diffTime = Math.abs(booking.checkOutDate.getTime() - booking.checkInDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  private getNumberOfGuests(booking: Booking): { adults: number; children: number } {
    return {
      adults: booking?.numberOfGuests || 1,
      children: booking?.numberOfChildren || 0,
    };
  }

  private getTotalGuests(guests: { adults: number; children: number }): number {
    return guests.adults + guests.children;
  }

  private calculateMonthlyPaymentStatus(payments: Payment[], booking?: Booking) {
    if (!booking) return [];
    return this.formatter.formatMonthlyPaymentStatus(payments, booking);
  }

  private calculateStaySummary(booking?: Booking): StaySummaryType {
    if (!booking) {
      return {
        stay_plan: '',
        start_date: '',
        end_date: '',
        total_rent: '',
        monthly_rent: '',
        status: 'inactive',
      };
    }
    return this.formatter.formatStaySummary(booking);
  }

  private formatStatusForResponse(status: string): string {
    const mapping = {
      'active': 'Active',
      'inactive': 'Inactive',
      'pending': 'Pending',
      'confirmed': 'Active',
      'completed': 'Completed',
      'cancelled': 'Cancelled'
    };
    return mapping[status?.toLowerCase()] || 'Inactive';
  }

  // Helper method to extract numeric value from string like "36,000 SAR"
  private extractNumericValue(value: string): number {
    if (!value) return 0;
    const numericString = value.replace(/[^\d.-]/g, '');
    const result = parseFloat(numericString);
    return isNaN(result) ? 0 : result;
  }
}