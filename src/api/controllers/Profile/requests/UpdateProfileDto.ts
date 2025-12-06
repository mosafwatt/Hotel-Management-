import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsDateString, IsEmail, IsMobilePhone } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ description: 'Full name of the user' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({ description: 'Gender of the user' })
  @IsOptional()
  @IsEnum(['male', 'female'])
  gender?: 'male' | 'female';

  @ApiPropertyOptional({ description: 'Date of birth (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  dateOfBirth?: string;

  @ApiPropertyOptional({ description: 'Nationality' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiPropertyOptional({ description: 'Passport or ID number' })
  @IsOptional()
  @IsString()
  passportId?: string;

  @ApiPropertyOptional({ description: 'Contact number' })
  @IsOptional()
  @IsMobilePhone()
  mobileNumber?: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email?: string;

   @ApiPropertyOptional({
    description: 'Profile status',
    enum: ['active', 'inactive']
  })
  @IsOptional()
  @IsEnum(['active', 'inactive'])
  profileStatus?: 'active' | 'inactive';

  @ApiPropertyOptional({
    description: 'VIP status',
    enum: ['regular_guest', 'vip', 'vip_gold', 'vip_platinum', 'corporate_vip', 'high_profile']
  })
  @IsOptional()
  @IsEnum(['regular_guest', 'vip', 'vip_gold', 'vip_platinum', 'corporate_vip', 'high_profile'])
  vipStatus?: 'regular_guest' | 'vip' | 'vip_gold' | 'vip_platinum' | 'corporate_vip' | 'high_profile';
}