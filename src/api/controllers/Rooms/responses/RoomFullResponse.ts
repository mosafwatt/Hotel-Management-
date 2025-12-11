import { ApiProperty } from '@nestjs/swagger';

export class RoomFullResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  nameEn: string;

  @ApiProperty()
  nameAr: string;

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
  priceSar: number;

  @ApiProperty()
  priceUsd: number;

  @ApiProperty()
  currencySarEn: string;

  @ApiProperty()
  currencySarAr: string;

  @ApiProperty()
  currencyUsdEn: string;

  @ApiProperty()
  currencyUsdAr: string;

  @ApiProperty()
  mainImage: string;

  @ApiProperty()
  showScreen: boolean;

  @ApiProperty()
  showDosh: boolean;

  @ApiProperty()
  showWifi: boolean;

  @ApiProperty()
  facilities: any[];  // Add if you want to include facilities

  constructor(room: any) {
    this.id = room.id;
    this.nameEn = room.nameEn;
    this.nameAr = room.nameAr;
    this.buildingType = room.buildingType;
    this.roomType = room.roomType;
    this.bedType = room.bedType;
    this.maxGuests = room.maxGuests;
    this.roomCount = room.roomCount;
    this.isAvailable = room.isAvailable;
    this.season = room.season;
    this.priceSar = room.priceSar;
    this.priceUsd = room.priceUsd;
    this.currencySarEn = room.currencySarEn;
    this.currencySarAr = room.currencySarAr;
    this.currencyUsdEn = room.currencyUSDEn;
    this.currencyUsdAr = room.currencyUSDAr;
    this.mainImage = room.mainImage;
    this.showScreen = room.showScreen;
    this.showDosh = room.showDosh;
    this.showWifi = room.showWifi;
    this.facilities = room.facilities || [];
  }
}