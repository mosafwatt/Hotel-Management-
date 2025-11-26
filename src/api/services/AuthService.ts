import { Injectable, BadRequestException, UnauthorizedException, ConflictException, InternalServerErrorException, NotFoundException,
} from '@nestjs/common';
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
import { env } from '../../env';
import { Logger } from '../../lib/logger';
import { ResetPasswordDto } from '../controllers/Auth/requests/ResetPasswordDto';

@Injectable()
export class AuthService {
  private logger: Logger;

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(RefreshToken)
    private refreshTokenRepository: Repository<RefreshToken>,
    private jwtService: JwtService,
    private whatsAppProvider: WhatsAppProvider,
  ) {
    this.logger = new Logger('AuthService');
  }

  async register(registerDto: RegisterDto): Promise<{ message: string }> {
    const { email, password, fullName, mobileNumber } = registerDto;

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
    }

    const hashedPassword = await BcryptUtils.hash(password);
    const otpCode = generateOTP(6);
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const user = this.userRepository.create({
      fullName,
      mobileNumber,
      email,
      password: hashedPassword,
      otpCode,
      otpExpiry,
      isVerified: false,
    });

    await this.userRepository.save(user);

    // Send OTP via WhatsApp (async, but we do not fail registration if provider errors)
    try {
      await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
    } catch (e) {
      this.logger.warn('Failed to send OTP via WhatsApp', { mobileNumber, error: e.message });
    }

    this.logger.info(`User registered: ${mobileNumber}`);
    return { message: 'Registration successful. Please verify your account with the OTP sent to your WhatsApp.' };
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

  async logout(userId: string, refreshToken?: string, allDevices = false): Promise<{ message: string }> {
    if (allDevices) {
      // revoke all tokens for user
      await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
      this.logger.info(`User logged out from all devices: ${userId}`);
      return { message: 'All sessions logged out' };
    }

    if (!refreshToken) {
      await this.refreshTokenRepository.update({ userId }, { isRevoked: true });
      this.logger.info(`User logged out (fallback all): ${userId}`);
      return { message: 'Logout successful (all sessions revoked)' };
    }

    const hashedToken = CryptoUtils.hashToken(refreshToken);
    const updateResult = await this.refreshTokenRepository.update(
      { userId, tokenHash: hashedToken },
      { isRevoked: true },
    );

    if (updateResult.affected === 0) {
      // token not found: still return success
      this.logger.warn(`Logout called with non-existent token for user ${userId}`);
      return { message: 'Logout successful' };
    }

    this.logger.info(`User logged out (single device): ${userId}`);
    return { message: 'Logout successful' };
  }

  async forgotPassword(mobileNumber: string): Promise<{ message: string}>{
    const user = await this.userRepository.findOne({ where: { mobileNumber }});
      if (!user){
        throw new NotFoundException('User not found with this mobile number');
      }

      if (!user.isVerified){
        throw new BadRequestException('Please veerify aacount first')
      }

      // Generate OTP for password reset
      const otpCode = generateOTP(6);
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); //10 mins

      user.otpCode = otpCode;
      user.otpExpiry = otpExpiry;
      await this.userRepository.save(user)

      // Send OTP via Whats app
      try{
        await this.whatsAppProvider.sendOTP(mobileNumber, otpCode);
        this.logger.info('Password reset OTP sent to: ${mobileNumber}');
      }catch (e){
        this.logger.warn('Failed to send password reset OTP via Whats app',
          { mobileNumber, error: e.message})
      }

      return { message: 'OTP sent successfully to your Whats app for password reset'};
  }

  async resetPassword(resetPasswordDto: ResetPasswordDto): Promise<{message: string }>{
    const {mobileNumber, otp, newPassword, confirmPassword} = resetPasswordDto;

    if(newPassword !== confirmPassword){
      throw new BadRequestException('Passwords do not match');
    }
    const user = await this.userRepository.findOne({
      where:{mobileNumber}
    });
    if(!user){
      throw new NotFoundException('User not found');
    }

    if (!user.isVerified){
      throw new BadRequestException('Account npt verified');
    }

    // Verify OTP
    if (!user.otpExpiry || new Date() > user.otpExpiry){
      throw new BadRequestException('OTP has expired');
    }

    //Hash new Password
    const hashedPassword = await BcryptUtils.hash(newPassword)

    // Update User password and clear OTP
    user.password = hashedPassword
    user.otpCode = null;
    user.otpExpiry = null;
    await this.userRepository.save(user);

    // Revoke all refresh tokens for security
    await this.refreshTokenRepository.update(
      { userId: user.id},
      { isRevoked: true}
    );

    return {message: 'password reset Successfully' };
  }


  // INTERNAL: generate tokens and store hashed refresh token with real expiry from JWT
  private async generateTokens(userId: string, mobileNumber: string): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: userId, mobile: mobileNumber };

     const accessToken = this.jwtService.sign(payload, {
    secret: env.jwt.accessSecret,
    expiresIn: parseInt(env.jwt.accessExpiration),
  });

  const refreshToken = this.jwtService.sign(payload, {
    secret: env.jwt.refreshSecret,
    expiresIn: parseInt(env.jwt.refreshExpiration),
  });

    const hashedRefreshToken = CryptoUtils.hashToken(refreshToken);
    // derive expiry from refresh token (use decode to get `exp` claim)
    const decoded: any = this.jwtService.decode(refreshToken);
    // decoded.exp is in seconds since epoch
    const expiresAt = decoded && decoded.exp ? new Date(decoded.exp * 1000) : new Date(Date.now() + 7 * 24 * 3600 * 1000);

    // Save hashed refresh token record
    await this.refreshTokenRepository.save({
      tokenHash: hashedRefreshToken,
      userId,
      expiresAt,
      isRevoked: false,
    });

    return { accessToken, refreshToken };
  }
}
