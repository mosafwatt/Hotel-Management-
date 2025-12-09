import { ApiProperty } from '@nestjs/swagger';

export class MonthlyAvailabilityItemResponse {
  @ApiProperty({ example: '2025-03' })
  month: string;

  @ApiProperty({ example: 'March' })
  monthName: string;

  @ApiProperty({ example: 'مارس' })
  monthNameAr: string;

  @ApiProperty({ example: 4 })
  availableRoomsCount: number;

  @ApiProperty({ example: 12 })
  totalRoomsCount: number;

  @ApiProperty({ example: true })
  hasAvailability: boolean;

  constructor(
    month: string,
    monthName: string,
    monthNameAr: string,
    availableRoomsCount: number,
    totalRoomsCount: number,
    hasAvailability: boolean
  ) {
    this.month = month;
    this.monthName = monthName;
    this.monthNameAr = monthNameAr;
    this.availableRoomsCount = availableRoomsCount;
    this.totalRoomsCount = totalRoomsCount;
    this.hasAvailability = hasAvailability;
  }
}

export class MonthlyFacilityAvailabilityResponse {
  @ApiProperty({ example: 'el_souq' })
  building: string;

  @ApiProperty({ example: 2025 })
  year: number;

  @ApiProperty({ example: ['facility-1-uuid', 'facility-2-uuid'] })
  facilities: string[];

  @ApiProperty({ type: [MonthlyAvailabilityItemResponse] })
  monthlyAvailability: MonthlyAvailabilityItemResponse[];

  @ApiProperty({
    type: Object,
    example: {
      totalRooms: 12,
      totalAvailableMonths: 8,
      maxAvailabilityMonth: '2025-12',
      maxAvailabilityCount: 10
    }
  })
  summary: {
    totalRooms: number;
    totalAvailableMonths: number;
    maxAvailabilityMonth: string;
    maxAvailabilityCount: number;
  };

  constructor(
    building: string,
    year: number,
    facilities: string[],
    monthlyAvailability: MonthlyAvailabilityItemResponse[],
    summary: {
      totalRooms: number;
      totalAvailableMonths: number;
      maxAvailabilityMonth: string;
      maxAvailabilityCount: number;
    }
  ) {
    this.building = building;
    this.year = year;
    this.facilities = facilities;
    this.monthlyAvailability = monthlyAvailability;
    this.summary = summary;
  }
}