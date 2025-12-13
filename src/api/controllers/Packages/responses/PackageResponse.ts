import { ApiProperty } from '@nestjs/swagger';

export class PackageResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  price: number;

  @ApiProperty()
  currency: string;

  @ApiProperty()
  image: string;

  @ApiProperty()
  badge: string;

  @ApiProperty({ required: false })
  offerKind?: string;

  @ApiProperty({ required: false })
  packages?: string;

  @ApiProperty({ required: false })
  bedType?: string;

  constructor(
    id: string,
    description: string,
    price: number,
    currency: string,
    image: string,
    badge: string,
    offerKind?: string,
    packages?: string,
    bedType?: string,
  ) {
    this.id = id;
    this.description = description;
    this.price = price;
    this.currency = currency;
    this.image = image;
    this.badge = badge;
    this.offerKind = offerKind;
    this.packages = packages;
    this.bedType = bedType;
  }
}