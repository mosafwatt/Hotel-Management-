import { ApiProperty } from '@nestjs/swagger';

class OptionResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ required: false })
  values?: string;

  constructor(id: string, title: string, values?: string) {
    this.id = id;
    this.title = title;
    this.values = values;
  }
}

export class FacilityItemResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ type: [OptionResponse], required: false })
  options?: OptionResponse[];

  constructor(id: string, title: string, options?: OptionResponse[]) {
    this.id = id;
    this.title = title;
    this.options = options;
  }
}

export class FacilitiesResponse {
  @ApiProperty({ type: [FacilityItemResponse] })
  amenities: FacilityItemResponse[];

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
    amenities: FacilityItemResponse[],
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