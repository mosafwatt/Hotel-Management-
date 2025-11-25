import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, MinLength, Matches, MaxLength } from 'class-validator';

export class LoginDto {

    @ApiProperty({ example: '+201019583225' })
    @IsNotEmpty({ message: 'Mobile number is required' })
    @IsString()
    @Matches(/^\+20[0-9]{10}$/, {
        message: 'Mobile number must be in format +20XXXXXXXXXX (Egyptian number with country code)'
    })
    mobileNumber!: string;

    @ApiProperty({ example: 'Password123' })
    @IsString()
    @IsNotEmpty({ message: 'Password is required' })
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    })
    password!: string;

}