// In your responses/RoomResponse.ts file
import { ApiProperty } from '@nestjs/swagger';

export class RoomResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  buildingType: string;

  @ApiProperty()
  roomType: string;

  @ApiProperty()
  bedType: string;

  @ApiProperty()
  maxGuests: number;

  @ApiProperty()
  roomCount: number;

  @ApiProperty()
  isAvailable: boolean;

  @ApiProperty()
  season: string;

  @ApiProperty()
  price: number;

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
    buildingType: string,
    roomType: string,
    bedType: string,
    maxGuests: number,
    roomCount: number,
    isAvailable: boolean,
    season: string,
    price: number,
    currency: string,
    mainImage: string,
    showScreen: boolean,
    showDosh: boolean,
    showWifi: boolean,
  ) {
    this.id = id;
    this.name = name;
    this.buildingType = buildingType;
    this.roomType = roomType;
    this.bedType = bedType; // Initialize this field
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