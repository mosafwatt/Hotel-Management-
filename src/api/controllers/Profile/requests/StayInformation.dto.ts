import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsNumber, IsDateString } from 'class-validator';

export class UpdateStayInformationDto {
  @ApiProperty({ required: false, example: '2024-04-12' })
  @IsOptional()
  @IsDateString()
  check_in_date?: string;

  @ApiProperty({ required: false, example: '2024-04-16' })
  @IsOptional()
  @IsDateString()
  check_out_date?: string;

  @ApiProperty({ required: false, example: 3, description: 'Total number of guests' })
  @IsOptional()
  @IsNumber()
  number_of_guests?: number;

    @ApiProperty({ required: false, example: 3, description: 'Total number of nights' })
  @IsOptional()
  @IsNumber()
  number_of_nights?: number;

  // @ApiProperty({ required: false, example: 'business_trip' })
  // @IsOptional()
  // stay_purpose?: string;

  // @ApiProperty({ required: false, example: 'monthly' })
  // @IsOptional()
  // stay_frequency?: string;
}