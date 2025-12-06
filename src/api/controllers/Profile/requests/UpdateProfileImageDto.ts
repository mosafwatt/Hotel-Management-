import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateProfileImageDto {
  @ApiProperty({
    description: 'Profile image as base64 string or URL',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD...' 
  })
  @IsString()
  @IsNotEmpty()
  profileImage: string;
}