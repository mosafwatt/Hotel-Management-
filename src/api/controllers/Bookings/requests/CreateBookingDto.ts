import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsDateString, IsOptional, IsArray, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class BookingRoomItemDto {
  @ApiProperty({ example: 'room-uuid' })
  @IsString()
  roomId: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;

}

export class BookingPackageItemDto {
  
  @ApiProperty({ example: 'package-uuid' })
  @IsString()
  packageId: string;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  quantity: number;
}

export class CreateBookingDto {
  @ApiProperty({ example: '2024-12-01' })
  @IsDateString()
  checkinMonth: string;

  @ApiProperty({ example: '2025-03-01' })
  @IsDateString()
  checkoutMonth: string;

  @ApiProperty({ example: 2 })
  @IsNumber()
  @Min(1)
  numberOfGuests: number;

  @ApiProperty({ type: [BookingRoomItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BookingRoomItemDto)
  rooms: BookingRoomItemDto[];

  @ApiProperty({ type: [BookingPackageItemDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BookingPackageItemDto)
  packages?: BookingPackageItemDto[];

  @ApiProperty({ example: 'Special requests here', required: false })
  @IsOptional()
  @IsString()
  specialRequests?: string;
}