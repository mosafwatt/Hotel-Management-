import { ApiProperty } from '@nestjs/swagger';

export class FacilityOptionResponse {
  @ApiProperty({ example: 'option-1' })
  id: string;

  @ApiProperty({ example: 'Option 1' })
  title: string;

  @ApiProperty({ example: 'option 1', required: false })
  values?: string;
}

export class FacilityItemResponse {
  @ApiProperty({ example: 'soap' })
  id: string;

  @ApiProperty({ example: 'Soap' })
  title: string;

  @ApiProperty({ type: [FacilityOptionResponse], required: false })
  options?: FacilityOptionResponse[];

  @ApiProperty({ example: 'Hygiene and Toiletries', required: false })
  category?: string;

  @ApiProperty({ example: 'quick', required: false })
  serviceType?: string;

  constructor(
    id: string,
    title: string,
    options?: FacilityOptionResponse[],
    category?: string,
    serviceType?: string,
  ) {
    this.id = id;
    this.title = title;
    this.options = options;
    this.category = category;
    this.serviceType = serviceType;
  }
}

export class AmenitiesGroupResponse {
  @ApiProperty({ type: [FacilityItemResponse] })
  hygieneAndToiletries: FacilityItemResponse[];

  @ApiProperty({ type: [FacilityItemResponse] })
  foodAndBeverages: FacilityItemResponse[];
}

export class FacilitiesResponse {
  @ApiProperty({ type: AmenitiesGroupResponse })
  amenities: AmenitiesGroupResponse;

  @ApiProperty({ type: [FacilityItemResponse] })
  roomService: FacilityItemResponse[];

  @ApiProperty({ type: [FacilityItemResponse] })
  luggageService: FacilityItemResponse[];

  @ApiProperty({ type: [FacilityItemResponse] })
  dropdownMenList: FacilityItemResponse[];

  @ApiProperty({ type: [FacilityItemResponse] })
  dropdownWomenList: FacilityItemResponse[];

  @ApiProperty({ type: [FacilityItemResponse] })
  dropdownKidsList: FacilityItemResponse[];

  constructor(
    amenities: AmenitiesGroupResponse,
    roomService: FacilityItemResponse[],
    luggageService: FacilityItemResponse[],
    dropdownMenList: FacilityItemResponse[],
    dropdownWomenList: FacilityItemResponse[],
    dropdownKidsList: FacilityItemResponse[],
  ) {
    this.amenities = amenities;
    this.roomService = roomService;
    this.luggageService = luggageService;
    this.dropdownMenList = dropdownMenList;
    this.dropdownWomenList = dropdownWomenList;
    this.dropdownKidsList = dropdownKidsList;
  }
}