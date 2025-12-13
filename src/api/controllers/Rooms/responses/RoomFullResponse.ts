import { ApiProperty } from '@nestjs/swagger';
import { RoomMonthCalendarItem } from './RoomMonthCalendarResponse';

export class RoomDetails {
  @ApiProperty({ example: '64b331da-2de4-413d-9c38-8e3f125f46fc' })
  id: string;

  @ApiProperty({ example: 'Deluxe Room' })
  name: string;

  @ApiProperty({ example: 'el_souq' })
  buildingType: string;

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

  @ApiProperty({ example: '500 ر.س' })
  price: string;

  @ApiProperty({ example: 'ر.س' })
  currency: string;

  @ApiProperty({ example: 'https://example.com/image.jpg' })
  mainImage: string;

  @ApiProperty({ example: true })
  showScreen: boolean;

  @ApiProperty({ example: false })
  showDosh: boolean;

  @ApiProperty({ example: true })
  showWifi: boolean;

  constructor(
    id: string,
    name: string,
    buildingType: string,
    roomType: string,
    bedType: string,
    maxGuests: number,
    roomCount: number,
    isAvailable: boolean,
    season: string,
    price: string,
    currency: string,
    mainImage: string,
    showScreen: boolean,
    showDosh: boolean,
    showWifi: boolean
  ) {
    this.id = id;
    this.name = name;
    this.buildingType = buildingType;
    this.roomType = roomType;
    this.bedType = bedType;
    this.maxGuests = maxGuests;
    this.roomCount = roomCount;
    this.isAvailable = isAvailable;
    this.season = season;
    this.price = price;
    this.currency = currency;
    this.mainImage = mainImage;
    this.showScreen = showScreen;
    this.showDosh = showDosh;
    this.showWifi = showWifi;
  }
}

export class RoomWithCalendarResponse {
  @ApiProperty({ type: RoomDetails })
  room: RoomDetails;

  @ApiProperty({ type: [RoomMonthCalendarItem] })
  calendar: RoomMonthCalendarItem[];

  constructor(room: RoomDetails, calendar: RoomMonthCalendarItem[]) {
    this.room = room;
    this.calendar = calendar;
  }
}