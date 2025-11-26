import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEmail, MinLength, Matches, MaxLength } from 'class-validator';

export class RefreshTokenDto {
    @ApiProperty({ example: 'your-refresh-token' })
    @IsNotEmpty({ message: 'Refresh token is required' })
    @IsString()
    refreshToken!: string;
}