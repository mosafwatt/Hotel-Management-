import { ApiProperty } from '@nestjs/swagger';

export class RoomResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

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
    pricePerNight: number,
    currency: string,
    mainImage: string,
    showScreen: boolean,
    showDosh: boolean,
    showWifi: boolean,
  ) {
    this.id = id;
    this.name = name;
    this.pricePerNight = pricePerNight;
    this.currency = currency;
    this.mainImage = mainImage;
    this.showScreen = showScreen;
    this.showDosh = showDosh;
    this.showWifi = showWifi;
  }
}