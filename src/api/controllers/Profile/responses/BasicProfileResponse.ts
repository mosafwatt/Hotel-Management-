import { ApiProperty } from '@nestjs/swagger';

export class BasicProfileResponse {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id: string;

  @ApiProperty({ example: 'Mohamed Ali' })
  full_name: string;

  @ApiProperty({ example: '+20123435465' })
  phone_number: string;

  @ApiProperty({
    example: 'https://cdn.example.com/u1.png',
    nullable: true
  })
  image_url: string;

  @ApiProperty({ example: 'active', enum: ['active', 'inactive'] })
  profile_status: 'active' | 'inactive';
}