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

  // Add translation helper method
  private translateErrorMessage(message: string, lang: string = 'en'): string {
    if (lang === 'ar') {
      const translations: { [key: string]: string } = {
        // Registration errors
        'Email already exists': 'البريد الإلكتروني مستخدم بالفعل',
        'Mobile number already exists': 'رقم الهاتف مستخدم بالفعل',
        'Passport number already exists': 'رقم الجواز مستخدم بالفعل',
        'Registration already in progress. Please wait ${remainingTTL} seconds or complete verification.': 'توجد عملية تسجيل قيد التنفيذ. يرجى الانتظار ${remainingTTL} ثانية أو إكمال التحقق.',
        'Registration failed. Please try again.': 'فشل التسجيل. يرجى المحاولة مرة أخرى.',
        'Unable to send OTP. Please try again later or contact support.': 'تعذر إرسال رمز التحقق. يرجى المحاولة لاحقًا أو الاتصال بالدعم.',
        'Registration initiated. Please verify your account with the OTP sent to your WhatsApp.': 'تم بدء التسجيل. يرجى التحقق من حسابك باستخدام رمز التحقق المرسل إلى واتساب.',

        // Verification errors
        'No pending registration found or registration expired': 'لم يتم العثور على تسجيل قيد الانتظار أو انتهت صلاحية التسجيل',
        'Invalid OTP code': 'رمز التحقق غير صحيح',
        'OTP has expired': 'انتهت صلاحية رمز التحقق',
        'User already exists. Please login instead.': 'المستخدم موجود بالفعل. يرجى تسجيل الدخول بدلاً من ذلك.',
        'Failed to complete registration': 'فشل إكمال التسجيل',
        'Account verified successfully': 'تم التحقق من الحساب بنجاح',

        // Login errors
        'Invalid mobile number or password': 'رقم الهاتف أو كلمة المرور غير صحيحة',
        'Please verify your account first': 'يرجى التحقق من حسابك أولاً',
        'Login successful': 'تم تسجيل الدخول بنجاح',

        // Resend OTP errors
        'No pending registration found': 'لم يتم العثور على تسجيل قيد الانتظار',
        'User not found': 'المستخدم غير موجود',
        'Invalid OTP type': 'نوع رمز التحقق غير صحيح',
        'OTP resent successfully to your WhatsApp for account verification.': 'تم إعادة إرسال رمز التحقق إلى واتساب للتحقق من الحساب.',
        'OTP sent successfully to your WhatsApp for password reset.': 'تم إرسال رمز التحقق إلى واتساب لإعادة تعيين كلمة المرور.',

        // Token errors
        'Invalid refresh token': 'رمز التحديث غير صحيح',
        'Refresh token expired': 'انتهت صلاحية رمز التحديث',
        'Token refreshed successfully': 'تم تحديث الرمز بنجاح',

        // Logout messages
        'All sessions logged out': 'تم تسجيل الخروج من جميع الأجهزة',
        'Logout successful': 'تم تسجيل الخروج بنجاح',

        // Forgot password errors
        'User not found with this mobile number': 'لم يتم العثور على مستخدم بهذا الرقم',
        'Please verify account first': 'يرجى التحقق من الحساب أولاً',
        'OTP sent successfully to your WhatsApp for password reset': 'تم إرسال رمز التحقق إلى واتساب لإعادة تعيين كلمة المرور',

        // Verify OTP errors
        'Invalid OTP': 'رمز التحقق غير صحيح',
        'Account not verified': 'الحساب غير مؤكد',
        'OTP verified successfully': 'تم التحقق من رمز التحقق بنجاح',

        // Reset password errors
        'Invalid or expired verification token': 'رمز التحقق غير صحيح أو منتهي الصلاحية',
        'Verification token has expired': 'انتهت صلاحية رمز التحقق',
        'Password reset successfully': 'تم إعادة تعيين كلمة المرور بنجاح',
      };

      // Handle template strings
      if (message.includes('Registration already in progress')) {
        const match = message.match(/Registration already in progress\. Please wait (\d+) seconds or complete verification\./);
        if (match) {
          return `توجد عملية تسجيل قيد التنفيذ. يرجى الانتظار ${match[1]} ثانية أو إكمال التحقق.`;
        }
      }

      return translations[message] || message;
    }
    return message;
  }

  async register(registerDto: RegisterDto, lang: string = 'en'): Promise<{ message: string }> {
    const { email, password, fullName, mobileNumber, passportNumber } = registerDto;

    // Check if user already exists in database (verified users)
    const existingUser = await this.userRepository.findOne({
      where: [{ email }, { mobileNumber }],
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new ConflictException(this.translateErrorMessage('Email already exists', lang));
      }
      if (existingUser.mobileNumber === mobileNumber) {
        throw new ConflictException(this.translateErrorMessage('Mobile number already exists', lang));
      }
      if (passportNumber && existingUser.passportId === passportNumber) {
        throw new ConflictException(this.translateErrorMessage('Passport number already exists', lang));
      }
    }

    if (passportNumber) {
      const existingPassportUser = await this.userRepository.findOne({
        where: { passportId: passportNumber },
      });

      if (existingPassportUser) {
        throw new ConflictException(this.translateErrorMessage('Passport number already exists', lang));
      }
    }

    // Check if unverified registration already in progress
    const tempUserExists = await this.redisProvider.existsTempUser(mobileNumber);
    if (tempUserExists) {
      const remainingTTL = await this.redisProvider.getRemainingTTL(mobileNumber);
      throw new ConflictException(
        this.translateErrorMessage(
          `Registration already in progress. Please wait ${remainingTTL} seconds or complete verification.`,
          lang
        )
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
      throw new InternalServerErrorException(this.translateErrorMessage('Registration failed. Please try again.', lang));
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
        this.translateErrorMessage('Unable to send OTP. Please try again later or contact support.', lang)
      );
    }

    return {
      message: this.translateErrorMessage('Registration initiated. Please verify your account with the OTP sent to your WhatsApp.', lang)
    };
  }

  async verifyAccount(verifyDto: VerifyAccountDto, lang: string = 'en'): Promise<{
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
      throw new BadRequestException(this.translateErrorMessage('No pending registration found or registration expired', lang));
    }

    // Verify OTP
    if (tempUser.otpCode !== otp) {
      throw new BadRequestException(this.translateErrorMessage('Invalid OTP code', lang));
    }

    if (new Date() > tempUser.otpExpiry) {
      await this.redisProvider.removeTempUser(mobileNumber);
      throw new BadRequestException(this.translateErrorMessage('OTP has expired', lang));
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
        throw new ConflictException(this.translateErrorMessage('User already exists. Please login instead.', lang));
      }

      throw new InternalServerErrorException(this.translateErrorMessage('Failed to complete registration', lang));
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

  async login(loginDto: LoginDto, lang: string = 'en'): Promise<{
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
      throw new UnauthorizedException(this.translateErrorMessage('Invalid mobile number or password', lang));
    }

    if (!user.isVerified) {
      throw new UnauthorizedException(this.translateErrorMessage('Please verify your account first', lang));
    }

    const isPasswordValid = await BcryptUtils.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException(this.translateErrorMessage('Invalid mobile number or password', lang));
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
    type: string = 'verification',
    lang: string = 'en'
  ): Promise<{ message: string }> {
    if (type === 'verification') {
      // For verification resend, check Redis for temp user
      const tempUser = await this.redisProvider.getTempUser(mobileNumber);
      if (!tempUser) {
        throw new NotFoundException(this.translateErrorMessage('No pending registration found', lang));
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
          this.translateErrorMessage('Unable to send OTP. Please try again later or contact support.', lang)
        );
      }

      return { message: this.translateErrorMessage('OTP resent successfully to your WhatsApp for account verification.', lang) };

    } else if (type === 'password_reset') {
      // For password reset, check database for verified user
      const user = await this.userRepository.findOne({ where: { mobileNumber } });
      if (!user) {
        throw new NotFoundException(this.translateErrorMessage('User not found', lang));
      }

      if (!user.isVerified) {
        throw new BadRequestException(this.translateErrorMessage('Please verify your account first', lang));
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
          this.translateErrorMessage('Unable to send OTP. Please try again later or contact support.', lang)
        );
      }

      return { message: this.translateErrorMessage('OTP sent successfully to your WhatsApp for password reset.', lang) };
    }

    throw new BadRequestException(this.translateErrorMessage('Invalid OTP type', lang));
  }

  async refreshAccessToken(refreshToken: string, lang: string = 'en'): Promise<{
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
        throw new UnauthorizedException(this.translateErrorMessage('Invalid refresh token', lang));
      }

      if (new Date() > storedToken.expiresAt) {
        storedToken.isRevoked = true;
        await this.refreshTokenRepository.save(storedToken);
        throw new UnauthorizedException(this.translateErrorMessage('Refresh token expired', lang));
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
      throw new UnauthorizedException(this.translateErrorMessage('Invalid refresh token', lang));
    }
  }

  async logout(userId: string, allDevices: boolean = false, lang: string = 'en'): Promise<{ message: string }> {
    if (allDevices) {
      await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
      this.logger.info(`User logged out from all devices: ${userId}`);
      return { message: this.translateErrorMessage('All sessions logged out', lang) };
    }

    await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
    this.logger.info(`User logged out: ${userId}`);
    return { message: this.translateErrorMessage('Logout successful', lang) };
  }

  async forgotPassword(mobileNumber: string, lang: string = 'en'): Promise<{ message: string }> {
    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException(this.translateErrorMessage('User not found with this mobile number', lang));
    }

    if (!user.isVerified) {
      throw new BadRequestException(this.translateErrorMessage('Please verify account first', lang));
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
        this.translateErrorMessage('Unable to send OTP. Please try again later or contact support.', lang)
      );
    }

    return { message: this.translateErrorMessage('OTP sent successfully to your WhatsApp for password reset', lang) };
  }

  async verifyForgotPasswordOtp(verifyOtpDto: VerifyOtpDto, lang: string = 'en'): Promise<{ message: string; verificationToken: string }> {
    const { mobileNumber, otp } = verifyOtpDto;

    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException(this.translateErrorMessage('User not found', lang));
    }

    if (!user.isVerified) {
      throw new BadRequestException(this.translateErrorMessage('Account not verified', lang));
    }

    if (user.otpCode !== otp) {
      throw new BadRequestException(this.translateErrorMessage('Invalid OTP code', lang));
    }

    if (!user.otpExpiry || new Date() > user.otpExpiry) {
      throw new BadRequestException(this.translateErrorMessage('OTP has expired', lang));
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
      message: this.translateErrorMessage('OTP verified successfully', lang),
      verificationToken
    };
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto, lang: string = 'en'): Promise<{ message: string }> {
    const { verificationToken, newPassword } = resetPasswordDto;

    const verifiedOtp = this.verifiedOtps.get(verificationToken);
    if (!verifiedOtp) {
      throw new BadRequestException(this.translateErrorMessage('Invalid or expired verification token', lang));
    }

    if (new Date() > verifiedOtp.expiresAt) {
      this.verifiedOtps.delete(verificationToken);
      throw new BadRequestException(this.translateErrorMessage('Verification token has expired', lang));
    }

    const { mobileNumber } = verifiedOtp;

    const user = await this.userRepository.findOne({ where: { mobileNumber } });
    if (!user) {
      throw new NotFoundException(this.translateErrorMessage('User not found', lang));
    }

    if (!user.isVerified) {
      throw new BadRequestException(this.translateErrorMessage('Account not verified', lang));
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
    return { message: this.translateErrorMessage('Password reset successfully', lang) };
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