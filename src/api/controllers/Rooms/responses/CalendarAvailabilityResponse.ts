import { ApiProperty } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

export class RoomMonthResponse {
  @ApiProperty({ example: '64b331da-2de4-413d-9c38-8e3f125f46fc' })
  id: string;

  @ApiProperty({ example: 'Deluxe Room' })
  name: string;

  @ApiProperty({ example: 'غرفة ديلوكس' })
  nameAr: string;

  @ApiProperty({ example: 'deluxe' })
  roomType: string;

  @ApiProperty({ example: 'queen_bed' })
  bedType: string;

  @ApiProperty({ example: 2 })
  maxGuests: number;

  @ApiProperty({ example: 1 })
  roomCount: number;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ example: 'medium' })
  season: string;

  @ApiProperty({
    example: { sar: 500, usd: 133 }
  })
  price: {
    sar: number;
    usd: number;
  };

  @ApiProperty({ example: 'SAR' })
  currency: string;

  @ApiProperty({ example: 'https://example.com/image.jpg' })
  mainImage: string;

  @ApiProperty({
    example: ['wifi', 'food', 'roomService'],
    isArray: true
  })
  facilities: string[];

  @ApiProperty({ example: 5 })
  rating: number;

  constructor(
    id: string,
    name: string,
    nameAr: string,
    roomType: string,
    bedType: string,
    maxGuests: number,
    roomCount: number,
    isAvailable: boolean,
    season: string,
    price: { sar: number; usd: number },
    currency: string,
    mainImage: string,
    facilities: string[],
    rating: number = 5
  ) {
    this.id = id;
    this.name = name;
    this.nameAr = nameAr;
    this.roomType = roomType;
    this.bedType = bedType;
    this.maxGuests = maxGuests;
    this.roomCount = roomCount;
    this.isAvailable = isAvailable;
    this.season = season;
    this.price = price;
    this.currency = currency;
    this.mainImage = mainImage;
    this.facilities = facilities;
    this.rating = rating;
  }
}

export class MonthDataResponse {
  @ApiProperty({ example: '2025-02' })
  id: string;

  @ApiProperty({ example: 1 })
  monthIndex: number;

  @ApiProperty({ example: 'Feb' })
  label: string;

  @ApiProperty({ example: 2025 })
  year: number;

  @ApiProperty({ example: 3 })
  roomsCount: number;

  @ApiProperty({ type: [RoomMonthResponse] })
  rooms: RoomMonthResponse[];

  constructor(
    id: string,
    monthIndex: number,
    label: string,
    year: number,
    roomsCount: number,
    rooms: RoomMonthResponse[]
  ) {
    this.id = id;
    this.monthIndex = monthIndex;
    this.label = label;
    this.year = year;
    this.roomsCount = roomsCount;
    this.rooms = rooms;
  }
}

export class CalendarAvailabilityResponse {
  @ApiProperty({ example: 'el_souq' })
  building: string;

  @ApiProperty({ type: [MonthDataResponse] })
  @IsOptional()
  months: MonthDataResponse[];

  @ApiProperty({ example: ['facility-1-uuid', 'facility-2-uuid'] })
  appliedFilters: {
    facilities: string[];
  };

  constructor(
    building: string,
    months: MonthDataResponse[],
    appliedFilters: { facilities: string[] }
  ) {
    this.building = building;
    this.months = months;
    this.appliedFilters = appliedFilters;
  }
}