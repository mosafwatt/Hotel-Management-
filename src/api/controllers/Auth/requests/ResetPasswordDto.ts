import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, Matches, MinLength } from 'class-validator';

export class ResetPasswordDto {
    @ApiProperty({ example: '+201011111111'})
    @IsNotEmpty({ message: 'Mobile number is required'})
    @IsString()
    @Matches(/^\+20[0-9]{10}$/, {
        message: 'Mobile number must be in format +20XXXXXXXXXX (Egyptian number with country code)'
    })
    mobileNumber!: string;

    @ApiProperty({ example: '123456' })
    @IsNotEmpty({ message: 'OTP is required' })
    @IsString()
    @Length(6, 6, { message: 'OTP must be exactly 6 digits' })
    @Matches(/^\d{6}$/, { message: 'OTP must contain only numbers' })
    otp!: string;

    @ApiProperty({ example: 'NewPassword123' })
    @IsString()
    @IsNotEmpty({ message: 'New Password is required' })
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    })
    newPassword!: string;

    @ApiProperty({ example: 'NewPassword123' })
    @IsString()
    @IsNotEmpty({ message: 'Confirm password is required' })
    confirmPassword!: string;
}