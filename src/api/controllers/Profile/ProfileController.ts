import { Controller, Get, Put, Body, UseGuards, Request, Param, Post, Delete, UseInterceptors, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, HttpCode} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody, ApiResponse} from '@nestjs/swagger';
import { ProfileService } from '../../services/ProfileService';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';
import { UpdateProfileDto } from './requests/UpdateProfileDto';
import { UpdateProfileImageDto } from './requests/UpdateProfileImageDto';
import { UpdatePersonalDetailsDto } from './requests/PersonalDetails.dto';
import { PersonalDetailsResponse } from './responses/personaldetails.response';
import { UpdatePaymentInformationDto } from './requests/PaymentInformation.dto';
import { PaymentInformationResponse } from './responses/PaymentInformation.response';
import { UpdateStaySummaryDto } from './requests/StaySummary.dto';
import { StaySummaryResponse } from './responses/StaySummary.response';
import { ReservationPreferencesResponse } from './responses/ReservationPreferences.response';
import { UpdateReservationPreferencesDto } from './requests/ReservationPreferences.dto';
import { BookingPreferencesDto } from './requests/BookingPreferencesDto';
import { ProfileResponse } from './responses/ProfileResponse';
import { BookingHistoryResponse } from './responses/BookingHistoryResponse';
import { PaymentHistoryResponse } from './responses/PaymentHistoryResponse';
import { FileInterceptor } from '@nestjs/platform-express';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { CompleteCustomerProfileResponse } from './responses/CompleteCustomerProfileResponse';
import { BasicProfileResponse } from './responses/BasicProfileResponse';

@ApiTags('Profile')
@Controller('users/profile')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @ApiOperation({ summary: 'Get basic user profile information (name, phone, image)' })
  async getBasicProfile(@Request() req): Promise<BasicProfileResponse> {
    const userId = req.user.id;
    return this.profileService.getBasicProfile(userId);
  }

  @Put('image')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload or update profile image' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Profile image file (jpg, jpeg, png)',
        },
      },
    },
  })
  async updateProfileImage(
    @Request() req,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }), // 5MB
          new FileTypeValidator({ fileType: '.(jpg|jpeg|png)' }),
        ],
      }),
    )
    file: Express.Multer.File,
  ): Promise<SuccessMessageResponse> {
    const userId = req.user.id;
    return this.profileService.uploadProfileImageFile(userId, file);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get complete customer profile with all details' })
  async getCompleteCustomerProfile(@Request() req): Promise<CompleteCustomerProfileResponse> {
    const userId = req.user.id;
    return this.profileService.getCompleteCustomerProfile(userId);
  }

  @Put('personal-details')
  @ApiOperation({ summary: 'Update personal details and system metadata' })
  @ApiResponse({
    status: 200,
    description: 'Personal details updated successfully',
    type: PersonalDetailsResponse
  })
  async updatePersonalDetails(
    @Request() req,
    @Body() updateDto: UpdatePersonalDetailsDto
  ): Promise<PersonalDetailsResponse> {
    const userId = req.user.id;
    return this.profileService.updatePersonalDetails(userId, updateDto);
  }

  @Put('reservation-preferences')
  @ApiOperation({
    summary: 'Update reservation preferences, stay information, and additional notes'
  })
  @ApiResponse({
    status: 200,
    description: 'Reservation preferences updated successfully',
    type: ReservationPreferencesResponse
  })
  async updateReservationPreferences(
    @Request() req,
    @Body() updateDto: UpdateReservationPreferencesDto
  ): Promise<ReservationPreferencesResponse> {
    const userId = req.user.id;
    return this.profileService.updateReservationPreferences(userId, updateDto);
  }

  @Put('payment-information')
  @ApiOperation({ summary: 'Update payment information' })
  @ApiResponse({
    status: 200,
    description: 'Payment information updated successfully',
    type: PaymentInformationResponse
  })
  async updatePaymentInformation(
    @Request() req,
    @Body() updateDto: UpdatePaymentInformationDto
  ): Promise<PaymentInformationResponse> {
    const userId = req.user.id;
    return this.profileService.updatePaymentInformation(userId, updateDto);
  }

  // @Put('stay-summary')
  // @ApiOperation({ summary: 'Update stay summary' })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Stay summary updated successfully',
  //   type: StaySummaryResponse
  // })
  // async updateStaySummary(
  //   @Request() req,
  //   @Body() updateDto: UpdateStaySummaryDto
  // ): Promise<StaySummaryResponse> {
  //   const userId = req.user.id;
  //   return this.profileService.updateStaySummary(userId, updateDto);
  // }


  // @Get('me')
  // @ApiOperation({ summary: 'Get complete user profile information' })
  // async getProfile(@Request() req): Promise<ProfileResponse> {
  //   const userId = req.user.id;
  //   return this.profileService.getProfile(userId);
  // }

//   @Get('verification-status')
//   @ApiOperation({ summary: 'Check if user account is verified' })
//   async checkVerificationStatus(@Request() req): Promise<{ isVerified: boolean }> {
//     const userId = req.user.id;
//     return this.profileService.checkUserVerification(userId);
//   }

//   @Get('statistics')
//   @ApiOperation({ summary: 'Get user profile statistics' })
//   async getProfileStatistics(@Request() req): Promise<{
//     totalBookings: number;
//     totalSpent: number;
//     averageStayDuration: number;
//     favoriteRoomType: string;
//     upcomingBookings: number;
//   }> {
//     const userId = req.user.id;
//     return this.profileService.getProfileStatistics(userId);
//   }

//   @Post('update-token')
//   @ApiOperation({ summary: 'Generate token for profile update (for external updates)' })
//   async generateUpdateToken(@Request() req): Promise<{ token: string }> {
//     const userId = req.user.id;
//     return this.profileService.generateProfileUpdateToken(userId);
//   }

//   @Post('update-with-token')
//   @ApiOperation({ summary: 'Update profile using token (for external updates)' })
//   async updateProfileWithToken(
//     @Body() body: { token: string; updateData: UpdateProfileDto }
//   ): Promise<ProfileResponse> {
//     return this.profileService.updateProfileWithToken(body.token, body.updateData);
//   }

  // @Put('update')
  // @ApiOperation({ summary: 'Update profile information' })
  // async updateProfile(
  //   @Request() req,
  //   @Body() updateProfileDto: UpdateProfileDto
  // ): Promise<ProfileResponse> {
  //   const userId = req.user.id;
  //   return this.profileService.updateProfile(userId, updateProfileDto);
  // }

  @Delete('image')
  @ApiOperation({ summary: 'Delete profile image' })
  async deleteProfileImage(@Request() req): Promise<SuccessMessageResponse> {
    const userId = req.user.id;
    return this.profileService.deleteProfileImage(userId);
  }

  // @Put('preferences')
  // @ApiOperation({ summary: 'Update booking preferences' })
  // async updateBookingPreferences(
  //   @Request() req,
  //   @Body() preferencesDto: BookingPreferencesDto
  // ): Promise<SuccessMessageResponse> {
  //   const userId = req.user.id;
  //   return this.profileService.updateBookingPreferences(userId, preferencesDto);
  // }

  // @Get('bookings')
  // @ApiOperation({ summary: 'Get booking history' })
  // async getBookingHistory(@Request() req): Promise<BookingHistoryResponse> {
  //   const userId = req.user.id;
  //   return this.profileService.getBookingHistory(userId);
  // }

  // @Get('payments')
  // @ApiOperation({ summary: 'Get payment history' })
  // async getPaymentHistory(@Request() req): Promise<PaymentHistoryResponse> {
  //   const userId = req.user.id;
  //   return this.profileService.getPaymentHistory(userId);
  // }

  @Get('image/:userId')
  @ApiOperation({ summary: 'Get user profile image by user ID' })
  async getUserProfileImage(@Param('userId') userId: string): Promise<{ profileImage: string }> {
    return this.profileService.getUserProfileImage(userId);
  }

  // @Get('public/:userId')
  // @ApiOperation({ summary: 'Get public profile information' })
  // async getPublicProfile(@Param('userId') userId: string): Promise<{
  //   id: string;
  //   fullName: string;
  //   profileImage: string;
  //   isVerified: boolean;
  // }> {
  //   return this.profileService.getPublicProfile(userId);
  // }
}