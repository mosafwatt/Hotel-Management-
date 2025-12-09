import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsNumber, Min, Max } from 'class-validator';

export class RoomMonthlyAvailabilityDto {
  @ApiProperty({
    example: 'room-uuid',
    description: 'Room ID'
  })
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @ApiProperty({
    example: 2025,
    description: 'Year to check availability for'
  })
  @IsNumber()
  @Min(2024)
  @Max(2027)
  @IsNotEmpty()
  year: number;
}

export class RoomAvailabilityCheckDto {
  @ApiProperty({
    example: 'room-uuid',
    description: 'Room ID'
  })
  @IsString()
  @IsNotEmpty()
  roomId: string;

  @ApiProperty({
    example: '2025-01,2025-02,2025-03',
    description: 'Comma-separated list of months to check'
  })
  @IsString()
  @IsNotEmpty()
  months: string;
}