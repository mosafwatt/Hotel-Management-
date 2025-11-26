import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength, Matches } from 'class-validator';

export class ForgotPasswordDto{

    @ApiProperty({ example: '+201011111111'})
    @IsNotEmpty({ message: 'Mobile number is required'})
    @IsString()
    @Matches(/^\+20[0-9]{10}$/, {
        message: 'Mobile number must be in format +20XXXXXXXXXX (Egyptian number with country code)'
    })
    mobileNumber!: string;

}