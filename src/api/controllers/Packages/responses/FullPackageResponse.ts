import { ApiProperty } from '@nestjs/swagger';

export class FullPackageResponse {
  @ApiProperty({ example: '64b331da-2de4-413d-9c38-8e3f125f46fc' })
  id: string;

  @ApiProperty({ example: 'Deluxe Package with Breakfast' })
  descriptionEn: string;

  @ApiProperty({ example: 'الباقة الفاخرة مع الإفطار' })
  descriptionAr: string;

  @ApiProperty({ example: 1500 })
  priceSAR: number;

  @ApiProperty({ example: 400 })
  priceUSD: number;

  @ApiProperty({ example: 'SAR' })
  currencySAREn: string;

  @ApiProperty({ example: 'ر.س' })
  currencySARAr: string;

  @ApiProperty({ example: 'USD' })
  currencyUSDEn: string;

  @ApiProperty({ example: 'دولار' })
  currencyUSDAr: string;

  @ApiProperty({ example: 'https://example.com/package-image.jpg' })
  image: string;

  @ApiProperty({ example: 'BEST_VALUE' })
  badge: string;

  @ApiProperty({ example: 'Special Offer' })
  offerKindEn: string;

  @ApiProperty({ example: 'عرض خاص' })
  offerKindAr: string;

  @ApiProperty({ example: 'Deluxe, Breakfast, Spa Access' })
  packagesEn: string;

  @ApiProperty({ example: 'فاخرة، إفطار، دخول السبا' })
  packagesAr: string;

  @ApiProperty({ example: 'queen_bed' })
  bedType: string;

  constructor(
    id: string,
    descriptionEn: string,
    descriptionAr: string,
    priceSAR: number,
    priceUSD: number,
    currencySAREn: string,
    currencySARAr: string,
    currencyUSDEn: string,
    currencyUSDAr: string,
    image: string,
    badge: string,
    offerKindEn: string,
    offerKindAr: string,
    packagesEn: string,
    packagesAr: string,
    bedType: string,
  ) {
    this.id = id;
    this.descriptionEn = descriptionEn;
    this.descriptionAr = descriptionAr;
    this.priceSAR = priceSAR;
    this.priceUSD = priceUSD;
    this.currencySAREn = currencySAREn;
    this.currencySARAr = currencySARAr;
    this.currencyUSDEn = currencyUSDEn;
    this.currencyUSDAr = currencyUSDAr;
    this.image = image;
    this.badge = badge;
    this.offerKindEn = offerKindEn;
    this.offerKindAr = offerKindAr;
    this.packagesEn = packagesEn;
    this.packagesAr = packagesAr;
    this.bedType = bedType;
  }
}