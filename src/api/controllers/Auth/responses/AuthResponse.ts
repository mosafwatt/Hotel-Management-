import { ApiProperty } from '@nestjs/swagger';

export class AuthTokens {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  refreshToken: string;
}

export class AuthResponse {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Login successful' })
  message: string;

  @ApiProperty({ type: AuthTokens })
  data: AuthTokens;

  constructor(message: string, accessToken: string, refreshToken: string) {
    this.success = true;
    this.message = message;
    this.data = {
      accessToken,
      refreshToken,
    };
  }
}

export class RefreshTokenResponse {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Token refreshed successfully' })
  message: string;

  @ApiProperty({ type: Object })
  data: {
    accessToken: string;
  };

  constructor(accessToken: string) {
    this.success = true;
    this.message = 'Token refreshed successfully';
    this.data = { accessToken };
  }
}