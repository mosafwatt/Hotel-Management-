import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, MinLength, Matches, MaxLength } from 'class-validator';

export class RegisterDto {

    @ApiProperty({ example: 'Mo Safwat' })
    @IsString()
    @IsNotEmpty({ message: 'Full name is required' })
    @MinLength(2, { message: 'Full name must be at least 2 characters' })
    @MaxLength(100, { message: 'Full name must not exceed 100 characters' })
    fullName!: string;

    @ApiProperty({ example: 'mo@example.com' })
    @IsEmail({}, { message: 'Invalid email format' })
    @IsNotEmpty({ message: 'Email is required' })
    email!: string;

    @ApiProperty({ example: 'Password123' })
    @IsString()
    @IsNotEmpty({ message: 'Password is required' })
    @MinLength(8, { message: 'Password must be at least 8 characters' })
    @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
        message: 'Password must contain at least one uppercase letter, one lowercase letter, and one number'
    })
    password!: string;

    @ApiProperty({ example: 'Password123' })
    @IsString()
    @IsNotEmpty({ message: 'Confirm password is required' })
    confirmPassword!: string;

    @ApiProperty({ example: '+201019583225' })
    @IsString()
    @IsNotEmpty({ message: 'Mobile number is required' })
    @Matches(/^\+20[0-9]{10}$/, {
        message: 'Mobile number must be in format +20XXXXXXXXXX (Egyptian number with country code)'
    })
    mobileNumber!: string;

}