import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../models/User.entity';
import { BookingPreferences } from '../models/BookingPreferences.entity';
import { Booking } from '../models/Booking.entity';
import { Payment } from '../models/Payment.entity';
import { ServiceUsage } from '../models/ServiceUsage.entity';
import { StaySummary } from '../models/StaySummary.entity'; // Add this import
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';
import { BasicProfileResponse } from '../controllers/Profile/responses/BasicProfileResponse';
import { CompleteCustomerProfileResponse } from '../controllers/Profile/responses/CompleteCustomerProfileResponse';
import { PaymentInformationResponse } from '../controllers/Profile/responses/PaymentInformationResponse';
import { ReservationPreferencesResponse } from '../controllers/Profile/responses/ReservationPreferences.response';
import { PersonalDetailsResponse } from '../controllers/Profile/responses/PersonalDetailsResponse';
import { SuccessMessageResponse } from '../controllers/responses/SuccessMessageResponse';
import { PaymentHistoryResponse, StaySummary as StaySummaryType } from '../controllers/Profile/responses/PaymentHistoryResponse';
import { UpdatePersonalDetailsDto } from '../controllers/Profile/requests/PersonalDetails.dto';
import { UpdatePaymentInformationDto } from '../controllers/Profile/requests/PaymentInformation.dto';
import { UpdateReservationPreferencesDto } from '../controllers/Profile/requests/ReservationPreferences.dto';
import { ProfileMapper } from '../controllers/Profile/mappers/ProfileMapper';
import { ProfileDataProvider } from '../controllers/Profile/providers/ProfileDataProvider';
import { ProfileValidationService } from '../controllers/Profile/validators/ProfileValidationService';
import { UpdateAdditionalNotesDto } from '../controllers/Profile/requests/AdditionalNotes.dto';
import { AdditionalNotesResponse } from '../controllers/Profile/responses/AdditionalNotes.response';
import { UpdateStayInformationDto } from '../controllers/Profile/requests/StayInformation.dto';
import { StayInformationResponse } from '../controllers/Profile/responses/StayInformationResponse';
import { UpdateStaySummaryDto } from '../controllers/Profile/requests/StaySummary.dto';
import { StaySummaryResponse } from '../controllers/Profile/responses/StaySummaryResponse';

@Injectable()
export class ProfileService {
  private logger: Logger;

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
    @InjectRepository(StaySummary)
    private staySummaryRepository: Repository<StaySummary>,
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
    private profileMapper: ProfileMapper,
    private profileDataProvider: ProfileDataProvider,
    private profileValidator: ProfileValidationService,
  ) {
    this.logger = new Logger('ProfileService');
  }

  async getBasicProfile(userId: string): Promise<BasicProfileResponse> {
    this.logger.debug(`Fetching basic profile for user: ${userId}`);

    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'fullName', 'mobileNumber', 'profileImage', 'profileStatus'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.profileMapper.mapToBasicProfile(user);
  }

  async uploadProfileImage(userId: string, file: Express.Multer.File): Promise<BasicProfileResponse> {
    this.logger.debug(`Uploading profile image for user: ${userId}`);

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.profileValidator.validateImageFile(file);

    try {
      if (user.profileImage) {
        await this.digitalOceanSpacesProvider.deleteImage(user.profileImage);
      }

      const base64Image = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const imageUrl = await this.digitalOceanSpacesProvider.uploadBase64Image(
        base64Image,
        'profile-images'
      );

      user.profileImage = imageUrl;
      await this.userRepository.save(user);

      this.logger.info(`Profile image updated for user: ${userId}`);
      return {
        id: user.id,
        full_name: user.fullName,
        phone_number: user.mobileNumber,
        image_url: user.profileImage,
        profile_status: user.profileStatus,
      };
    } catch (error) {
      this.logger.error('Failed to upload profile image', { userId, error: error.message });
      throw new BadRequestException(`Failed to upload profile image: ${error.message}`);
    }
  }

  async getCompleteCustomerProfile(userId: string): Promise<CompleteCustomerProfileResponse> {
    this.logger.debug(`Fetching complete profile for user: ${userId}`);

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['bookingPreferences', 'staySummaries'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.profileValidator.ensureUserIsVerified(user);

    const [activeBooking, payments, servicesUsed] = await Promise.all([
      this.profileDataProvider.getActiveBooking(userId),
      this.profileDataProvider.getUserPayments(userId),
      this.profileDataProvider.getUserServices(userId),
    ]);

    // Get the latest stay summary
    const latestStaySummary = user.staySummaries && user.staySummaries.length > 0
      ? user.staySummaries[user.staySummaries.length - 1] // Get the latest one
      : null;

    return this.profileMapper.mapToCompleteProfile({
      user,
      bookingPreferences: user.bookingPreferences,
      activeBooking,
      payments,
      servicesUsed,
      staySummary: latestStaySummary, 
    });
  }

  async updatePersonalDetails(
    userId: string,
    updateDto: UpdatePersonalDetailsDto
  ): Promise<PersonalDetailsResponse> {
    this.logger.debug(`Updating personal details for user: ${userId}`);

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.profileMapper.updateUserFromPersonalDetailsDto(user, updateDto);
    await this.userRepository.save(user);

    return this.profileMapper.mapToPersonalDetailsResponse(user);
  }

  async updateReservationPreferences(
    userId: string,
    updateDto: UpdateReservationPreferencesDto
  ): Promise<ReservationPreferencesResponse> {
    this.logger.debug(`Updating reservation preferences for user: ${userId}`);

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['bookingPreferences']
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    let bookingPreferences = user.bookingPreferences;
    if (!bookingPreferences) {
      bookingPreferences = this.preferencesRepository.create({ userId: user.id });
    }

    this.profileMapper.updateBookingPreferencesFromDto(bookingPreferences, updateDto);
    await this.preferencesRepository.save(bookingPreferences);

    this.logger.info(`Reservation preferences updated for user: ${userId}`);
    return this.profileMapper.mapToReservationPreferencesOnlyResponse(bookingPreferences);
  }

  async updateStayInformation(
    userId: string,
    updateDto: UpdateStayInformationDto
  ): Promise<StayInformationResponse> {
    this.logger.debug(`Updating stay information for user: ${userId}`);

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get active booking if exists
    const activeBooking = await this.profileDataProvider.getActiveBooking(userId);

    if (activeBooking) {
      this.profileMapper.updateStayInformationInBooking(activeBooking, updateDto);
      await this.bookingRepository.save(activeBooking);
      this.logger.info(`Stay information updated in active booking for user: ${userId}`);
    } else {
      this.logger.warn(`No active booking found for user: ${userId}. Stay information not persisted.`);
    }

    return this.profileMapper.mapToStayInformationResponse(activeBooking, updateDto);
  }

  async updateAdditionalNotes(
    userId: string,
    updateDto: UpdateAdditionalNotesDto
  ): Promise<AdditionalNotesResponse> {
    this.logger.debug(`Updating additional notes for user: ${userId}`);

    const user = await this.userRepository.findOne({
      where: { id: userId },
      relations: ['bookingPreferences']
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Update user VIP status and loyalty program
    this.profileMapper.updateUserFromAdditionalNotesDto(user, updateDto);
    await this.userRepository.save(user);

    // Update booking preferences special requests if provided
    let bookingPreferences = user.bookingPreferences;
    if (!bookingPreferences) {
      bookingPreferences = this.preferencesRepository.create({ userId: user.id });
    }

    if (updateDto.special_requests !== undefined) {
      bookingPreferences.specialRequests = updateDto.special_requests as any;
    }

    await this.preferencesRepository.save(bookingPreferences);

    this.logger.info(`Additional notes updated for user: ${userId}`);
    return this.profileMapper.mapToAdditionalNotesResponse(user, bookingPreferences);
  }

  async updatePaymentInformation(
    userId: string,
    updateDto: UpdatePaymentInformationDto
  ): Promise<PaymentInformationResponse> {
    this.logger.debug(`Updating payment information for user: ${userId}`);

    const paymentRecord = await this.profileDataProvider.getOrCreatePaymentRecord(userId);
    this.profileMapper.updatePaymentFromDto(paymentRecord, updateDto);

    await this.paymentRepository.save(paymentRecord);
    return this.profileMapper.mapToPaymentInformationResponse(paymentRecord);
  }

  async updateStaySummary(
    userId: string,
    updateDto: UpdateStaySummaryDto
  ): Promise<StaySummaryResponse> {
    this.logger.debug(`Updating stay summary for user: ${userId}`);

    const user = await this.userRepository.findOne({
      where: { id: userId }
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Find existing stay summary for user
    let staySummary = await this.staySummaryRepository.findOne({
      where: { userId },
      order: { updatedAt: 'DESC' }
    });

    if (staySummary) {
      // Update existing stay summary
      this.profileMapper.updateStaySummaryEntity(staySummary, updateDto);
    } else {
      // Create new stay summary
      const staySummaryData = this.profileMapper.mapDtoToStaySummaryEntity(updateDto);
      staySummary = this.staySummaryRepository.create({
        userId,
        ...staySummaryData
      });
    }

    await this.staySummaryRepository.save(staySummary);
    this.logger.info(`Stay summary updated for user: ${userId}`);

    return this.profileMapper.mapToStaySummaryResponse(staySummary);
  }

  async deleteProfileImage(userId: string): Promise<SuccessMessageResponse> {
    this.logger.debug(`Deleting profile image for user: ${userId}`);

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    this.profileValidator.ensureUserIsVerified(user);

    if (user.profileImage) {
      await this.digitalOceanSpacesProvider.deleteImage(user.profileImage);
    }

    user.profileImage = null;
    await this.userRepository.save(user);

    this.logger.info(`Profile image deleted for user: ${userId}`);
    return { success: true, message: 'Profile image deleted successfully' };
  }

  async getUserProfileImage(userId: string): Promise<{ profileImage: string }> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'profileImage'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return { profileImage: user.profileImage };
  }

  async getPaymentHistory(userId: string): Promise<PaymentHistoryResponse> {
    this.logger.debug(`Fetching payment history for user: ${userId}`);

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get active booking
    const activeBooking = await this.profileDataProvider.getActiveBooking(userId);

    // Get latest stay summary
    const staySummary = await this.staySummaryRepository.findOne({
      where: { userId },
      order: { updatedAt: 'DESC' }
    });

    // Return stay summary from the new table if available, otherwise from booking
    const staySummaryData = staySummary
      ? this.mapStaySummaryEntityToType(staySummary)
      : this.getStaySummary(activeBooking);

    return {
      stay_summary: staySummaryData,
      monthly_payment_status: [], // Empty array for now
      services_used: [] // Empty array for now
    };
  }

  private getStaySummary(booking?: Booking): StaySummaryType {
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

    // Simply return the values from the booking entity
    return {
      stay_plan: booking.stayPlan || '',
      start_date: booking.checkInDate?.toISOString().split('T')[0] || '',
      end_date: booking.checkOutDate?.toISOString().split('T')[0] || '',
      total_rent: `${booking.totalRent || 0} SAR`,
      monthly_rent: `${booking.monthlyRent || 0} SAR`,
      status: this.mapBookingStatus(booking.status),
    };
  }

  private mapStaySummaryEntityToType(staySummary: StaySummary): StaySummaryType {
    return {
      stay_plan: staySummary.stayPlan || '',
      start_date: staySummary.startDate?.toISOString().split('T')[0] || '',
      end_date: staySummary.endDate?.toISOString().split('T')[0] || '',
      total_rent: staySummary.totalRent ? `${staySummary.totalRent.toLocaleString('en-US')} SAR` : '0 SAR',
      monthly_rent: staySummary.monthlyRent ? `${staySummary.monthlyRent.toLocaleString('en-US')} SAR` : '0 SAR',
      status: this.formatStatusForResponse(staySummary.status),
    };
  }

  private mapBookingStatus(status: string): string {
    const mapping = {
      'pending': 'Pending',
      'confirmed': 'Active',
      'completed': 'Completed',
      'cancelled': 'Cancelled'
    };
    return mapping[status] || 'Inactive';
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
}