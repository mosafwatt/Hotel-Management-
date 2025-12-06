import { ApiProperty } from '@nestjs/swagger';

export class SuccessMessageResponse {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Operation completed successfully' })
  message: string;

  @ApiProperty({
    example: {},
    required: false,
    nullable: true
  })
  data?: any;
}