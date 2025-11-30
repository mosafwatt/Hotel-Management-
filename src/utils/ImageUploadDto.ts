import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Validate,IsArray} from 'class-validator';

export class Base64ImageDto {
  @ApiProperty({
    description: 'Base64 encoded image string OR file upload',
    type: 'string',
    format: 'binary',
    example: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAA...'
  })
  @IsString()
  @IsOptional()
  @Validate((value: string) => {
    if (!value) return true; // Allow empty for optional
    if (!value.startsWith('data:image/') || !value.includes('base64,')) {
      return false;
    }
    return true;
  }, {
    message: 'Invalid base64 image format. Must start with data:image/ and contain base64 data'
  })
  image?: string;
}

export class MultipleBase64ImagesDto {
  @ApiProperty({
    description: 'Array of base64 encoded image strings',
    type: [String],
    example: [
      'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAA...',
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    ]
  })
  @IsArray()
  @Validate((values: string[]) => {
    return values.every(value =>
      value.startsWith('data:image/') && value.includes('base64,')
    );
  }, {
    message: 'All images must be valid base64 image strings'
  })
  images: string[];
}