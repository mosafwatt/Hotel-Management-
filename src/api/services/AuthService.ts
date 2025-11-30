import { Injectable, BadRequestException, UnauthorizedException, ConflictException, InternalServerErrorException, NotFoundException, ServiceUnavailableException,} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { User } from '../models/User.entity';
import { RefreshToken } from '../models/RefreshToken.entity';
import { RegisterDto } from '../controllers/Auth/requests/RegisterDto';
import { LoginDto } from '../controllers/Auth/requests/LoginDto';
import { VerifyAccountDto } from '../controllers/Auth/requests/VerifyAccountDto';
import { BcryptUtils, generateOTP } from '../../utils';
import { CryptoUtils } from '../../utils/CryptoUtils';
import { WhatsAppProvider } from '../../providers/WhatsAppProvider';
import { env } from '../../env';
import { Logger } from '../../lib/logger';
import { ResetPasswordDto } from '../controllers/Auth/requests/ResetPasswordDto';
import { VerifyOtpDto } from '../controllers/Auth/requests/VerifyOtpDto';

@Injectable()
export class AuthService {
  private logger: Logger;

    // Store verified OTPs temporarily
  private verifiedOtps = new Map<string, { mobileNumber: string; otp: string; expiresAt: Date }>();


  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
    private dataSource: DataSource,
    private jwtService: JwtService,
    private whatsAppProvider: WhatsAppProvider,
  ) {
    this.logger = new Logger('AuthService');

      // Clean up expired verified OTPs every minute
    setInterval(() => {
      this.cleanupExpiredVerifiedOtps();
    }, 60000);
  }

  async register(registerDto: RegisterDto): Promise<{ message: string }> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { email, password, fullName, mobileNumber } = registerDto;

      const existingUser = await queryRunner.manager.findOne(User, {
        where: [{ email }, { mobileNumber }],
      });

      if (existingUser) {
        if (existingUser.email === email) {
          throw new ConflictException('Email already exists');
        }
        if (existingUser.mobileNumber === mobileNumber) {
          throw new ConflictException('Mobile number already exists');
        }
      }

      const hashedPassword = await BcryptUtils.hash(password);
      const otpCode = generateOTP(6);
      const otpExpiry = new Date(Date.now() + 60 * 1000); // 1 minute

      const user = queryRunner.manager.create(User, {
        fullName,
        mobileNumber,
        email,
        password: hashedPassword,
        otpCode,
        otpExpiry,
        isVerified: false,
      });

      await queryRunner.manager.save(User, user);

      // Send OTP via WhatsApp - FAIL REGISTRATION IF THIS FAILS
      try {
        await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
        this.logger.info(`OTP sent successfully to: ${mobileNumber}`);
      } catch (e) {
        this.logger.error('Failed to send OTP via WhatsApp - registration failed', {
          mobileNumber,
          error: e.message
        });
        throw new ServiceUnavailableException(
          'Unable to send OTP. Please try again later or contact support.'
        );
      }

      await queryRunner.commitTransaction();

      this.logger.info(`User registered successfully: ${mobileNumber}`);
      return { message: 'Registration successful. Please verify your account with the OTP sent to your WhatsApp.' };
    } catch (error) {
      await queryRunner.rollbackTransaction();

      // Re-throw the error if it's already a known exception
      if (
        error instanceof ConflictException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }

      // For unexpected errors, throw internal server error
      this.logger.error('Registration failed with unexpected error', { error: error.message });
      throw new InternalServerErrorException('Registration failed. Please try again.');
    } finally {
      await queryRunner.release();
    }
  }

  async resendOtp(
    mobileNumber: string,
    type: string = 'verification'
  ): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Different validation based on OTP type
    if (type === 'verification') {
      if (user.isVerified) {
        throw new BadRequestException('Account already verified');
      }
    } else if (type === 'password_reset') {
      if (!user.isVerified) {
        throw new BadRequestException('Please verify your account first');
      }
    }

    const otpCode = generateOTP(6);
    const otpExpiry = new Date(Date.now() + 60 * 1000); // 1 minute

    user.otpCode = otpCode;
    user.otpExpiry = otpExpiry;
    await this.userRepository.save(user);

    // Send OTP via WhatsApp
    try {
      await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
      this.logger.info(`OTP resent successfully to: ${mobileNumber} for type: ${type}`);
    } catch (e) {
      this.logger.error('Failed to resend OTP via WhatsApp', {
        mobileNumber,
        type,
        error: e.message
      });
      throw new ServiceUnavailableException(
        'Unable to send OTP. Please try again later or contact support.'
      );
    }

    const message = type === 'password_reset'
      ? 'OTP sent successfully to your WhatsApp for password reset.'
      : 'OTP sent successfully to your WhatsApp for account verification.';

    return { message };
  }

  async verifyAccount(verifyDto: VerifyAccountDto): Promise<{ accessToken: string; refreshToken: string }> {
    const { mobileNumber, otp } = verifyDto;

    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new BadRequestException('Invalid mobile number');
    }

    if (user.isVerified) {
      throw new BadRequestException('Account already verified');
    }

    if (user.otpCode !== otp) {
      throw new BadRequestException('Invalid OTP code');
    }

    if (new Date() > user.otpExpiry) {
      throw new BadRequestException('OTP has expired');
    }

    user.isVerified = true;
    user.otpCode = null;
    user.otpExpiry = null;
    await this.userRepository.save(user);

    // Generate tokens (rotating refresh token saved to DB)
    const tokens = await this.generateTokens(user.id, user.mobileNumber);

    this.logger.info(`Account verified: ${mobileNumber}`);
    return tokens;
  }

  async login(loginDto: LoginDto): Promise<{ accessToken: string; refreshToken: string }> {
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
    return tokens;
  }

  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      // Verify signature & extract payload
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

      storedToken.isRevoked = true;
      await this.refreshTokenRepository.save(storedToken);

      // Generate new token pair and persist new refresh token
      const newTokens = await this.generateTokens(payload.sub, payload.mobile);
      this.logger.info(`Rotated refresh token for user: ${payload.sub}`);
      return newTokens;
    } catch (err) {
      this.logger.warn('Refresh token failed', { error: err.message || err });
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string, allDevices = false): Promise<{ message: string }> {
    if (allDevices) {
      // revoke all tokens for user
      await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
      this.logger.info(`User logged out from all devices: ${userId}`);
      return { message: 'All sessions logged out' };
    }

    // Revoke all tokens for the user (since we're not tracking individual devices)
    await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
    this.logger.info(`User logged out: ${userId}`);
    return { message: 'Logout successful' };
  }

  async forgotPassword(mobileNumber: string): Promise<{ message: string}>{
    const user = await this.userRepository.findOne({ where: { mobileNumber }});
    if (!user){
      throw new NotFoundException('User not found with this mobile number');
    }

    if (!user.isVerified){
      throw new BadRequestException('Please verify account first');
    }

    // Generate OTP for password reset
    const otpCode = generateOTP(6);
    const otpExpiry = new Date(Date.now() + 60 * 1000); // 1 minute

    user.otpCode = otpCode;
    user.otpExpiry = otpExpiry;
    await this.userRepository.save(user);

    // Send OTP via WhatsApp - FAIL if cannot send
    try{
      await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
      this.logger.info(`Password reset OTP sent to: ${mobileNumber}`);
    }catch (e){
      this.logger.error('Failed to send password reset OTP via WhatsApp - operation failed',
        { mobileNumber, error: e.message });
      throw new ServiceUnavailableException(
        'Unable to send OTP. Please try again later or contact support.'
      );
    }

    return { message: 'OTP sent successfully to your WhatsApp for password reset'};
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

    // Verify OTP
    if (user.otpCode !== otp) {
      throw new BadRequestException('Invalid OTP code');
    }

    if (!user.otpExpiry || new Date() > user.otpExpiry) {
      throw new BadRequestException('OTP has expired');
    }

    // Generate a verification token for reset password
    const verificationToken = CryptoUtils.generateRandomToken(32);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store the verified OTP with verification token
    this.verifiedOtps.set(verificationToken, {
      mobileNumber,
      otp,
      expiresAt
    });

    // Clear the OTP from user record to prevent reuse
    user.otpCode = null;
    user.otpExpiry = null;
    await this.userRepository.save(user);

    this.logger.info(`Password reset OTP verified for: ${mobileNumber}`);
    return {
      message: 'OTP verified successfully',
      verificationToken
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{message: string }>{
    const { verificationToken, newPassword } = resetPasswordDto;

    // Verify the verification token
    const verifiedOtp = this.verifiedOtps.get(verificationToken);
    if (!verifiedOtp) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    if (new Date() > verifiedOtp.expiresAt) {
      this.verifiedOtps.delete(verificationToken);
      throw new BadRequestException('Verification token has expired');
    }

    const { mobileNumber, otp } = verifiedOtp;

    const user = await this.userRepository.findOne({
      where: { mobileNumber }
    });

    if(!user){
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified){
      throw new BadRequestException('Account not verified');
    }

    // Hash new Password
    const hashedPassword = await BcryptUtils.hash(newPassword);

    // Update User password
    user.password = hashedPassword;
    await this.userRepository.save(user);

    // Remove the used verification token
    this.verifiedOtps.delete(verificationToken);

    // Revoke all refresh tokens for security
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

    // Convert expiration strings to numbers (seconds)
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
    // If it's already a number string, parse it
    if (!isNaN(Number(expiration))) {
      return parseInt(expiration);
    }

    // Handle time strings with units
    const timeUnits: { [key: string]: number } = {
      s: 1,          // seconds
      m: 60,         // minutes
      h: 3600,       // hours
      d: 86400,      // days
      w: 604800,     // weeks
    };

    const match = expiration.match(/^(\d+)([smhdw])$/);
    if (match) {
      const value = parseInt(match[1]);
      const unit = match[2];
      return value * timeUnits[unit];
    }

    // Default fallback
    return 900; // 15 minutes in seconds
  }
}