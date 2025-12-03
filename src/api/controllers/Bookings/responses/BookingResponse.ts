import { ApiProperty } from '@nestjs/swagger';

export class BookingRoomItemResponse {
  @ApiProperty({ example: 'room-uuid' })
  roomId: string;

  @ApiProperty({ example: 'Deluxe Room' })
  roomName: string;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ example: 500.00 })
  pricePerMonth: number;

  @ApiProperty({ example: 1500.00 })
  total: number;
}

export class BookingPackageItemResponse {
  @ApiProperty({ example: 'package-uuid' })
  packageId: string;

  @ApiProperty({ example: 'Monthly Package' })
  packageName: string;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ example: 200.00 })
  price: number;

  @ApiProperty({ example: 200.00 })
  total: number;
}

export class BookingResponse {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'BK-1701523200000-ABC123' })
  bookingReference: string;

  @ApiProperty({ example: 'John Doe' })
  customerName: string;

  @ApiProperty({ example: '2024-12-01' })
  checkinMonth: Date;

  @ApiProperty({ example: '2025-03-01' })
  checkoutMonth: Date;

  @ApiProperty({ example: 3 })
  numberOfMonths: number;

  @ApiProperty({ example: 2 })
  numberOfGuests: number;

  @ApiProperty({ example: 'pending', enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] })
  status: string;

  @ApiProperty({ example: 1700.00 })
  totalAmount: number;

  @ApiProperty({ example: 'SAR' })
  currency: string;

  @ApiProperty({ example: 'Late checkout requested', nullable: true })
  specialRequests?: string;

  @ApiProperty({ example: '2024-12-02T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-12-02T10:00:00.000Z' })
  updatedAt: Date;

  @ApiProperty({ type: [BookingRoomItemResponse] })
  rooms: BookingRoomItemResponse[];

  @ApiProperty({ type: [BookingPackageItemResponse] })
  packages: BookingPackageItemResponse[];

  constructor(
    id: string,
    bookingReference: string,
    customerName: string,
    checkinMonth: Date,
    checkoutMonth: Date,
    numberOfMonths: number,
    numberOfGuests: number,
    status: string,
    totalAmount: number,
    currency: string,
    specialRequests: string,
    createdAt: Date,
    updatedAt: Date,
    rooms: BookingRoomItemResponse[],
    packages: BookingPackageItemResponse[]
  ) {
    this.id = id;
    this.bookingReference = bookingReference;
    this.customerName = customerName;
    this.checkinMonth = checkinMonth;
    this.checkoutMonth = checkoutMonth;
    this.numberOfMonths = numberOfMonths;
    this.numberOfGuests = numberOfGuests;
    this.status = status;
    this.totalAmount = totalAmount;
    this.currency = currency;
    this.specialRequests = specialRequests;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.rooms = rooms;
    this.packages = packages;
  }
}