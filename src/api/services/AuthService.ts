import { Injectable, BadRequestException, UnauthorizedException, ConflictException, InternalServerErrorException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../models/User.entity';
import { RefreshToken } from '../models/RefreshToken.entity';
import { RegisterDto } from '../controllers/Auth/requests/RegisterDto';
import { LoginDto } from '../controllers/Auth/requests/LoginDto';
import { VerifyAccountDto } from '../controllers/Auth/requests/VerifyAccountDto';
import { BcryptUtils, generateOTP } from '../../utils';
import { CryptoUtils } from '../../utils/CryptoUtils';
import { WhatsAppProvider } from '../../providers/WhatsAppProvider';
import { RedisProvider } from '../../providers/RedisProvider';
import { env } from '../../env';
import { Logger } from '../../lib/logger';
import { ResetPasswordDto } from '../controllers/Auth/requests/ResetPasswordDto';
import { VerifyOtpDto } from '../controllers/Auth/requests/VerifyOtpDto';

@Injectable()
export class AuthService {
  private logger: Logger;
  private verifiedOtps = new Map<string, { mobileNumber: string; expiresAt: Date }>();

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
    private redisProvider: RedisProvider,
    private jwtService: JwtService,
    private whatsAppProvider: WhatsAppProvider,
  ) {
    this.logger = new Logger('AuthService');

    // Clean up expired verified OTPs
    setInterval(() => this.cleanupExpiredVerifiedOtps(), 60000);
  }

  async register(registerDto: RegisterDto): Promise<{ message: string }> {
    const { email, password, fullName, mobileNumber, passportNumber } = registerDto;

    // Check if user already exists in database (verified users)
      const existingUser = await this.userRepository.findOne({
      where: [{ email }, { mobileNumber }],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ConflictException('Email already exists');
      }
      if (existingUser.mobileNumber === mobileNumber) {
        throw new ConflictException('Mobile number already exists');
      }
      if (passportNumber && existingUser.passportId === passportNumber) {
        throw new ConflictException('Passport number already exists');
      }
    }

    if (passportNumber) {
      const existingPassportUser = await this.userRepository.findOne({
        where: { passportId: passportNumber },
      });

      if (existingPassportUser) {
        throw new ConflictException('Passport number already exists');
      }
    }

    // Check if unverified registration already in progress
    const tempUserExists = await this.redisProvider.existsTempUser(mobileNumber);
    if (tempUserExists) {
      const remainingTTL = await this.redisProvider.getRemainingTTL(mobileNumber);
      throw new ConflictException(
        `Registration already in progress. Please wait ${remainingTTL} seconds or complete verification.`
      );
    }

    // Hash password
    const hashedPassword = await BcryptUtils.hash(password);

    // Generate OTP
    const otpCode = generateOTP(6);
    const otpExpiry = new Date(Date.now() + env.otp.expiryMinutes * 60 * 1000);
    console.log('===================');
    console.log(`OTP for ${mobileNumber}: ${otpCode}`);
    console.log(`Expires at: ${otpExpiry.toISOString()}`);
    console.log('===================');
    // Store in Redis
    try {
      await this.redisProvider.storeTempUser(mobileNumber, {
        fullName,
        mobileNumber,
        email,
        password: hashedPassword,
        otpCode,
        otpExpiry,
      }, +env.redis.ttl);
    } catch (error) {
      this.logger.error('Failed to store temp user in Redis', { error: error.message });
      throw new InternalServerErrorException('Registration failed. Please try again.');
    }

    // Send OTP via WhatsApp
    try {
      await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
      this.logger.info(`OTP sent successfully to: ${mobileNumber}`);

    } catch (error) {
      // Clean up Redis if OTP sending fails
      await this.redisProvider.removeTempUser(mobileNumber);
      this.logger.error('Failed to send OTP via WhatsApp', {
        mobileNumber,
        error: error.message
      });
      throw new ServiceUnavailableException(
        'Unable to send OTP. Please try again later or contact support.'
      );
    }

    return {
      message: 'Registration initiated. Please verify your account with the OTP sent to your WhatsApp.'
    };
  }

  async verifyAccount(verifyDto: VerifyAccountDto): Promise<{
    accessToken: string;
    refreshToken: string;
    user: {
      id: string;
      fullName: string;
      mobileNumber: string;
      email: string;
      image_url: string;
    }
  }> {
    const { mobileNumber, otp } = verifyDto;

    // Get temp user from Redis
    const tempUser = await this.redisProvider.getTempUser(mobileNumber);
    if (!tempUser) {
      throw new BadRequestException('No pending registration found or registration expired');
    }

    // Verify OTP
    if (tempUser.otpCode !== otp) {
      throw new BadRequestException('Invalid OTP code');
    }

    if (new Date() > tempUser.otpExpiry) {
      await this.redisProvider.removeTempUser(mobileNumber);
      throw new BadRequestException('OTP has expired');
    }

    // Create user in database
    let user: User;
    try {
      user = this.userRepository.create({
        fullName: tempUser.fullName,
        mobileNumber: tempUser.mobileNumber,
        email: tempUser.email,
        password: tempUser.password,
        isVerified: true,
        otpCode: null,
        otpExpiry: null,
        profileImage: null,
      });

      await this.userRepository.save(user);
      this.logger.info(`User created in database: ${mobileNumber}`);
    } catch (error) {
      this.logger.error('Failed to create user in database', { error: error.message });

      if (error.code === '23505') { // PostgreSQL unique violation
        throw new ConflictException('User already exists. Please login instead.');
      }

      throw new InternalServerErrorException('Failed to complete registration');
    }

    // Remove temp user from Redis
    await this.redisProvider.removeTempUser(mobileNumber);

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.mobileNumber);

    this.logger.info(`Account verified: ${mobileNumber}`);
    return {
      ...tokens,
      user: {
        id: user.id,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        email: user.email,
        image_url: user.profileImage,
      }
    };
  }

  async login(loginDto: LoginDto): Promise<{
    accessToken: string;
    refreshToken: string;
    user: {
      id: string;
      fullName: string;
      mobileNumber: string;
      email: string;
      image_url: string;
    }
  }> {
    const { mobileNumber, password } = loginDto;

    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new UnauthorizedException('Invalid mobile number or password');
    }

    if (!user.isVerified) {
      throw new UnauthorizedException('Please verify your account first');
    }

    const isPasswordValid = await BcryptUtils.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid mobile number or password');
    }

    const tokens = await this.generateTokens(user.id, user.mobileNumber);

    this.logger.info(`User logged in: ${mobileNumber}`);
    return {
      ...tokens,
      user: {
        id: user.id,
        fullName: user.fullName,
        mobileNumber: user.mobileNumber,
        email: user.email,
        image_url: user.profileImage,
      }
    };
  }

  async resendOtp(
    mobileNumber: string,
    type: string = 'verification'
  ): Promise<{ message: string }> {
    if (type === 'verification') {
      // For verification resend, check Redis for temp user
      const tempUser = await this.redisProvider.getTempUser(mobileNumber);
      if (!tempUser) {
        throw new NotFoundException('No pending registration found');
      }

      // Generate new OTP
      const newOtp = generateOTP(6);
      const newOtpExpiry = new Date(Date.now() + env.otp.expiryMinutes * 60 * 1000);

      // Update temp user in Redis
      await this.redisProvider.updateTempUser(mobileNumber, {
        otpCode: newOtp,
        otpExpiry: newOtpExpiry,
      });

      // Send new OTP
      try {
        await this.whatsAppProvider.sendOTP(mobileNumber, newOtp);
        this.logger.info(`OTP resent for verification: ${mobileNumber}`);
      } catch (error) {
        this.logger.error('Failed to resend OTP via WhatsApp', {
          mobileNumber,
          error: error.message
        });
        throw new ServiceUnavailableException(
          'Unable to send OTP. Please try again later or contact support.'
        );
      }

      return { message: 'OTP resent successfully to your WhatsApp for account verification.' };

    } else if (type === 'password_reset') {
      // For password reset, check database for verified user
      const user = await this.userRepository.findOne({ where: { mobileNumber } });
      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.isVerified) {
        throw new BadRequestException('Please verify your account first');
      }

      const otpCode = generateOTP(6);
      const otpExpiry = new Date(Date.now() + 60 * 1000);

      user.otpCode = otpCode;
      user.otpExpiry = otpExpiry;
      await this.userRepository.save(user);

      try {
        await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
        this.logger.info(`OTP resent for password reset: ${mobileNumber}`);
      } catch (error) {
        this.logger.error('Failed to resend OTP via WhatsApp', {
          mobileNumber,
          error: error.message
        });
        throw new ServiceUnavailableException(
          'Unable to send OTP. Please try again later or contact support.'
        );
      }

      return { message: 'OTP sent successfully to your WhatsApp for password reset.' };
    }

    throw new BadRequestException('Invalid OTP type');
  }

  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string;
    refreshToken: string;
    user?: {
      id: string;
      fullName: string;
      mobileNumber: string;
      email: string;
      image_url: string;
    }
  }> {
    try {
      const payload = this.jwtService.verify(refreshToken, { secret: env.jwt.refreshSecret });
      const hashedToken = CryptoUtils.hashToken(refreshToken);
      const storedToken = await this.refreshTokenRepository.findOne({
        where: { userId: payload.sub, tokenHash: hashedToken, isRevoked: false },
      });

      if (!storedToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      if (new Date() > storedToken.expiresAt) {
        storedToken.isRevoked = true;
        await this.refreshTokenRepository.save(storedToken);
        throw new UnauthorizedException('Refresh token expired');
      }

      // Get user data
      const user = await this.userRepository.findOne({ where: { id: payload.sub } });

      // Revoke old token
      storedToken.isRevoked = true;
      await this.refreshTokenRepository.save(storedToken);

      // Generate new token pair
      const newTokens = await this.generateTokens(payload.sub, payload.mobile);

      this.logger.info(`Rotated refresh token for user: ${payload.sub}`);

      return {
        ...newTokens,
        ...(user ? {
          user: {
            id: user.id,
            fullName: user.fullName,
            mobileNumber: user.mobileNumber,
            email: user.email,
            image_url: user.profileImage,
          }
        } : {})
      };
    } catch (error) {
      this.logger.warn('Refresh token failed', { error: error.message });
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string, allDevices = false): Promise<{ message: string }> {
    if (allDevices) {
      await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
      this.logger.info(`User logged out from all devices: ${userId}`);
      return { message: 'All sessions logged out' };
    }

    await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
    this.logger.info(`User logged out: ${userId}`);
    return { message: 'Logout successful' };
  }

  async forgotPassword(mobileNumber: string): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException('User not found with this mobile number');
    }

    if (!user.isVerified) {
      throw new BadRequestException('Please verify account first');
    }

    const otpCode = generateOTP(6);
    const otpExpiry = new Date(Date.now() + 60 * 1000);

    user.otpCode = otpCode;
    user.otpExpiry = otpExpiry;
    await this.userRepository.save(user);

    try {
      await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
      this.logger.info(`Password reset OTP sent to: ${mobileNumber}`);
    } catch (error) {
      this.logger.error('Failed to send password reset OTP via WhatsApp', {
        mobileNumber,
        error: error.message
      });
      throw new ServiceUnavailableException(
        'Unable to send OTP. Please try again later or contact support.'
      );
    }

    return { message: 'OTP sent successfully to your WhatsApp for password reset' };
  }

  async verifyForgotPasswordOtp(verifyOtpDto: VerifyOtpDto): Promise<{ message: string; verificationToken: string }> {
    const { mobileNumber, otp } = verifyOtpDto;

    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified) {
      throw new BadRequestException('Account not verified');
    }

    if (user.otpCode !== otp) {
      throw new BadRequestException('Invalid OTP code');
    }

    if (!user.otpExpiry || new Date() > user.otpExpiry) {
      throw new BadRequestException('OTP has expired');
    }

    const verificationToken = CryptoUtils.generateRandomToken(32);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    this.verifiedOtps.set(verificationToken, {
      mobileNumber,
      expiresAt
    });

    user.otpCode = null;
    user.otpExpiry = null;
    await this.userRepository.save(user);

    this.logger.info(`Password reset OTP verified for: ${mobileNumber}`);
    return {
      message: 'OTP verified successfully',
      verificationToken
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{ message: string }> {
    const { verificationToken, newPassword } = resetPasswordDto;

    const verifiedOtp = this.verifiedOtps.get(verificationToken);
    if (!verifiedOtp) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    if (new Date() > verifiedOtp.expiresAt) {
      this.verifiedOtps.delete(verificationToken);
      throw new BadRequestException('Verification token has expired');
    }

    const { mobileNumber } = verifiedOtp;

    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified) {
      throw new BadRequestException('Account not verified');
    }

    const hashedPassword = await BcryptUtils.hash(newPassword);
    user.password = hashedPassword;
    await this.userRepository.save(user);

    this.verifiedOtps.delete(verificationToken);

    await this.refreshTokenRepository.update(
      { userId: user.id },
      { isRevoked: true }
    );

    this.logger.info(`Password reset successfully for: ${mobileNumber}`);
    return { message: 'Password reset successfully' };
  }

  private cleanupExpiredVerifiedOtps(): void {
    const now = new Date();
    for (const [token, data] of this.verifiedOtps.entries()) {
      if (now > data.expiresAt) {
        this.verifiedOtps.delete(token);
      }
    }
  }

  private async generateTokens(userId: string, mobileNumber: string): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: userId, mobile: mobileNumber };

    const accessTokenExpiresIn = this.parseExpirationToSeconds(env.jwt.accessExpiration);
    const refreshTokenExpiresIn = this.parseExpirationToSeconds(env.jwt.refreshExpiration);

    const accessToken = this.jwtService.sign(payload, {
      secret: env.jwt.accessSecret,
      expiresIn: accessTokenExpiresIn,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: env.jwt.refreshSecret,
      expiresIn: refreshTokenExpiresIn,
    });

    const hashedRefreshToken = CryptoUtils.hashToken(refreshToken);

    const decoded: any = this.jwtService.decode(refreshToken);
    const expiresAt = decoded && decoded.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 24 * 3600 * 1000);

    await this.refreshTokenRepository.save({
      tokenHash: hashedRefreshToken,
      userId,
      expiresAt,
      isRevoked: false,
    });

    return { accessToken, refreshToken };
  }

  private parseExpirationToSeconds(expiration: string): number {
    if (!isNaN(Number(expiration))) {
      return parseInt(expiration);
    }

    const timeUnits: { [key: string]: number } = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
      w: 604800,
    };

    const match = expiration.match(/^(\d+)([smhdw])$/);
    if (match) {
      const value = parseInt(match[1]);
      const unit = match[2];
      return value * timeUnits[unit];
    }

    return 900;
  }
}