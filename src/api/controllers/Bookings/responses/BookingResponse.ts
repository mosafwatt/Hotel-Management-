import { ApiProperty } from '@nestjs/swagger';

export class BookingRoomItemResponse {
  @ApiProperty({ example: 'room-uuid' })
  roomId: string;

  @ApiProperty({ example: 'Deluxe Room' })
  roomName: string;

  @ApiProperty({ example: 'غرفة ديلوكس' })
  roomNameAr: string;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ example: 500.00 })
  pricePerMonth: number;

  @ApiProperty({ example: 1500.00 })
  total: number;

  @ApiProperty({ example: 'https://example.com/room.jpg' })
  image: string;
}

export class BookingPackageItemResponse {
  @ApiProperty({ example: 'package-uuid' })
  packageId: string;

  @ApiProperty({ example: 'Monthly Package' })
  packageName: string;

  @ApiProperty({ example: 'الحزمة الشهرية' })
  packageNameAr: string;

  @ApiProperty({ example: 'Comfort, Your home away Room, Wifi, Food And Relaxation' })
  description: string;

  @ApiProperty({ example: 'راحة، منزلك بعيدًا عن الغرفة، واي فاي، طعام واسترخاء' })
  descriptionAr: string;

  @ApiProperty({ example: 1 })
  quantity: number;

  @ApiProperty({ example: 200.00 })
  price: number;

  @ApiProperty({ example: 200.00 })
  total: number;

  @ApiProperty({ example: 'https://example.com/package.jpg' })
  image: string;
}

export class BookingResponse {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'BK-1701523200000-ABC123' })
  bookingReference: string;

  @ApiProperty({ example: 'John Doe' })
  customerName: string;

  @ApiProperty({ example: '2024-12-01' })
  checkInDate: string;

  @ApiProperty({ example: '2025-03-01' })
  checkOutDate: string;

  @ApiProperty({ example: 3 })
  numberOfMonths: number;

  @ApiProperty({ example: 2 })
  numberOfGuests: number;

  @ApiProperty({ example: 0 })
  numberOfChildren: number;

  @ApiProperty({ example: 'pending', enum: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] })
  status: string;

  @ApiProperty({ example: 1700.00 })
  totalAmount: number;

  @ApiProperty({ example: 'SAR', enum: ['SAR', 'USD'] })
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

  @ApiProperty({ example: 1500.00 })
  subtotal: number;

  @ApiProperty({ example: 225.00 })
  vat: number;

  constructor(
    id: string,
    bookingReference: string,
    customerName: string,
    checkInDate: string,
    checkOutDate: string,
    numberOfMonths: number,
    numberOfGuests: number,
    numberOfChildren: number,
    status: string,
    totalAmount: number,
    currency: string,
    specialRequests: string,
    createdAt: Date,
    updatedAt: Date,
    rooms: BookingRoomItemResponse[],
    packages: BookingPackageItemResponse[],
    subtotal: number,
    vat: number
  ) {
    this.id = id;
    this.bookingReference = bookingReference;
    this.customerName = customerName;
    this.checkInDate = checkInDate;
    this.checkOutDate = checkOutDate;
    this.numberOfMonths = numberOfMonths;
    this.numberOfGuests = numberOfGuests;
    this.numberOfChildren = numberOfChildren;
    this.status = status;
    this.totalAmount = totalAmount;
    this.currency = currency;
    this.specialRequests = specialRequests;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
    this.rooms = rooms;
    this.packages = packages;
    this.subtotal = subtotal;
    this.vat = vat;
  }
}

export class BookingsListResponse {
  @ApiProperty({ type: [BookingResponse] })
  bookings: BookingResponse[];

  @ApiProperty({ example: 5 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 1 })
  totalPages: number;

  constructor(
    bookings: BookingResponse[],
    total: number,
    page: number,
    limit: number,
    totalPages: number
  ) {
    this.bookings = bookings;
    this.total = total;
    this.page = page;
    this.limit = limit;
    this.totalPages = totalPages;
  }
}