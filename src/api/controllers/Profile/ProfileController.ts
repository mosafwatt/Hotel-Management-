import { Controller, Get, Put, Body, UseGuards, Request, Param, Delete, UseInterceptors, UploadedFile, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes, ApiBody, ApiResponse } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProfileService } from '../../services/ProfileService';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';
import { UpdatePersonalDetailsDto } from './requests/PersonalDetails.dto';
import { UpdatePaymentInformationDto } from './requests/PaymentInformation.dto';
import { UpdateReservationPreferencesDto } from './requests/ReservationPreferences.dto';
import { PersonalDetailsResponse } from './responses/PersonalDetailsResponse';
import { PaymentHistoryResponse } from './responses/PaymentHistoryResponse';
import { PaymentInformationResponse } from './responses/PaymentInformationResponse';
import {  ReservationPreferencesResponse } from './responses/ReservationPreferences.response';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { CompleteCustomerProfileResponse } from './responses/CompleteCustomerProfileResponse';
import { BasicProfileResponse } from './responses/BasicProfileResponse';
import { UpdateStayInformationDto } from './requests/StayInformation.dto';
import { UpdateAdditionalNotesDto } from './requests/AdditionalNotes.dto';
import { StayInformationResponse } from './responses/StayInformationResponse';
import { AdditionalNotesResponse } from './responses/AdditionalNotes.response';
import { StaySummaryResponse } from './responses/StaySummaryResponse';
import { UpdateStaySummaryDto } from './requests/StaySummary.dto';


@ApiTags('Profile')
@Controller('users/profile')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @ApiOperation({ summary: 'Get basic user profile information' })
  async getBasicProfile(@Request() req): Promise<BasicProfileResponse> {
    return this.profileService.getBasicProfile(req.user.id);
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
  ): Promise<BasicProfileResponse> {
    return this.profileService.uploadProfileImage(req.user.id, file);
  }

  @Get('me')
  @ApiOperation({ summary: 'Get complete customer profile with all details' })
  async getCompleteCustomerProfile(@Request() req): Promise<CompleteCustomerProfileResponse> {
    return this.profileService.getCompleteCustomerProfile(req.user.id);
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
    return this.profileService.updatePersonalDetails(req.user.id, updateDto);
  }

   @Put('reservation-preferences')
  @ApiOperation({
    summary: 'Update reservation preferences (room type, bed type, floor level, etc.)'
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
    return this.profileService.updateReservationPreferences(req.user.id, updateDto);
  }

  @Put('stay-information')
  @ApiOperation({
    summary: 'Update stay information (check-in/out dates, number of guests)'
  })
  @ApiResponse({
    status: 200,
    description: 'Stay information updated successfully',
    type: StayInformationResponse
  })
  async updateStayInformation(
    @Request() req,
    @Body() updateDto: UpdateStayInformationDto
  ): Promise<StayInformationResponse> {
    return this.profileService.updateStayInformation(req.user.id, updateDto);
  }

  @Put('additional-notes')
  @ApiOperation({
    summary: 'Update additional notes (special requests, VIP status, loyalty program)'
  })
  @ApiResponse({
    status: 200,
    description: 'Additional notes updated successfully',
    type: AdditionalNotesResponse
  })
  async updateAdditionalNotes(
    @Request() req,
    @Body() updateDto: UpdateAdditionalNotesDto
  ): Promise<AdditionalNotesResponse> {
    return this.profileService.updateAdditionalNotes(req.user.id, updateDto);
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
    return this.profileService.updatePaymentInformation(req.user.id, updateDto);
  }

    @Put('stay-summary')
  @ApiOperation({
    summary: 'Update stay summary information'
  })
  @ApiResponse({
    status: 200,
    description: 'Stay summary updated successfully',
    type: StaySummaryResponse
  })
  async updateStaySummary(
    @Request() req,
    @Body() updateDto: UpdateStaySummaryDto
  ): Promise<StaySummaryResponse> {
    return this.profileService.updateStaySummary(req.user.id, updateDto);
  }

  @Delete('image')
  @ApiOperation({ summary: 'Delete profile image' })
  async deleteProfileImage(@Request() req): Promise<SuccessMessageResponse> {
    return this.profileService.deleteProfileImage(req.user.id);
  }

  @Get('image/:userId')
  @ApiOperation({ summary: 'Get user profile image by user ID' })
  async getUserProfileImage(@Param('userId') userId: string): Promise<{ profileImage: string }> {
    return this.profileService.getUserProfileImage(userId);
  }

 @Get('payment-history')
  @ApiOperation({
    summary: 'Get payment history with stay plan (no calculations for now)'
  })
  @ApiResponse({
    status: 200,
    description: 'Payment history retrieved successfully',
    type: PaymentHistoryResponse
  })
  @ApiResponse({
    status: 404,
    description: 'User not found'
  })
  async getPaymentHistory(@Request() req): Promise<PaymentHistoryResponse> {
    const userId = req.user.id;
    return this.profileService.getPaymentHistory(userId);
  }
}