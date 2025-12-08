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

    constructor(
    id: string,
    full_name: string,
    phone_number: string,
    image_url: string,
    profile_status: 'active' | 'inactive',
    email: string,
  ) {
    this.id = id;
    this.full_name = full_name;
    this.phone_number = phone_number;
    this.image_url = image_url
    this.profile_status = profile_status;
}
}

