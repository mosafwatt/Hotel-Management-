import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEmail, IsDateString } from 'class-validator';

export type Gender = 'male' | 'female' | '';

export class UpdatePersonalDetailsDto {
  @ApiProperty({ required: false, example: 'Mohamed Ali' })
  @IsOptional()
  @IsString()
  full_name?: string;

  @ApiProperty({
    required: false,
    example: 'male',
    enum: ['male', 'female', 'other', ''],
    description: 'Gender can be male, female, other, or empty string'
  })
  @IsOptional()
  @IsString()
  gender?: Gender;

  @ApiProperty({ required: false, example: '1994-12-31' })
  @IsOptional()
  @IsDateString()
  date_of_birth?: string;

  @ApiProperty({ required: false, example: 'Egyptian' })
  @IsOptional()
  @IsString()
  nationality?: string;

  @ApiProperty({ required: false, example: '4356786' })
  @IsOptional()
  @IsString()
  passport_number?: string;

  @ApiProperty({ required: false, example: '+20123435465' })
  @IsOptional()
  @IsString()
  contact_number?: string;

  @ApiProperty({ required: false, example: 'Ahmedhamdy@gmail.com' })
  @IsOptional()
  @IsEmail()
  email_address?: string;

  @ApiProperty({ required: false, example: 'https://cdn.example.com/u1.png' })
  @IsOptional()
  @IsString()
  profile_image?: string;

  @ApiProperty({
    required: false,
    example: 'active',
    enum: ['active', 'inactive']
  })
  @IsOptional()
  @IsString()
  profile_status?: string;
}