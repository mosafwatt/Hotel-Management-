import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateAdditionalNotesDto {
  @ApiProperty({ required: false, example: 'Late Checkout' })
  @IsOptional()
  @IsString()
  special_requests?: string;

  @ApiProperty({
    required: false,
    example: 'Gold',
    enum: ['', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'High Profile']
  })
  @IsOptional()
  @IsString()
  vip_status?: string;

  @ApiProperty({ required: false, example: '54367' })
  @IsOptional()
  @IsString()
  loyalty_program_id?: string;
}