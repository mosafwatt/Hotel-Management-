import { ApiProperty } from '@nestjs/swagger';

class PersonalDetails {
  @ApiProperty({ example: 'Mohamed Ali' })
  full_name: string;

  @ApiProperty({
    example: 'male',
    enum: ['male', 'female'],
    nullable: true
  })
  gender: string;

  @ApiProperty({
    example: '1994-03-12',
    nullable: true
  })
  date_of_birth: string;

  @ApiProperty({
    example: 'Egyptian',
    nullable: true
  })
  nationality: string;

  @ApiProperty({
    example: 'A12345678',
    nullable: true
  })
  passport_number: string;

  @ApiProperty({ example: '+201230455465' })
  contact_number: string;

  @ApiProperty({ example: 'ahmedhamdy@gmail.com' })
  email_address: string;

  @ApiProperty({
    example: 'https://cdn.example.com/u1.png',
    nullable: true
  })
  profile_image: string;

  @ApiProperty({
    example: '+201112223334',
    nullable: true
  })
  secondary_contact_number: string;

  @ApiProperty({
    example: 'secondary.email@gmail.com',
    nullable: true
  })
  secondary_email: string;
}

class SystemMetadata {
  @ApiProperty({ example: '2024-04-02T10:30:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-04-02T10:30:00.000Z' })
  updatedAt: Date;

  @ApiProperty({
    example: 'active',
    enum: ['active', 'inactive']
  })
  profileStatus: 'active' | 'inactive';
}

export class PersonalDetailsResponse {
  @ApiProperty()
  personal_details: PersonalDetails;

  @ApiProperty()
  system_metadata: SystemMetadata;
}