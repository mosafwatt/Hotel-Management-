import { ApiProperty } from "@nestjs/swagger";

export class BuildingResponse{
    @ApiProperty()
    id: string;

    @ApiProperty()
    descriptionEn: string;

    @ApiProperty()
    descriptionAr: string;

    @ApiProperty()
    priceSar: number;

    @ApiProperty()
    priceUsd: number;

    @ApiProperty()
    currencySarAr: string;

    @ApiProperty()
    currencySarEn: string;

    @ApiProperty()
    currencyUSDAr: string;

    @ApiProperty()
    currencyUSDEn: string;

    @ApiProperty()
    image: string;

    @ApiProperty()
    badge: string;

    @ApiProperty()
    offerKindAr: string;

    @ApiProperty()
    offerKindEn: string;

    @ApiProperty()
    packagesEn: string;

    @ApiProperty()
    packagesAr: string;

    @ApiProperty()
    buildingType: string;

    @ApiProperty()
    totalRooms: number;

    @ApiProperty()
    availableRooms: number;

    constructor(
    id: string,
    descriptionEn: string,
    descriptionAr: string,
    priceSar: number,
    priceUsd: number,
    currencySarAr: string,
    currencySarEn: string,
    currencyUSDAr: string,
    currencyUSDEn: string,
    image: string,
    badge: string,
    offerKindEn: string,
    offerKindAr: string,
    packagesEn: string,
    packagesAr: string,
    buildingType: string,
    totalRooms: number,
    availableRooms: number,
  ) {
    this.id = id;
    this.descriptionEn = descriptionEn;
    this.descriptionAr = descriptionAr;
    this.priceSar = priceSar;
    this.priceUsd = priceUsd;
    this.currencySarAr = currencySarAr;
    this.currencySarEn = currencySarEn;
    this.currencyUSDAr = currencyUSDAr;
    this.currencyUSDEn = currencyUSDEn;
    this.image = image;
    this.badge = badge;
    this.offerKindEn = offerKindEn;
    this.offerKindAr = offerKindAr;
    this.packagesEn = packagesEn;
    this.packagesAr = packagesAr;
    this.buildingType = buildingType;
    this.totalRooms = totalRooms;
    this.availableRooms = availableRooms;
  }

}