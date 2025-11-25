import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthService } from '../../services/AuthService';
import { RegisterDto } from './requests/RegisterDto';
import { LoginDto } from './requests/LoginDto';
import { VerifyAccountDto } from './requests/VerifyAccountDto';
import { RefreshTokenDto } from './requests/RefreshTokenDto';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import {
  AuthResponse,
  RefreshTokenResponse,
} from './responses/AuthResponse';
import { CustomerAuthorizationMiddleware } from '../../middlewares/CustomerAuthorizationMiddleware';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    type: SuccessMessageResponse,
  })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  async register(@Body() registerDto: RegisterDto): Promise<SuccessMessageResponse> {
    const result = await this.authService.register(registerDto);
    return new SuccessMessageResponse(result.message);
  }

  @Post('verifyAccount')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify account with OTP' })
  @ApiResponse({
    status: 200,
    description: 'Account verified successfully',
    type: AuthResponse,
  })
  @ApiResponse({ status: 400, description: 'Invalid OTP or email' })
  async verifyAccount(
    @Body() verifyDto: VerifyAccountDto,
  ): Promise<AuthResponse> {
    const tokens = await this.authService.verifyAccount(verifyDto);
    return new AuthResponse(
      'Account verified successfully',
      tokens.accessToken,
      tokens.refreshToken,
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    type: AuthResponse,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() loginDto: LoginDto): Promise<AuthResponse> {
    const tokens = await this.authService.login(loginDto);
    return new AuthResponse(
      'Login successful',
      tokens.accessToken,
      tokens.refreshToken,
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
    type: RefreshTokenResponse,
  })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refreshToken(
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<RefreshTokenResponse> {
    const result = await this.authService.refreshAccessToken(
      refreshTokenDto.refreshToken,
    );
    return new RefreshTokenResponse(result.accessToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CustomerAuthorizationMiddleware)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({
    status: 200,
    description: 'Logout successful',
    type: SuccessMessageResponse,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async logout(
    @Request() req,
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<SuccessMessageResponse> {
    const result = await this.authService.logout(
      req.user.userId,
      refreshTokenDto.refreshToken,
    );
    return new SuccessMessageResponse(result.message);
  }
}