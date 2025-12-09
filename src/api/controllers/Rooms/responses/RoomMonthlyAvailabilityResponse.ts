import { ApiProperty } from '@nestjs/swagger';

export class RoomMonthlyAvailabilityItemResponse {
  @ApiProperty({ example: '2025-03' })
  month: string;

  @ApiProperty({ example: 'March' })
  monthName: string;

  @ApiProperty({ example: 'مارس' })
  monthNameAr: string;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: 1 })
  totalBookingsInMonth: number;

  @ApiProperty({ example: 1 })
  maxAllowedBookings: number;

  @ApiProperty({ example: false })
  fullyBooked: boolean;

  @ApiProperty({
    type: [Object],
    required: false,
    example: [{
      bookingId: 'booking-uuid',
      checkInDate: '2025-03-15T00:00:00.000Z',
      checkOutDate: '2025-04-02T00:00:00.000Z',
      status: 'confirmed'
    }]
  })
  bookingDetails?: Array<{
    bookingId: string;
    checkInDate: Date;
    checkOutDate: Date;
    status: string;
  }>;

  constructor(
    month: string,
    monthName: string,
    monthNameAr: string,
    isAvailable: boolean,
    totalBookingsInMonth: number,
    maxAllowedBookings: number,
    fullyBooked: boolean,
    bookingDetails?: Array<{
      bookingId: string;
      checkInDate: Date;
      checkOutDate: Date;
      status: string;
    }>
  ) {
    this.month = month;
    this.monthName = monthName;
    this.monthNameAr = monthNameAr;
    this.isAvailable = isAvailable;
    this.totalBookingsInMonth = totalBookingsInMonth;
    this.maxAllowedBookings = maxAllowedBookings;
    this.fullyBooked = fullyBooked;
    this.bookingDetails = bookingDetails;
  }
}

export class RoomMonthlyAvailabilityResponse {
  @ApiProperty({ example: 'room-uuid' })
  roomId: string;

  @ApiProperty({ example: 'Special Room (Men\'s Section)' })
  roomName: string;

  @ApiProperty({ example: 'غرفة خاصة (قسم الرجال)' })
  roomNameAr: string;

  @ApiProperty({ example: 'el_souq' })
  buildingType: string;

  @ApiProperty({ example: 2025 })
  year: number;

  @ApiProperty({ type: [RoomMonthlyAvailabilityItemResponse] })
  monthlyAvailability: RoomMonthlyAvailabilityItemResponse[];

  @ApiProperty({
    type: Object,
    example: {
      totalMonthsAvailable: 8,
      totalMonthsUnavailable: 4,
      isRoomActive: true,
      isRoomAvailable: true,
      nextAvailableMonth: '2025-04'
    }
  })
  summary: {
    totalMonthsAvailable: number;
    totalMonthsUnavailable: number;
    isRoomActive: boolean;
    isRoomAvailable: boolean;
    nextAvailableMonth?: string;
  };

  constructor(
    roomId: string,
    roomName: string,
    roomNameAr: string,
    buildingType: string,
    year: number,
    monthlyAvailability: RoomMonthlyAvailabilityItemResponse[],
    summary: {
      totalMonthsAvailable: number;
      totalMonthsUnavailable: number;
      isRoomActive: boolean;
      isRoomAvailable: boolean;
      nextAvailableMonth?: string;
    }
  ) {
    this.roomId = roomId;
    this.roomName = roomName;
    this.roomNameAr = roomNameAr;
    this.buildingType = buildingType;
    this.year = year;
    this.monthlyAvailability = monthlyAvailability;
    this.summary = summary;
  }
}

export class RoomAvailabilityCheckResponse {
  @ApiProperty({ example: 'room-uuid' })
  roomId: string;

  @ApiProperty({ example: 'Special Room' })
  roomName: string;

  @ApiProperty({ example: 'غرفة خاصة' })
  roomNameAr: string;

  @ApiProperty({ example: false })
  isAvailableForAllMonths: boolean;

  @ApiProperty({
    type: [Object],
    example: [{
      month: '2025-03',
      isAvailable: false,
      conflicts: [{
        bookingId: 'booking-uuid',
        checkInDate: '2025-03-15T00:00:00.000Z',
        checkOutDate: '2025-04-02T00:00:00.000Z',
        status: 'confirmed'
      }]
    }]
  })
  monthlyChecks: Array<{
    month: string;
    isAvailable: boolean;
    conflicts?: Array<{
      bookingId: string;
      checkInDate: Date;
      checkOutDate: Date;
      status: string;
    }>;
  }>;

  @ApiProperty({
    type: Object,
    required: false,
    example: {
      alternativeMonths: ['2025-04', '2025-05'],
      nextAvailableMonth: '2025-04'
    }
  })
  recommendations?: {
    alternativeMonths: string[];
    nextAvailableMonth?: string;
  };

  constructor(
    roomId: string,
    roomName: string,
    roomNameAr: string,
    isAvailableForAllMonths: boolean,
    monthlyChecks: Array<{
      month: string;
      isAvailable: boolean;
      conflicts?: Array<{
        bookingId: string;
        checkInDate: Date;
        checkOutDate: Date;
        status: string;
      }>;
    }>,
    recommendations?: {
      alternativeMonths: string[];
      nextAvailableMonth?: string;
    }
  ) {
    this.roomId = roomId;
    this.roomName = roomName;
    this.roomNameAr = roomNameAr;
    this.isAvailableForAllMonths = isAvailableForAllMonths;
    this.monthlyChecks = monthlyChecks;
    this.recommendations = recommendations;
  }
}