import {ApiProperty} from '@nestjs/swagger';

export class SuccessMessageResponse {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 'Operation completed successfully.' })
  message: string;

  @ApiProperty({ required: false })
  data?: any;

    constructor(message: string, data?: any) {
      this.success = true;
      this.message = message;
      if (data) {
        this.data = data;
      }
    }
}