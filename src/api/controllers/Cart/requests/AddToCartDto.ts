import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID, IsInt, Min } from 'class-validator';

export class AddToCartDto {
  @ApiProperty({
    example: 'room',
    enum: ['room', 'package']
  })
  @IsEnum(['room', 'package'])
  itemType: 'room' | 'package';

  @ApiProperty({
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'ID of room or package'
  })
  @IsUUID()
  itemId: string;

  @ApiProperty({
    example: 1,
    minimum: 1,
    default: 1
  })
  @IsInt()
  @Min(1)
  quantity: number = 1;
}