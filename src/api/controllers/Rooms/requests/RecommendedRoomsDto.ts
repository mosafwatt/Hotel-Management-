import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class RecommendedRoomsDto {
  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Room ID to get recommendations for (optional)',
    required: false
  })
  @IsString()
  @IsOptional()
  roomId?: string;

  @ApiProperty({
    example: 4,
    description: 'Number of recommendations to return',
    required: false
  })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  limit?: number;

  @ApiProperty({
    example: 'el_souq',
    description: 'Filter by building (optional)',
    required: false
  })
  @IsString()
  @IsOptional()
  building?: string;

  @ApiProperty({
    example: 'twin',
    description: 'Filter by room type (optional)',
    required: false
  })
  @IsString()
  @IsOptional()
  roomType?: string;
}