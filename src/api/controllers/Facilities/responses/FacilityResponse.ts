import { ApiProperty } from '@nestjs/swagger';
import { StructuredFacilitiesDto } from '../responses/StructuredFacilitiesResponse';

export class FacilityItemDto {
  @ApiProperty({ example: 'soap' })
  id: string;

  @ApiProperty({ example: 'Soap' })
  title: string;

  @ApiProperty({ example: 'صابون', required: false })
  titleAr?: string;

  @ApiProperty({ example: 'Soap', required: false })
  titleEn?: string;

  @ApiProperty({ example: 120.00, required: false })
  priceSar?: number;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for this item (only for hygiene_toiletries and food_beverages)'
  })
  quantity?: number;

  constructor(
    id: string,
    title: string,
    titleAr?: string,
    titleEn?: string,
    priceSar?: number,
    quantity?: number
  ) {
    this.id = id;
    this.title = title;
    this.titleAr = titleAr;
    this.titleEn = titleEn;
    this.priceSar = priceSar;
    this.quantity = quantity;
  }
}

export class AmenitiesGroupDto {
  @ApiProperty({ type: [FacilityItemDto] })
  hygieneAndToiletries: FacilityItemDto[];

  @ApiProperty({ type: [FacilityItemDto] })
  foodAndBeverages: FacilityItemDto[];

  constructor(hygieneAndToiletries: FacilityItemDto[], foodAndBeverages: FacilityItemDto[]) {
    this.hygieneAndToiletries = hygieneAndToiletries;
    this.foodAndBeverages = foodAndBeverages;
  }
}

export class FacilityOptionResponse {
  @ApiProperty({ example: 'option-1' })
  id: string;

  @ApiProperty({ example: 'Option 1' })
  title: string;

  @ApiProperty({ example: 'الخيار 1' })
  titleAr: string;

  @ApiProperty({ example: 'Option 1' })
  titleEn: string;

  @ApiProperty({ example: 120.00, required: false })
  priceSar?: number;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for this option'
  })
  quantity?: number;

  @ApiProperty({ example: 'Description', required: false })
  description?: string;

  @ApiProperty({ example: 'وصف', required: false })
  descriptionAr?: string;

  @ApiProperty({ example: 'Description', required: false })
  descriptionEn?: string;

  constructor(
    id: string,
    title: string,
    titleAr: string,
    titleEn: string,
    priceSar?: number,
    quantity?: number,
    description?: string,
    descriptionAr?: string,
    descriptionEn?: string
  ) {
    this.id = id;
    this.title = title;
    this.titleAr = titleAr;
    this.titleEn = titleEn;
    this.priceSar = priceSar;
    this.quantity = quantity;
    this.description = description;
    this.descriptionAr = descriptionAr;
    this.descriptionEn = descriptionEn;
  }
}

export class SubItemResponse {
  @ApiProperty({ example: 'subitem-1' })
  id: string;

  @ApiProperty({ example: 'Sub Item 1' })
  title: string;

  @ApiProperty({ example: 'عنصر فرعي 1' })
  titleAr: string;

  @ApiProperty({ example: 'Sub Item 1' })
  titleEn: string;

  @ApiProperty({ example: 120.00, required: false })
  priceSar?: number;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for this sub-item'
  })
  quantity?: number;

  @ApiProperty({ example: 'quick', required: false })
  serviceType?: string;

  constructor(
    id: string,
    title: string,
    titleAr: string,
    titleEn: string,
    priceSar?: number,
    quantity?: number,
    serviceType?: string
  ) {
    this.id = id;
    this.title = title;
    this.titleAr = titleAr;
    this.titleEn = titleEn;
    this.priceSar = priceSar;
    this.quantity = quantity;
    this.serviceType = serviceType;
  }
}

export class FacilityItemResponse {
  @ApiProperty({ example: 'facility-uuid' })
  id: string;

  @ApiProperty({ example: 'Soap' })
  title: string;

  @ApiProperty({ example: 'صابون' })
  titleAr: string;

  @ApiProperty({ example: 'Soap' })
  titleEn: string;

  @ApiProperty({ enum: ['amenities', 'room_service', 'luggage_service', 'laundry_service', 'food_beverages', 'hygiene_toiletries'] })
  facilityType: string;

  @ApiProperty({ example: 'icon-soap', required: false })
  icon?: string;

  @ApiProperty({ example: '120.00 SAR', required: false })
  price?: string;

  @ApiProperty({
    example: 1,
    required: false,
    description: 'Quantity for the item (only for hygiene_toiletries and food_beverages)'
  })
  quantity?: number;

  @ApiProperty({ example: 'Description', required: false })
  description?: string;

  @ApiProperty({ example: 'وصف', required: false })
  descriptionAr?: string;

  @ApiProperty({ example: 'Description', required: false })
  descriptionEn?: string;

  @ApiProperty({ example: 'laundry_men', required: false })
  serviceCategory?: string;

  @ApiProperty({ example: 'quick', required: false })
  serviceType?: string;

  @ApiProperty({ type: [FacilityOptionResponse], required: false })
  options?: FacilityOptionResponse[];

  @ApiProperty({ type: [SubItemResponse], required: false })
  subItems?: SubItemResponse[];

  @ApiProperty({ example: 1 })
  orderIndex: number;

  constructor(
    id: string,
    title: string,
    titleAr: string,
    titleEn: string,
    facilityType: string,
    icon?: string,
    price?: string,
    quantity?: number,
    description?: string,
    descriptionAr?: string,
    descriptionEn?: string,
    serviceCategory?: string,
    serviceType?: string,
    options?: FacilityOptionResponse[],
    subItems?: SubItemResponse[],
    orderIndex: number = 0
  ) {
    this.id = id;
    this.title = title;
    this.titleAr = titleAr;
    this.titleEn = titleEn;
    this.facilityType = facilityType;
    this.icon = icon;
    this.price = price;
    this.quantity = quantity;
    this.description = description;
    this.descriptionAr = descriptionAr;
    this.descriptionEn = descriptionEn;
    this.serviceCategory = serviceCategory;
    this.serviceType = serviceType;
    this.options = options;
    this.subItems = subItems;
    this.orderIndex = orderIndex;
  }
}

export class DropdownItemDto {
  @ApiProperty({ example: 'thobe-quick' })
  id: string;

  @ApiProperty({ example: 'Thobe - Quick' })
  title: string;

  @ApiProperty({ example: 'ثوب - سريع', required: false })
  titleAr?: string;

  @ApiProperty({ example: 'Thobe - Quick', required: false })
  titleEn?: string;

  @ApiProperty({ example: 120.00, required: false })
  priceSar?: number;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string', example: 'option-1' },
        title: { type: 'string', example: 'Option 1' },
        values: { type: 'string', example: 'Option 1' }
      }
    }
  })
  options: Array<{
    id: string;
    title: string;
    values?: string;
  }>;

  constructor(
    id: string,
    title: string,
    options: Array<{ id: string; title: string; values?: string }>,
    titleAr?: string,
    titleEn?: string,
    priceSar?: number
  ) {
    this.id = id;
    this.title = title;
    this.titleAr = titleAr;
    this.titleEn = titleEn;
    this.priceSar = priceSar;
    this.options = options;
  }
}

export class StructuredFacilitiesResponse {
  @ApiProperty({ type: AmenitiesGroupDto })
  amenities: AmenitiesGroupDto;

  @ApiProperty({ type: [FacilityItemDto] })
  roomServiceList: FacilityItemDto[];

  @ApiProperty({ type: [FacilityItemDto] })
  luggageServiceList: FacilityItemDto[];

  @ApiProperty({ type: [DropdownItemDto] })
  dropdownMenList: DropdownItemDto[];

  @ApiProperty({ type: [DropdownItemDto] })
  dropdownWomenList: DropdownItemDto[];

  @ApiProperty({ type: [DropdownItemDto] })
  dropdownKidsList: DropdownItemDto[];

  constructor(structuredData: StructuredFacilitiesDto) {
    this.amenities = new AmenitiesGroupDto(
      structuredData.hygieneAndToiletries,
      structuredData.foodAndBeverages
    );
    this.roomServiceList = structuredData.roomServiceList;
    this.luggageServiceList = structuredData.luggageServiceList;
    this.dropdownMenList = structuredData.dropdownMenList;
    this.dropdownWomenList = structuredData.dropdownWomenList;
    this.dropdownKidsList = structuredData.dropdownKidsList;
  }
}