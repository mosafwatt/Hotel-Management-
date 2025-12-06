import { ApiProperty } from "@nestjs/swagger";

export class BuildingResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  priceSar: number;

  @ApiProperty()
  priceUsd: number;

  @ApiProperty()
  currencySar: string;

  @ApiProperty()
  currencyUSD: string;

  @ApiProperty()
  image: string;

  @ApiProperty()
  badge: string;

  @ApiProperty()
  offerKind: string;

  @ApiProperty()
  packages: string;

  @ApiProperty()
  buildingType: string;

  @ApiProperty()
  totalRooms: number;

  @ApiProperty()
  availableRooms: number;

  constructor(
    id: string,
    description: string,
    priceSar: number,
    priceUsd: number,
    currencySar: string,
    currencyUSD: string,
    image: string,
    badge: string,
    offerKind: string,
    packages: string,
    buildingType: string,
    totalRooms: number,
    availableRooms: number,
  ) {
    this.id = id;
    this.description = description;
    this.priceSar = priceSar;
    this.priceUsd = priceUsd;
    this.currencySar = currencySar;
    this.currencyUSD = currencyUSD;
    this.image = image;
    this.badge = badge;
    this.offerKind = offerKind;
    this.packages = packages;
    this.buildingType = buildingType;
    this.totalRooms = totalRooms;
    this.availableRooms = availableRooms;
  }
}