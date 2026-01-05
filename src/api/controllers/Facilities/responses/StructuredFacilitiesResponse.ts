export class FacilityItemDto {
  id: string;
  title: string;
  titleAr?: string;
  titleEn?: string;
  priceSar?: number;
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

export class DropdownItemDto {
  id: string;
  title: string;
  titleAr?: string;
  titleEn?: string;
  priceSar?: number;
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

export class StructuredFacilitiesDto {
  hygieneAndToiletries: FacilityItemDto[];
  foodAndBeverages: FacilityItemDto[];
  roomServiceList: FacilityItemDto[];
  luggageServiceList: FacilityItemDto[];
  dropdownMenList: DropdownItemDto[];
  dropdownWomenList: DropdownItemDto[];
  dropdownKidsList: DropdownItemDto[];

  constructor() {
    this.hygieneAndToiletries = [];
    this.foodAndBeverages = [];
    this.roomServiceList = [];
    this.luggageServiceList = [];
    this.dropdownMenList = [];
    this.dropdownWomenList = [];
    this.dropdownKidsList = [];
  }
}