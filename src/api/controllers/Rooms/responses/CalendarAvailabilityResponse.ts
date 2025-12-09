import { ApiProperty } from '@nestjs/swagger';

export class AvailableRoomResponse {
  @ApiProperty({ example: 'room-uuid' })
  id: string;

  @ApiProperty({ example: 'Special Room (Men\'s Section)' })
  name: string;

  @ApiProperty({ example: 'غرفة خاصة (قسم الرجال)' })
  nameAr: string;

  @ApiProperty({ example: 'single' })
  roomType: string;

  @ApiProperty({ example: 'queen_bed' })
  bedType: string;

  @ApiProperty({ example: 2 })
  maxGuests: number;

  @ApiProperty({ example: 3000 })
  price: number;

  @ApiProperty({ example: 'SAR' })
  currency: string;

  @ApiProperty({ example: 'https://example.com/image.jpg' })
  image: string;

  @ApiProperty({
    type: [Object],
    example: [{ id: 'facility-1', name: 'WiFi', nameAr: 'واي فاي' }]
  })
  facilities: Array<{ id: string; name: string; nameAr: string }>;

  @ApiProperty({ example: 5 })
  rating: number;

  constructor(
    id: string,
    name: string,
    nameAr: string,
    roomType: string,
    bedType: string,
    maxGuests: number,
    price: number,
    currency: string,
    image: string,
    facilities: Array<{ id: string; name: string; nameAr: string }>,
    rating: number = 5
  ) {
    this.id = id;
    this.name = name;
    this.nameAr = nameAr;
    this.roomType = roomType;
    this.bedType = bedType;
    this.maxGuests = maxGuests;
    this.price = price;
    this.currency = currency;
    this.image = image;
    this.facilities = facilities;
    this.rating = rating;
  }
}

export class CalendarAvailabilityResponse {
  @ApiProperty({ example: 'el_souq' })
  building: string;

  @ApiProperty({ example: ['2025-01', '2025-02', '2025-03'] })
  selectedMonths: string[];

  @ApiProperty({ example: 12 })
  totalRooms: number;

  @ApiProperty({ example: 8 })
  availableRoomsCount: number;

  @ApiProperty({ type: [AvailableRoomResponse] })
  availableRooms: AvailableRoomResponse[];

  @ApiProperty({ example: 67 })
  availabilityPercentage: number;

  @ApiProperty({
    type: Object,
    example: {
      isSingleMonth: false,
      totalMonths: 3,
      startMonth: '2025-01',
      endMonth: '2025-03'
    }
  })
  periodInfo: {
    isSingleMonth: boolean;
    totalMonths: number;
    startMonth: string;
    endMonth: string;
  };

  @ApiProperty({ example: ['facility-1-uuid', 'facility-2-uuid'] })
  appliedFilters: {
    facilities: string[];
  };

  constructor(
    building: string,
    selectedMonths: string[],
    totalRooms: number,
    availableRoomsCount: number,
    availableRooms: AvailableRoomResponse[],
    availabilityPercentage: number,
    periodInfo: {
      isSingleMonth: boolean;
      totalMonths: number;
      startMonth: string;
      endMonth: string;
    },
    appliedFilters: {
      facilities: string[];
    }
  ) {
    this.building = building;
    this.selectedMonths = selectedMonths;
    this.totalRooms = totalRooms;
    this.availableRoomsCount = availableRoomsCount;
    this.availableRooms = availableRooms;
    this.availabilityPercentage = availabilityPercentage;
    this.periodInfo = periodInfo;
    this.appliedFilters = appliedFilters;
  }
}