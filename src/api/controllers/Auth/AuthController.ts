import { Controller, Get, Post, Body, UseGuards, Param, Delete, HttpCode, HttpStatus, Request, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthService } from '../../services/AuthService';
import { RegisterDto } from './requests/RegisterDto';
import { LoginDto } from './requests/LoginDto';
import { VerifyAccountDto } from './requests/VerifyAccountDto';
import { RefreshTokenDto } from './requests/RefreshTokenDto';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { AuthResponse, RefreshTokenResponse } from './responses/AuthResponse';
import { CustomerAuthorizationMiddleware } from '../../middlewares/CustomerAuthorizationMiddleware';
import { ForgotPasswordDto } from './requests/ForgotPasswordDto';
import { ResetPasswordDto } from './requests/ResetPasswordDto';
import { VerifyOtpDto } from './requests/VerifyOtpDto';
import { ResendOtpDto } from './requests/ResendOtpDto';
import { VerifyOtpResponse } from './responses/VerifyOtpResponse';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 201, description: 'User registered successfully', type: SuccessMessageResponse })
  @ApiResponse({ status: 409, description: 'Email or mobile number already exists' })
  @ApiResponse({ status: 503, description: 'Unable to send OTP. Please try again later.' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async register(
    @Body() registerDto: RegisterDto,
    @Query('lang') lang: string = 'en'
  ): Promise<SuccessMessageResponse> {
    const result = await this.authService.register(registerDto, lang);
    return new SuccessMessageResponse(result.message);
  }

  @Post('verifyAccount')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify account with OTP' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'Account verified successfully', type: AuthResponse })
  @ApiResponse({ status: 400, description: 'Invalid OTP or mobile number' })
  async verifyAccount(
    @Body() verifyDto: VerifyAccountDto,
    @Query('lang') lang: string = 'en'
  ): Promise<AuthResponse> {
    const result = await this.authService.verifyAccount(verifyDto, lang);
    return new AuthResponse(
      'Account verified successfully',
      result.accessToken,
      result.refreshToken,
      result.user.id,
      result.user.fullName,
      result.user.mobileNumber,
      result.user.email,
      result.user.image_url,
    );
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend OTP for verification or password reset' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'OTP sent successfully', type: SuccessMessageResponse })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'Account already verified (for verification type)' })
  @ApiResponse({ status: 503, description: 'Unable to send OTP. Please try again later.' })
  async resendOtp(
    @Body() resendOtpDto: ResendOtpDto,
    @Query('lang') lang: string = 'en'
  ): Promise<SuccessMessageResponse> {
    const result = await this.authService.resendOtp(
      resendOtpDto.mobileNumber,
      resendOtpDto.type,
      lang
    );
    return new SuccessMessageResponse(result.message);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'Login successful', type: AuthResponse })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
    @Query('lang') lang: string = 'en'
  ): Promise<AuthResponse> {
    const result = await this.authService.login(loginDto, lang);
    return new AuthResponse(
      'Login successful',
      result.accessToken,
      result.refreshToken,
      result.user.id,
      result.user.fullName,
      result.user.mobileNumber,
      result.user.email,
      result.user.image_url
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully', type: RefreshTokenResponse })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
    @Query('lang') lang: string = 'en'
  ): Promise<RefreshTokenResponse> {
    const result = await this.authService.refreshAccessToken(
      refreshTokenDto.refreshToken,
      lang
    );

    if (result.user) {
      return new RefreshTokenResponse(
        result.accessToken,
        result.refreshToken,
        {
          id: result.user.id,
          fullName: result.user.fullName,
          mobileNumber: result.user.mobileNumber,
          email: result.user.email,
          image_url: result.user.image_url,
        }
      );
    }

    return new RefreshTokenResponse(
      result.accessToken,
      result.refreshToken
    );
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CustomerAuthorizationMiddleware)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout user' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'Logout successful', type: SuccessMessageResponse })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async logout(
    @Request() req,
    @Query('lang') lang: string = 'en'
  ): Promise<SuccessMessageResponse> {
    const result = await this.authService.logout(req.user.userId, false, lang);
    return new SuccessMessageResponse(result.message);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send OTP for password reset' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'OTP sent successfully', type: SuccessMessageResponse })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'Account not verified' })
  @ApiResponse({ status: 503, description: 'Unable to send OTP. Please try again later.' })
  async forgotPassword(
    @Body() forgotPasswordDto: ForgotPasswordDto,
    @Query('lang') lang: string = 'en'
  ): Promise<SuccessMessageResponse> {
    const result = await this.authService.forgotPassword(forgotPasswordDto.mobileNumber, lang);
    return new SuccessMessageResponse(result.message);
  }

  @Post('verify-forgot-password-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP for password reset' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'OTP verified successfully', type: VerifyOtpResponse })
  @ApiResponse({ status: 400, description: 'Invalid OTP' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async verifyForgotPasswordOtp(
    @Body() verifyOtpDto: VerifyOtpDto,
    @Query('lang') lang: string = 'en'
  ): Promise<VerifyOtpResponse> {
    const result = await this.authService.verifyForgotPasswordOtp(verifyOtpDto, lang);
    return {
      message: result.message,
      verificationToken: result.verificationToken
    };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset password after OTP verification' })
  @ApiQuery({ name: 'lang', required: false, enum: ['en', 'ar'], description: 'Language for error messages' })
  @ApiResponse({ status: 200, description: 'Password reset successfully', type: SuccessMessageResponse })
  @ApiResponse({ status: 400, description: 'Invalid verification token or request' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Query('lang') lang: string = 'en'
  ): Promise<SuccessMessageResponse> {
    const result = await this.authService.resetPassword(resetPasswordDto, lang);
    return new SuccessMessageResponse(result.message);
  }
}