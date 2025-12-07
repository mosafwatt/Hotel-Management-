import { ApiProperty } from '@nestjs/swagger';

export class CartItemResponse {
  @ApiProperty({
    example: 'cart-item-uuid',
    description: 'Cart item ID'
  })
  id: string;

  @ApiProperty({
    example: 'room',
    enum: ['room', 'package']
  })
  type: 'room' | 'package';

  @ApiProperty({
    example: 12,
    description: 'Room or Package ID'
  })
  itemId: string;

  @ApiProperty({
    example: 'Special Room (Men’s Section)',
    description: 'Item title'
  })
  title: string;

  @ApiProperty({
    example: 'Your home away room, Wifi, Food And Relaxation',
    description: 'Description (for packages)',
    required: false
  })
  description?: string;

  @ApiProperty({
    example: 3000,
    description: 'Price in SAR'
  })
  price: number;

  @ApiProperty({
    example: 5,
    description: 'Rating (for rooms)',
    minimum: 1,
    maximum: 5,
    required: false
  })
  rating?: number;

  @ApiProperty({
    example: 'https://example.com/room.jpg',
    description: 'Image URL'
  })
  image: string;

  @ApiProperty({
    example: 1,
    description: 'Quantity',
    minimum: 1
  })
  quantity: number;

  @ApiProperty({
    example: 'SAR',
    enum: ['SAR', 'USD']
  })
  currency: string;
}

export class CartResponse {
  @ApiProperty({ type: [CartItemResponse] })
  items: CartItemResponse[];

  @ApiProperty({
    example: 9000,
    description: 'Subtotal in SAR'
  })
  subtotal: number;

  @ApiProperty({
    example: 1350,
    description: 'VAT amount in SAR'
  })
  vat: number;

  @ApiProperty({
    example: 10350,
    description: 'Total amount in SAR'
  })
  total: number;

  @ApiProperty({
    example: 2760,
    description: 'Total amount in USD',
    required: false
  })
  totalUsd?: number;
}