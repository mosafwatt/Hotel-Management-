import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, Length } from 'class-validator';

export class VerifyAccountDto {
    @ApiProperty({ example: '+201019583225' })
    @IsNotEmpty({ message: 'Mobile number is required' })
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
}