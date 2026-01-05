import { ApiProperty } from '@nestjs/swagger';

export class RoomFacilityResponse {
  @ApiProperty({ example: 'room-uuid' })
  roomId: string;

  @ApiProperty({ example: 'Special Room' })
  roomName: string;

  @ApiProperty({ example: 'غرفة خاصة' })
  roomNameAr: string;

  @ApiProperty({ type: [Object] })
  facilities: Array<{
    id: string;
    name: string;
    nameAr: string;
    facilityType: string;
    icon?: string;
    priceSar?: number;
    quantity?: number;
  }>;

  @ApiProperty({ example: 2 })
  totalFacilities: number;

  constructor(
    roomId: string,
    roomName: string,
    roomNameAr: string,
    facilities: Array<{
      id: string;
      name: string;
      nameAr: string;
      facilityType: string;
      icon?: string;
      priceSar?: number;
      quantity?: number;
    }>
  ) {
    this.roomId = roomId;
    this.roomName = roomName;
    this.roomNameAr = roomNameAr;
    this.facilities = facilities;
    this.totalFacilities = facilities.length;
  }
}

export class RoomWithFacilitiesResponse {
  @ApiProperty({ example: 'room-uuid' })
  id: string;

  @ApiProperty({ example: 'Special Room' })
  name: string;

  @ApiProperty({ example: 'غرفة خاصة' })
  nameAr: string;

  @ApiProperty({ example: 'el_souq' })
  buildingType: string;

  @ApiProperty({ example: 'single' })
  roomType: string;

  @ApiProperty({ example: 2 })
  maxGuests: number;

  @ApiProperty({ example: 3000 })
  priceSar: number;

  @ApiProperty({ example: true })
  isAvailable: boolean;

  @ApiProperty({ type: [String] })
  matchedFacilities: string[];

  constructor(
    id: string,
    name: string,
    nameAr: string,
    buildingType: string,
    roomType: string,
    maxGuests: number,
    priceSar: number,
    isAvailable: boolean,
    matchedFacilities: string[]
  ) {
    this.id = id;
    this.name = name;
    this.nameAr = nameAr;
    this.buildingType = buildingType;
    this.roomType = roomType;
    this.maxGuests = maxGuests;
    this.priceSar = priceSar;
    this.isAvailable = isAvailable;
    this.matchedFacilities = matchedFacilities;
  }
}

export class RoomsByFacilitiesResponse {
  @ApiProperty({ type: [RoomWithFacilitiesResponse] })
  rooms: RoomWithFacilitiesResponse[];

  @ApiProperty({ example: 5 })
  totalRooms: number;

  @ApiProperty({ example: ['facility-1-uuid', 'facility-2-uuid'] })
  requestedFacilities: string[];

  @ApiProperty({ example: 'el_souq', required: false })
  building?: string;

  constructor(
    rooms: RoomWithFacilitiesResponse[],
    totalRooms: number,
    requestedFacilities: string[],
    building?: string
  ) {
    this.rooms = rooms;
    this.totalRooms = totalRooms;
    this.requestedFacilities = requestedFacilities;
    this.building = building;
  }
}

export class RoomFacilityCheckResponse {
  @ApiProperty({ example: 'room-uuid' })
  roomId: string;

  @ApiProperty({ example: true })
  hasAllFacilities: boolean;

  @ApiProperty({ type: [String] })
  missingFacilities: string[];

  @ApiProperty({ type: [String] })
  existingFacilities: string[];

  constructor(
    roomId: string,
    hasAllFacilities: boolean,
    missingFacilities: string[],
    existingFacilities: string[]
  ) {
    this.roomId = roomId;
    this.hasAllFacilities = hasAllFacilities;
    this.missingFacilities = missingFacilities;
    this.existingFacilities = existingFacilities;
  }
}

export class RoomFacilityUpdateResponse {
  @ApiProperty({ example: 'room-uuid' })
  id: string;

  @ApiProperty({ example: 'Special Room' })
  name: string;

  @ApiProperty({ example: 'غرفة خاصة' })
  nameAr: string;

  @ApiProperty({ type: [Object] })
  facilities: Array<{
    id: string;
    name: string;
    nameAr: string;
    facilityType: string;
    quantity?: number;
  }>;

  @ApiProperty({ example: 'Facilities added successfully' })
  message: string;

  constructor(
    id: string,
    name: string,
    nameAr: string,
    facilities: Array<{
      id: string;
      name: string;
      nameAr: string;
      facilityType: string;
      quantity?: number;
    }>,
    message: string
  ) {
    this.id = id;
    this.name = name;
    this.nameAr = nameAr;
    this.facilities = facilities;
    this.message = message;
  }
}