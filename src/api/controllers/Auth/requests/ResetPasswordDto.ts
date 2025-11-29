import { IsString, IsNotEmpty, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPasswordDto {
  @ApiProperty({
    description: 'Verification token received from OTP verification',
    example: 'abc123def456ghi789jkl012mno345pqr678'
  })
  @IsString()
  @IsNotEmpty()
  verificationToken: string;

  @ApiProperty({
    description: 'New password',
    example: 'newSecurePassword123'
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  newPassword: string;
}