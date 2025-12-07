import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, Min, IsOptional, IsString, IsArray } from 'class-validator';

export class CheckoutDto {
  @ApiProperty({
    example: '2024-12-01',
    description: 'Check-in date'
  })
  @IsDateString()
  checkInDate: string;

  @ApiProperty({
    example: '2025-03-01',
    description: 'Check-out date'
  })
  @IsDateString()
  checkOutDate: string;

  @ApiProperty({
    example: 2,
    description: 'Number of adult guests',
    minimum: 1
  })
  @IsInt()
  @Min(1)
  numberOfGuests: number;

  @ApiProperty({
    example: 0,
    description: 'Number of children',
    default: 0
  })
  @IsInt()
  @Min(0)
  numberOfChildren: number = 0;

  @ApiProperty({
    example: '3 Months',
    description: 'Stay plan'
  })
  @IsString()
  stayPlan: string;

  @ApiProperty({
    example: ['package-uuid-1', 'package-uuid-2'],
    description: 'Package IDs to include in booking',
    required: false,
    type: [String]
  })
  @IsArray()
  @IsOptional()
  packageIds?: string[];

  @ApiProperty({
    example: 'Please provide extra towels',
    description: 'Special requests',
    required: false
  })
  @IsString()
  @IsOptional()
  specialRequests?: string;
}