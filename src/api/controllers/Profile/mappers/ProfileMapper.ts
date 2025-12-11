import { Injectable } from '@nestjs/common';
import { User } from '../../../models/User.entity';
import { BookingPreferences } from '../../../models/BookingPreferences.entity';
import { Booking } from '../../../models/Booking.entity';
import { Payment } from '../../../models/Payment.entity';
import { ServiceUsage } from '../../../models/ServiceUsage.entity';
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
  }): CompleteCustomerProfileResponse {
    const { user, bookingPreferences, activeBooking, payments, servicesUsed } = data;

    const numberOfNights = this.calculateNumberOfNights(activeBooking);
    const numberOfGuests = this.getNumberOfGuests(activeBooking);
    const monthlyPaymentStatus = this.calculateMonthlyPaymentStatus(payments, activeBooking);
    const staySummary = this.calculateStaySummary(activeBooking);
    const formattedServicesUsed = this.formatServicesUsed(servicesUsed);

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
        number_of_guests: numberOfGuests,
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
        deposit_required: data.payments[0]?.depositRequired || false,
      },
      payment_history: {
        stay_summary: staySummary,
        monthly_payment_status: [],
        services_used: []
      },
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

  // NEW: Separate response for stay information only
  mapToStayInformationResponse(
    booking?: Booking,
    dto?: UpdateStayInformationDto
  ): StayInformationResponse {
    if (!booking && !dto) {
      return {
        check_in_date: '',
        check_out_date: '',
        number_of_nights: 0,
        number_of_guests: { adults: 0, children: 0 },
        updated_at: new Date().toISOString()
      };
    }

    const nights = booking ? this.calculateNumberOfNights(booking) : 0;

    return {
      check_in_date: booking?.checkInDate?.toISOString().split('T')[0] || dto?.check_in_date || '',
      check_out_date: booking?.checkOutDate?.toISOString().split('T')[0] || dto?.check_out_date || '',
      number_of_nights: nights,
      number_of_guests: {
        adults: booking?.numberOfGuests || dto?.number_of_adults || 0,
        children: booking?.numberOfChildren || dto?.number_of_children || 0
      },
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
        deposit_required: payment.depositRequired || false,
      },
    };
  }

  updateUserFromPersonalDetailsDto(user: User, dto: UpdatePersonalDetailsDto): void {
    if (dto.full_name) user.fullName = dto.full_name;
    if (dto.gender !== undefined) user.gender = dto.gender as any;
    if (dto.date_of_birth) user.dateOfBirth = new Date(dto.date_of_birth);
    if (dto.nationality) user.nationality = dto.nationality;
    if (dto.passport_number) user.passportId = dto.passport_number;
    if (dto.contact_number) user.mobileNumber = dto.contact_number;
    if (dto.email_address) user.email = dto.email_address;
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
    if (dto.payment_method_preference !== undefined) {
      preferences.paymentMethodPreference = dto.payment_method_preference as any;
    }
    if (dto.special_requests !== undefined) {
      preferences.specialRequests = dto.special_requests;
    }
  }

  updateStayInformationInBooking(booking: Booking, dto: UpdateStayInformationDto): void {
    if (dto.check_in_date !== undefined) {
      booking.checkInDate = new Date(dto.check_in_date);
    }
    if (dto.check_out_date !== undefined) {
      booking.checkOutDate = new Date(dto.check_out_date);
    }
    if (dto.number_of_adults !== undefined) {
      booking.numberOfGuests = dto.number_of_adults;
    }
    if (dto.number_of_children !== undefined) {
      booking.numberOfChildren = dto.number_of_children;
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
    if (dto.deposit_required !== undefined) payment.depositRequired = dto.deposit_required;
    if (dto.amount !== undefined) payment.amount = dto.amount;
    if (dto.payment_date !== undefined) payment.paymentDate = new Date(dto.payment_date);
  }

  private calculateNumberOfNights(booking: Booking): number {
    if (!booking) return 0;
    const diffTime = Math.abs(booking.checkOutDate.getTime() - booking.checkInDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  private getNumberOfGuests(booking: Booking): { adults: number; children: number } {
    return {
      adults: booking?.numberOfGuests || 1,
      children: booking?.numberOfChildren || 0,
    };
  }

  private calculateMonthlyPaymentStatus(payments: Payment[], booking?: Booking) {
    if (!booking) return [];
    return this.formatter.formatMonthlyPaymentStatus(payments, booking);
  }

  private calculateStaySummary(booking?: Booking) {
    if (!booking) {
      return {
        stay_plan: '',
        start_date: '',
        end_date: '',
        total_rent: '',
        monthly_rent: '',
        status: 'No Active Stay',
      };
    }
    return this.formatter.formatStaySummary(booking);
  }

  private formatServicesUsed(services: ServiceUsage[]) {
    return this.formatter.formatServicesUsed(services);
  }
}