import { ApiProperty } from '@nestjs/swagger';

export class AuthTokens {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  refreshToken: string;
}

export class UserData {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'John Doe' })
  fullName: string;

  @ApiProperty({ example: '+201019583225' })
  mobileNumber: string;

  @ApiProperty({ example: 'john@example.com' })
  email: string;

  @ApiProperty({example: 'https://example.com/images/profile.jpg' })
  profileImage: string;
}

export class AuthResponse {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Login successful' })
  message: string;

  @ApiProperty({ type: AuthTokens })
  tokens: AuthTokens;

  @ApiProperty({ type: UserData })
  user: UserData;

  constructor(
    message: string,
    accessToken: string,
    refreshToken: string,
    userId: string,
    fullName: string,
    mobileNumber: string,
    email: string,
    profileImage: string = null,
  ) {
    this.success = true;
    this.message = message;
    this.tokens = {
      accessToken,
      refreshToken,
    };
    this.user = {
      id: userId,
      fullName,
      mobileNumber,
      email,
      profileImage: profileImage || this.getDefaultProfileImage(),
    };
  }

  private getDefaultProfileImage(): string {
    return 'https://swipebay-media.fra1.digitaloceanspaces.com/general/66955377-2712-4d07-89a5-e8b9206621f9.png'
  }
}


export class RefreshTokenResponse {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Token refreshed successfully' })
  message: string;

  @ApiProperty({ type: AuthTokens })
  tokens: AuthTokens;

  @ApiProperty({ type: UserData, required: false })
  user?: UserData;

   constructor(
    accessToken: string,
    refreshToken: string,
    user?: UserData
  ) {
    this.success = true;
    this.message = 'Token refreshed successfully';
    this.tokens = {
      accessToken,
      refreshToken,
    };
    if (user) {
      this.user = {
        ...user,
        profileImage: user.profileImage
      };
    }
  }
}