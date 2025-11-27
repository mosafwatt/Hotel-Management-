import { ApiProperty } from '@nestjs/swagger';

export class RoomResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  building: string;

  @ApiProperty()
  roomType: string;

  @ApiProperty()
  maxGuests: number;

  @ApiProperty()
  roomCount: number;

  @ApiProperty()
  isAvailable: boolean;

  @ApiProperty()
  season: string;

  @ApiProperty()
  pricePerNight: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  mainImage: string;

  @ApiProperty()
  showScreen: boolean;

  @ApiProperty()
  showDosh: boolean;

  @ApiProperty()
  showWifi: boolean;

  constructor(
    id: string,
    name: string,
    building: string,
    roomType: string,
    maxGuests: number,
    roomCount: number,
    isAvailable: boolean,
    season: string,
    pricePerNight: number,
    currency: string,
    mainImage: string,
    showScreen: boolean,
    showDosh: boolean,
    showWifi: boolean,
  ) {
    this.id = id;
    this.name = name;
    this.building = building;
    this.roomType = roomType;
    this.roomCount = roomCount;
    this.isAvailable = isAvailable;
    this.maxGuests = maxGuests;
    this.season = season;
    this.pricePerNight = pricePerNight;
    this.currency = currency;
    this.mainImage = mainImage;
    this.showScreen = showScreen;
    this.showDosh = showDosh;
    this.showWifi = showWifi;
  }
}