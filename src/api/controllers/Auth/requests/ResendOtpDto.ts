import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches, IsOptional, IsEnum } from 'class-validator';

export enum OtpType {
  VERIFICATION = 'verification',
  PASSWORD_RESET = 'password_reset'
}

export class ResendOtpDto {
  @ApiProperty({ example: '+201019583225' })
  @IsNotEmpty({ message: 'Mobile number is required' })
  @IsString()
  @Matches(/^\+20[0-9]{10}$/, {
    message: 'Mobile number must be in format +20XXXXXXXXXX (Egyptian number with country code)'
  })
  mobileNumber!: string;

  @ApiProperty({
    enum: OtpType,
    example: OtpType.VERIFICATION,
    description: 'Type of OTP to resend',
    required: false
  })
  @IsEnum(OtpType)
  @IsOptional()
  type?: OtpType;
}