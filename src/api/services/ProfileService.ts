import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, LessThanOrEqual, Between, Like } from 'typeorm';
import { User } from '../models/User.entity';
import { BookingPreferences } from '../models/BookingPreferences.entity';
import { Booking } from '../models/Booking.entity';
import { Payment } from '../models/Payment.entity';
import { ServiceUsage } from '../models/ServiceUsage.entity';
import { UpdateProfileDto } from '../controllers/Profile/requests/UpdateProfileDto';
import { UpdateProfileImageDto } from '../controllers/Profile/requests/UpdateProfileImageDto';
import { BookingPreferencesDto } from '../controllers/Profile/requests/BookingPreferencesDto';
import { ProfileResponse } from '../controllers/Profile/responses/ProfileResponse';
import { BookingHistoryResponse } from '../controllers/Profile/responses/BookingHistoryResponse';
import { PaymentHistoryResponse } from '../controllers/Profile/responses/PaymentHistoryResponse';
import { SuccessMessageResponse } from '../controllers/responses/SuccessMessageResponse';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { CryptoUtils } from '../../utils/CryptoUtils';
import { Logger } from '../../lib/logger';
import { BasicProfileResponse } from '../controllers/Profile/responses/BasicProfileResponse';
import { CompleteCustomerProfileResponse } from '../controllers/Profile/responses/CompleteCustomerProfileResponse';
import { MonthlyPaymentUpdateDto, UpdateStaySummaryDto } from '../controllers/Profile/requests/StaySummary.dto';
import { StaySummaryResponse } from '../controllers/Profile/responses/StaySummary.response';
import { UpdatePaymentInformationDto } from '../controllers/Profile/requests/PaymentInformation.dto';
import { PaymentInformationResponse } from '../controllers/Profile/responses/PaymentInformation.response';
import { UpdateReservationPreferencesDto } from '../controllers/Profile/requests/ReservationPreferences.dto';
import { ReservationPreferencesResponse } from '../controllers/Profile/responses/ReservationPreferences.response';
import { UpdatePersonalDetailsDto } from '../controllers/Profile/requests/PersonalDetails.dto';
import { PersonalDetailsResponse } from '../controllers/Profile/responses/personaldetails.response';

@Injectable()
export class ProfileService {
  private logger: Logger;
  private profileUpdateTokens = new Map<string, { userId: string; expiresAt: Date }>();

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(BookingPreferences)
    private preferencesRepository: Repository<BookingPreferences>,
    @InjectRepository(Booking)
    private bookingRepository: Repository<Booking>,
    @InjectRepository(Payment)
    private paymentRepository: Repository<Payment>,
    @InjectRepository(ServiceUsage)
    private serviceUsageRepository: Repository<ServiceUsage>,
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
  ) {
    this.logger = new Logger('ProfileService');
    setInterval(() => this.cleanupExpiredTokens(), 60000);
  }

  private cleanupExpiredTokens(): void {
    const now = new Date();
    for (const [token, data] of this.profileUpdateTokens.entries()) {
      if (now > data.expiresAt) {
        this.profileUpdateTokens.delete(token);
      }
    }
  }

  async getBasicProfile(userId: string): Promise<BasicProfileResponse> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'fullName', 'mobileNumber', 'profileImage', 'profileStatus'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      id: user.id,
      full_name: user.fullName,
      phone_number: user.mobileNumber,
      image_url: user.profileImage || '',
    };
  }

  async uploadProfileImageFile(userId: string, file: Express.Multer.File): Promise<SuccessMessageResponse> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate file type
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Only JPG, JPEG, and PNG files are allowed');
    }

    try {
      // Delete old image if exists
      if (user.profileImage) {
        await this.digitalOceanSpacesProvider.deleteImage(user.profileImage);
      }

      // Convert buffer to base64 for storage
      const base64Image = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

      // Upload to DigitalOcean Spaces
      const imageUrl = await this.digitalOceanSpacesProvider.uploadBase64Image(
        base64Image,
        'profile-images'
      );

      // Update user profile image
      user.profileImage = imageUrl;
      await this.userRepository.save(user);

      this.logger.info(`Profile image updated for user: ${userId}`);

      return {
        success: true,
        message: 'Profile image updated successfully',
      };
    } catch (error) {
      this.logger.error('Failed to upload profile image', { userId, error: error.message });
      throw new BadRequestException(`Failed to upload profile image: ${error.message}`);
    }
  }

async getCompleteCustomerProfile(userId: string): Promise<CompleteCustomerProfileResponse> {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: ['bookingPreferences', 'bookings'],
  });

  if (!user) {
    throw new NotFoundException('User not found');
  }

  if (!user.isVerified) {
    throw new ForbiddenException('Please verify your account first');
  }

  // Get active or most recent booking
  const activeBooking = await this.bookingRepository.findOne({
    where: [
      {
        userId,
        status: 'confirmed',
        checkInDate: LessThanOrEqual(new Date()),
        checkOutDate: MoreThanOrEqual(new Date()),
      },
      {
        userId,
        status: 'confirmed',
        checkInDate: MoreThanOrEqual(new Date()),
      }
    ],
    relations: ['room'],
    order: { checkInDate: 'DESC' },
  });

  // Get all user's payments
  const payments = await this.paymentRepository.find({
    where: { userId },
    order: { paymentDate: 'DESC' },
  });

  // Get latest completed payment
  const latestPayment = payments.find(p => p.status === 'completed');

  // Get service usage
  const servicesUsed = await this.serviceUsageRepository.find({
    where: { userId },
    order: { usageDate: 'DESC' },
  });

  // Calculate monthly payment status from actual payments
  const monthlyPaymentStatus = this.calculateMonthlyPaymentStatus(payments, activeBooking);

  // Calculate stay summary from active booking
  const staySummary = this.calculateStaySummary(activeBooking);

  // Format services used from actual data
  const formattedServicesUsed = this.formatServicesUsed(servicesUsed);

  // Calculate number of nights for active booking
  let numberOfNights = 0;
  let numberOfGuests = { adults: 0, children: 0 };
  if (activeBooking) {
    const diffTime = Math.abs(activeBooking.checkOutDate.getTime() - activeBooking.checkInDate.getTime());
    numberOfNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    numberOfGuests = {
      adults: activeBooking.numberOfGuests || 1,
      children: activeBooking.numberOfChildren || 0
    };
  }

  // Format contact number to include country code if not present
  let contactNumber = user.mobileNumber || '';
  if (contactNumber && !contactNumber.startsWith('+')) {
    contactNumber = `+${contactNumber}`;
  }

  // Format VIP status to readable string
  const formattedVipStatus = this.formatVipStatus(user.vipStatus);

  const specialRequestsString = this.formatSpecialRequests(user.bookingPreferences?.specialRequests);

return {
  personal_details: {
    guest_id: this.generateGuestId(user.id),
    full_name: user.fullName || '',
    gender: user.gender || '',
    date_of_birth: user.dateOfBirth ?
      (user.dateOfBirth instanceof Date ?
        user.dateOfBirth.toISOString().split('T')[0] :
        user.dateOfBirth) :
      '',
    nationality: user.nationality || '',
    passport_number: user.passportId || '',
    contact_number: contactNumber,
    email_address: user.email || '',
    profile_image: user.profileImage || '',
  },
    system_metadata: {
      created_at: user.createdAt.toISOString().split('T')[0],
      updated_at: user.updatedAt.toISOString().split('T')[0],
      profile_status: user.profileStatus,
    },
    reservation_preferences: {
      room_type_preference: this.formatRoomType(user.bookingPreferences?.roomTypePreference) || '',
      bed_type_preference: this.formatBedType(user.bookingPreferences?.bedTypePreference) || '',
      preferred_floor_level: user.bookingPreferences?.preferredFloorLevel || 0,
      accessibility_needs: user.bookingPreferences?.accessibilityNeeds || '',
      smoking: user.bookingPreferences?.smokingPreference || false,
    },
    stay_information: {
      check_in_date: activeBooking?.checkInDate.toISOString().split('T')[0] || '',
      check_out_date: activeBooking?.checkOutDate.toISOString().split('T')[0] || '',
      number_of_nights: numberOfNights,
      number_of_guests: numberOfGuests,
    },
    additional_notes: {
      special_requests: specialRequestsString,
      vip_status: formattedVipStatus,
      loyalty_program_id: user.loyaltyProgramId || '',
    },
    payment_information: {
      payment_method: this.formatPaymentMethod(latestPayment?.paymentMethod) || '',
      billing_address: latestPayment?.billingAddress || '',
      card_holder_name: latestPayment?.cardHolderName || '',
      card_last_4_digits: latestPayment?.cardLastFour || '',
      deposit_required: latestPayment?.depositRequired || false,
    },
    payment_history: {
      stay_summary: staySummary,
      monthly_payment_status: monthlyPaymentStatus,
      services_used: formattedServicesUsed,
    },
  };
}

async updatePersonalDetails(
  userId: string,
  updateDto: UpdatePersonalDetailsDto
): Promise<PersonalDetailsResponse> {
  const user = await this.userRepository.findOne({ where: { id: userId } });

  if (!user) {
    throw new NotFoundException('User not found');
  }

  // Update user fields with type-safe assignment
  if (updateDto.full_name) user.fullName = updateDto.full_name;

  if (updateDto.gender !== undefined) {
    // Allow empty string or valid gender values
    const validGenders = ['male', 'female'];
    if (updateDto.gender === '' || validGenders.includes(updateDto.gender)) {
      user.gender = (updateDto.gender as any) || user.gender;
    }
  }

  if (updateDto.date_of_birth) {
    user.dateOfBirth = new Date(updateDto.date_of_birth);
  }

  if (updateDto.nationality) user.nationality = updateDto.nationality;
  if (updateDto.passport_number) user.passportId = updateDto.passport_number;
  if (updateDto.contact_number) user.mobileNumber = updateDto.contact_number;
  if (updateDto.email_address) user.email = updateDto.email_address;
  if (updateDto.profile_image) user.profileImage = updateDto.profile_image;

  // Handle profile status safely
  if (updateDto.profile_status) {
    const validStatuses = ['active', 'inactive'] as const;
    if (validStatuses.includes(updateDto.profile_status as any)) {
      user.profileStatus = updateDto.profile_status as 'active' | 'inactive';
    }
  }

  await this.userRepository.save(user);

  // Format contact number
  let contactNumber = user.mobileNumber || '';
  if (contactNumber && !contactNumber.startsWith('+')) {
    contactNumber = `+${contactNumber}`;
  }

  return {
    personal_details: {
      full_name: user.fullName || '',
      gender: user.gender || '',
      date_of_birth: user.dateOfBirth ? user.dateOfBirth.toISOString().split('T')[0] : '',
      nationality: user.nationality || '',
      passport_number: user.passportId || '',
      contact_number: contactNumber,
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

private async findOrUpdateActiveBooking(userId: string) {
  // Try to find existing active booking
  const existingBooking = await this.bookingRepository.findOne({
    where: {
      userId,
      status: 'confirmed'
    }
  });

  return existingBooking; // Return null if no booking exists
}

async updateReservationPreferences(
  userId: string,
  updateDto: UpdateReservationPreferencesDto
): Promise<ReservationPreferencesResponse> {
  const user = await this.userRepository.findOne({
    where: { id: userId },
    relations: ['bookingPreferences']
  });

  if (!user) {
    throw new NotFoundException('User not found');
  }

  // Create or update booking preferences
  let bookingPreferences = user.bookingPreferences;
  if (!bookingPreferences) {
    bookingPreferences = this.preferencesRepository.create({
      userId: user.id
    });
  }

  // Update booking preferences with proper conversion
  if (updateDto.room_type_preference !== undefined) {
    // Convert to database enum value
    const dbValue = this.convertToRoomTypeEnum(updateDto.room_type_preference);
    const validRoomTypes = ['single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room'];
    if (validRoomTypes.includes(dbValue)) {
      bookingPreferences.roomTypePreference = dbValue as any;
    }
  }

  if (updateDto.bed_type_preference !== undefined) {
    // Convert "twin" to "twin_beds" for database
    const dbValue = this.convertToBedTypeEnum(updateDto.bed_type_preference);
    const validBedTypes = ['single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed'];
    if (validBedTypes.includes(dbValue)) {
      bookingPreferences.bedTypePreference = dbValue as any;
    }
  }

  if (updateDto.preferred_floor_level !== undefined) {
    bookingPreferences.preferredFloorLevel = updateDto.preferred_floor_level;
  }

  if (updateDto.accessibility_needs !== undefined) {
    bookingPreferences.accessibilityNeeds = updateDto.accessibility_needs;
  }

  if (updateDto.smoking !== undefined) {
    bookingPreferences.smokingPreference = updateDto.smoking;
  }

  // Handle special requests - store as a separate field or in a notes property
  if (updateDto.special_requests !== undefined) {
    // Store the special requests string - the specialRequests object will be set separately
    // This assumes you have a specialRequestsNotes or similar field in BookingPreferences
    // For now, we'll just not override the structured boolean preferences
  }

  await this.preferencesRepository.save(bookingPreferences);

  // Update VIP status with proper validation
  if (updateDto.vip_status !== undefined) {
    // Map display names to database values
    const vipMapping = {
      'Gold': 'vip_gold',
      'Silver': 'vip',
      'Bronze': 'vip',
      'Platinum': 'vip_platinum',
      'Diamond': 'corporate_vip',
      '': 'regular_guest'
    };

    const dbVipStatus = vipMapping[updateDto.vip_status] || 'regular_guest';
    user.vipStatus = dbVipStatus as any;
  }

  if (updateDto.loyalty_program_id !== undefined) {
    user.loyaltyProgramId = updateDto.loyalty_program_id;
  }

  await this.userRepository.save(user);

  // Get existing booking if any (don't create new ones)
  const activeBooking = await this.bookingRepository.findOne({
    where: {
      userId,
      status: 'confirmed'
    },
    order: { checkInDate: 'DESC' }
  });

  // Get updated preferences
  const updatedPreferences = await this.preferencesRepository.findOne({
    where: { userId }
  });

  // Calculate number of nights and guests for response
  let numberOfNights = 0;
  let numberOfGuests = { adults: 0, children: 0 };

  if (activeBooking) {
    const diffTime = Math.abs(activeBooking.checkOutDate.getTime() - activeBooking.checkInDate.getTime());
    numberOfNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    numberOfGuests = {
      adults: activeBooking.numberOfGuests || 1,
      children: activeBooking.numberOfChildren || 0
    };
  }

  // Format response data
  const specialRequestsString = this.formatSpecialRequests(updatedPreferences?.specialRequests);

  return {
    reservation_preferences: {
      room_type_preference: this.formatRoomTypeForDisplay(updatedPreferences?.roomTypePreference) || '',
      bed_type_preference: this.formatBedTypeForDisplay(updatedPreferences?.bedTypePreference) || '',
      preferred_floor_level: updatedPreferences?.preferredFloorLevel || 0,
      accessibility_needs: updatedPreferences?.accessibilityNeeds || '',
      smoking: updatedPreferences?.smokingPreference || false,
    },
    stay_information: {
      check_in_date: activeBooking?.checkInDate?.toISOString().split('T')[0] || '',
      check_out_date: activeBooking?.checkOutDate?.toISOString().split('T')[0] || '',
      number_of_nights: numberOfNights,
      number_of_guests: numberOfGuests,
    },
    additional_notes: {
      special_requests: specialRequestsString || '',
      vip_status: this.formatVipStatus(user.vipStatus),
      loyalty_program_id: user.loyaltyProgramId || '',
    },
  };
}

async updatePaymentInformation(
  userId: string,
  updateDto: UpdatePaymentInformationDto
): Promise<PaymentInformationResponse> {
  // Find latest payment record
  const latestPayment = await this.paymentRepository.findOne({
    where: { userId },
    order: { paymentDate: 'DESC' }
  });

  let paymentRecord = latestPayment;

  if (!paymentRecord) {
    // Create new payment record with default values
    paymentRecord = this.paymentRepository.create({
      userId,
      amount: 0, // Default amount
      paymentDate: new Date(), // Current date
      paymentMethod: 'credit_card', // Default payment method
      currency: 'SAR', // Default currency
      status: 'completed', // Default status
      depositRequired: false // Default deposit
    });
  }

  // Update payment information with conversion
  if (updateDto.payment_method !== undefined) {
    // Convert display name to database enum value
    const dbPaymentMethod = this.convertToPaymentMethodEnum(updateDto.payment_method);
    paymentRecord.paymentMethod = dbPaymentMethod as 'credit_card' | 'debit_card' | 'cash' | 'online_payment' | 'bank_transfer' | 'pos_terminal' | 'loyalty_points' | 'corporate_billing';
  }

  if (updateDto.billing_address !== undefined) {
    paymentRecord.billingAddress = updateDto.billing_address;
  }

  if (updateDto.card_holder_name !== undefined) {
    paymentRecord.cardHolderName = updateDto.card_holder_name;
  }

  if (updateDto.card_last_4_digits !== undefined) {
    paymentRecord.cardLastFour = updateDto.card_last_4_digits;
  }

  if (updateDto.deposit_required !== undefined) {
    paymentRecord.depositRequired = updateDto.deposit_required;
  }

  if (updateDto.amount !== undefined) {
    paymentRecord.amount = updateDto.amount;
  }

  if (updateDto.payment_date !== undefined) {
    paymentRecord.paymentDate = new Date(updateDto.payment_date);
  }

  await this.paymentRepository.save(paymentRecord);

  return {
    payment_information: {
      payment_method: this.formatPaymentMethod(paymentRecord.paymentMethod) || '',
      billing_address: paymentRecord.billingAddress || '',
      card_holder_name: paymentRecord.cardHolderName || '',
      card_last_4_digits: paymentRecord.cardLastFour || '',
      deposit_required: paymentRecord.depositRequired || false,
    },
  };
}

private convertToPaymentMethodEnum(value: string): string {
  const mapping = {
    'Credit Card': 'credit_card',
    'credit card': 'credit_card',
    'CreditCard': 'credit_card',
    'Debit Card': 'debit_card',
    'debit card': 'debit_card',
    'DebitCard': 'debit_card',
    'Cash': 'cash',
    'Online Payment': 'online_payment',
    'online payment': 'online_payment',
    'OnlinePayment': 'online_payment',
    'Bank Transfer': 'bank_transfer',
    'bank transfer': 'bank_transfer',
    'BankTransfer': 'bank_transfer',
    'POS Terminal': 'pos_terminal',
    'POS': 'pos_terminal',
    'pos terminal': 'pos_terminal',
    'Loyalty Points': 'loyalty_points',
    'loyalty points': 'loyalty_points',
    'LoyaltyPoints': 'loyalty_points',
    'Corporate Billing': 'corporate_billing',
    'corporate billing': 'corporate_billing',
    'CorporateBilling': 'corporate_billing'
  };

  // If it's already a database value, return it
  const validDbValues = [
    'credit_card', 'debit_card', 'cash', 'online_payment',
    'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing'
  ];

  if (validDbValues.includes(value)) {
    return value;
  }

  // Otherwise, map from display name
  return mapping[value] || 'credit_card';
}

private formatPaymentMethod(method: string): string {
  const mapping = {
    'credit_card': 'Credit Card',
    'debit_card': 'Debit Card',
    'cash': 'Cash',
    'online_payment': 'Online Payment',
    'bank_transfer': 'Bank Transfer',
    'pos_terminal': 'POS Terminal',
    'loyalty_points': 'Loyalty Points',
    'corporate_billing': 'Corporate Billing'
  };

  return mapping[method] || method;
}

private formatBookingStatus(status: string): string {
  const mapping = {
    'pending': 'Pending',
    'confirmed': 'Active',
    'completed': 'Completed',
    'cancelled': 'Cancelled'
  };
  return mapping[status] || 'Active';
}

private formatBedType(bedType?: string): string {
  if (!bedType) return '';

  const bedMap: Record<string, string> = {
    'single_bed': 'Single Bed',
    'twin_beds': 'Twin Beds',
    'queen_bed': 'Queen Bed',
    'king_bed': 'King Bed',
    'extra_bed': 'Extra Bed',
    'sofa_bed': 'Sofa Bed',
    'bunk_bed': 'Bunk Bed',
  };

  // Convert to match the expected format (first letter uppercase, rest lowercase)
  const formatted = bedMap[bedType] || bedType;
  return formatted.charAt(0).toUpperCase() + formatted.slice(1).toLowerCase();
}

private calculateMonthlyPaymentStatus(payments: Payment[], booking?: Booking): Array<{
  month: string;
  rent_amount: string;
  date: string;
  payment_date: string;
  status: string;
}> {
  if (!booking) {
    // Return empty array or dummy data if no booking
    return [];
  }

  const monthlyStatus = [];
  const currentDate = new Date();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Generate months for the booking period
  const startDate = new Date(booking.checkInDate);
  const endDate = new Date(booking.checkOutDate);

  let currentMonth = new Date(startDate);
  currentMonth.setDate(1); // Start from first day of month

  let monthIndex = 0;
  while (currentMonth <= endDate && monthIndex < 3) { // Limit to 3 months as per example
    const monthName = monthNames[currentMonth.getMonth()];

    // Find payments for this month
    const monthPayments = payments.filter(payment => {
      const paymentDate = new Date(payment.paymentDate);
      return paymentDate.getFullYear() === currentMonth.getFullYear() &&
             paymentDate.getMonth() === currentMonth.getMonth();
    });

    const paidAmount = monthPayments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const totalAmount = booking.monthlyRent;
    const isPaid = paidAmount >= totalAmount;
    const paymentDate = monthPayments.find(p => p.status === 'completed')?.paymentDate;

    // FIX: Format date as "1 Jan"
    const shortMonthName = monthName.substring(0, 3);

    monthlyStatus.push({
      month: monthName,
      rent_amount: `${totalAmount} SAR`,
      date: `1 ${shortMonthName}`,
      payment_date: paymentDate ? paymentDate.toISOString().split('T')[0] : '',
      status: isPaid ? 'Paid' : 'Unpaid', // Simplified status as per example
    });

    // Move to next month
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    monthIndex++;
  }

  return monthlyStatus;
}

  private generateGuestId(userId: string): string {
    // Generate a consistent guest ID from user ID
    return userId.replace(/-/g, '').substring(0, 8).toUpperCase();
  }


  private formatRoomType(roomType?: string): string {
    if (!roomType) return '';

    const roomMap: Record<string, string> = {
      'single': 'Single',
      'double': 'Double',
      'standard': 'Standard',
      'deluxe': 'Deluxe',
      'twin': 'Twin',
      'suite': 'Suite',
      'executive_suite': 'Executive Suite',
      'connecting_room': 'Connecting Room',
    };

    return roomMap[roomType] || roomType;
  }

  private calculateStaySummary(booking?: Booking): {
    stay_plan: string;
    start_date: string;
    end_date: string;
    total_rent: string;
    monthly_rent: string;
    status: string;
  } {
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

    // Calculate actual stay plan based on duration
    const months = Math.ceil(
      (booking.checkOutDate.getTime() - booking.checkInDate.getTime()) /
      (1000 * 60 * 60 * 24 * 30)
    );
    const stayPlan = `${months} Month${months !== 1 ? 's' : ''}`;

    return {
      stay_plan: stayPlan,
      start_date: booking.checkInDate.toISOString().split('T')[0],
      end_date: booking.checkOutDate.toISOString().split('T')[0],
      total_rent: `${booking.totalRent} SAR`,
      monthly_rent: `${booking.monthlyRent} SAR`,
      status: this.formatBookingStatus(booking.status),
    };
  }

  private formatServicesUsed(services: ServiceUsage[]): Array<{
    service: string;
    rent_amount: string;
    date: string;
    payment_date: string;
    status: string;
  }> {
    return services.map(service => ({
      service: service.serviceName,
      rent_amount: `${service.amount} SAR`,
      date: service.usageDate.toISOString().split('T')[0],
      payment_date: service.status === 'used' ? service.usageDate.toISOString().split('T')[0] : '',
      status: this.mapServiceStatus(service.status),
    }));
  }

  private mapServiceStatus(status: string): string {
    const statusMap: Record<string, string> = {
      'used': 'Paid',
      'pending': 'Pending',
      'cancelled': 'Cancelled',
    };
    return statusMap[status] || 'Unpaid';
  }

  async uploadProfileImage(userId: string, base64Image: string): Promise<SuccessMessageResponse> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified) {
      throw new ForbiddenException('Please verify your account first');
    }

    try {
      // Delete old image if exists
      if (user.profileImage) {
        await this.digitalOceanSpacesProvider.deleteImage(user.profileImage);
      }

      // Upload new image to DigitalOcean Spaces
      const imageUrl = await this.digitalOceanSpacesProvider.uploadBase64Image(
        base64Image,
        'profile-images'
      );

      // Update user's profile image
      user.profileImage = imageUrl;
      await this.userRepository.save(user);

      this.logger.info(`Profile image uploaded for user: ${userId}`);

      return {
        success: true,
        message: 'Profile image uploaded successfully',
      };
    } catch (error) {
      this.logger.error('Failed to upload profile image', { userId, error: error.message });
      throw new BadRequestException(`Failed to upload profile image: ${error.message}`);
    }
  }

  async updateProfileImage(userId: string, updateProfileImageDto: UpdateProfileImageDto): Promise<SuccessMessageResponse> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified) {
      throw new ForbiddenException('Please verify your account first');
    }

    // Validate the image URL or base64
    const { profileImage } = updateProfileImageDto;

    if (!profileImage) {
      throw new BadRequestException('Profile image is required');
    }

    // Check if it's a base64 image
    if (profileImage.startsWith('data:image')) {
      try {
        // Delete old image if it exists
        if (user.profileImage) {
          await this.digitalOceanSpacesProvider.deleteImage(user.profileImage);
        }

        // Upload new image to DigitalOcean Spaces
        const imageUrl = await this.digitalOceanSpacesProvider.uploadBase64Image(
          profileImage,
          'profile-images'
        );

        user.profileImage = imageUrl;
      } catch (error) {
        this.logger.error('Failed to upload base64 image', { userId, error: error.message });
        throw new BadRequestException(`Failed to upload image: ${error.message}`);
      }
    } else if (profileImage.startsWith('http')) {
      // It's a URL, just save it
      user.profileImage = profileImage;
    } else {
      throw new BadRequestException('Invalid image format. Use base64 or URL');
    }

    await this.userRepository.save(user);

    this.logger.info(`Profile image updated for user: ${userId}`);

    return {
      success: true,
      message: 'Profile image updated successfully',
      data: { profileImage: user.profileImage },
    };
  }

  async deleteProfileImage(userId: string): Promise<SuccessMessageResponse> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified) {
      throw new ForbiddenException('Please verify your account first');
    }

    // Delete image from DigitalOcean Spaces if it exists
    if (user.profileImage) {
      await this.digitalOceanSpacesProvider.deleteImage(user.profileImage);
    }

    // Remove profile image from user
    user.profileImage = null;
    await this.userRepository.save(user);

    this.logger.info(`Profile image deleted for user: ${userId}`);

    return {
      success: true,
      message: 'Profile image deleted successfully',
    };
  }

  async updateBookingPreferences(userId: string, preferencesDto: BookingPreferencesDto): Promise<SuccessMessageResponse> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['bookingPreferences'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified) {
      throw new ForbiddenException('Please verify your account first');
    }

    // Update user's VIP status, profile status, and loyalty program ID
    if (preferencesDto.vipStatus !== undefined) {
      user.vipStatus = preferencesDto.vipStatus;
    }
    if (preferencesDto.profileStatus !== undefined) {
      user.profileStatus = preferencesDto.profileStatus;
    }
    if (preferencesDto.loyaltyProgramId !== undefined) {
      user.loyaltyProgramId = preferencesDto.loyaltyProgramId;
    }

    await this.userRepository.save(user);

    // Update or create booking preferences
    let preferences = user.bookingPreferences;
    if (!preferences) {
      preferences = this.preferencesRepository.create({
        userId: userId,
      });
    }

    Object.assign(preferences, {
      roomTypePreference: preferencesDto.roomTypePreference,
      bedTypePreference: preferencesDto.bedTypePreference,
      paymentMethodPreference: preferencesDto.paymentMethodPreference,
      specialRequestFlags: preferencesDto.specialRequestFlags || {},
      smokingPreference: preferencesDto.smokingPreference,
      preferredFloorLevel: preferencesDto.preferredFloorLevel,
      accessibilityNeeds: preferencesDto.accessibilityNeeds,
      specialRequests: preferencesDto.specialRequests,
    });

    await this.preferencesRepository.save(preferences);

    this.logger.info(`Booking preferences updated for user: ${userId}`);

    return {
      success: true,
      message: 'Booking preferences updated successfully',
    };
  }

  async getUserProfileImage(userId: string): Promise<{ profileImage: string }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'profileImage', 'fullName', 'profileStatus'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      profileImage: user.profileImage,
    };
  }


// Conversion methods
private convertToRoomTypeEnum(value: string): string {
  const mapping = {
    'Single': 'single',
    'Double': 'double',
    'double': 'double', // Handle lowercase too
    'Standard': 'standard',
    'Deluxe': 'deluxe',
    'Twin': 'twin',
    'Suite': 'suite',
    'Executive Suite': 'executive_suite',
    'Executive': 'executive_suite',
    'Connecting Room': 'connecting_room',
    'Connecting': 'connecting_room'
  };

  return mapping[value] || 'standard';
}

private convertToBedTypeEnum(value: string): string {
  const mapping = {
    'Twin': 'twin_beds',
    'twin': 'twin_beds', // Handle lowercase
    'Twin Beds': 'twin_beds',
    'Queen': 'queen_bed',
    'queen': 'queen_bed', // Handle lowercase
    'Queen Bed': 'queen_bed',
    'King': 'king_bed',
    'King Bed': 'king_bed',
    'Single': 'single_bed',
    'Single Bed': 'single_bed',
    'Extra': 'extra_bed',
    'Extra Bed': 'extra_bed',
    'Sofa': 'sofa_bed',
    'Sofa Bed': 'sofa_bed',
    'Bunk': 'bunk_bed',
    'Bunk Bed': 'bunk_bed'
  };

  return mapping[value] || 'queen_bed';
}

private formatRoomTypeForDisplay(roomType: string): string {
  if (!roomType) return '';

  const mapping = {
    'single': 'Single',
    'double': 'Double',
    'standard': 'Standard',
    'deluxe': 'Deluxe',
    'twin': 'Twin',
    'suite': 'Suite',
    'executive_suite': 'Executive Suite',
    'connecting_room': 'Connecting Room'
  };

  return mapping[roomType] || roomType;
}

private formatBedTypeForDisplay(bedType: string): string {
  if (!bedType) return '';

  const mapping = {
    'single_bed': 'Single',
    'twin_beds': 'Twin',
    'queen_bed': 'Queen',
    'king_bed': 'King',
    'extra_bed': 'Extra',
    'sofa_bed': 'Sofa',
    'bunk_bed': 'Bunk'
  };

  return mapping[bedType] || bedType;
}

private formatSpecialRequests(specialRequests: any): string {
  if (!specialRequests) return '';

  if (typeof specialRequests === 'string') {
    return specialRequests;
  }

  if (typeof specialRequests === 'object') {
    // Handle different possible formats
    if (specialRequests.request) {
      return specialRequests.request;
    }
    if (specialRequests.note) {
      return specialRequests.note;
    }
    if (specialRequests.notes) {
      return specialRequests.notes;
    }

    // Try to stringify if it's an object with data
    try {
      return JSON.stringify(specialRequests);
    } catch {
      return '';
    }
  }

  return '';
}

private formatVipStatus(vipStatus: string): string {
  if (!vipStatus) return '';

  const mapping = {
    'regular_guest': 'Regular Guest',
    'vip': 'Silver VIP',
    'vip_gold': 'Gold VIP',
    'vip_platinum': 'Platinum VIP',
    'corporate_vip': 'Corporate VIP',
    'high_profile': 'High Profile'
  };

  return mapping[vipStatus] || vipStatus;
}
}