import { ApiProperty } from '@nestjs/swagger';

export class PackageMonthCalendarItem {
  @ApiProperty({ example: '2026-02' })
  id: string;

  @ApiProperty({ example: 2 })
  monthIndex: number;

  @ApiProperty({ example: 'Feb' })
  label: string;

  @ApiProperty({ example: 2026 })
  year: number;

  @ApiProperty({ example: 1 })
  roomsCount: number;

  constructor(
    id: string,
    monthIndex: number,
    label: string,
    year: number,
    roomsCount: number,
  ) {
    this.id = id;
    this.monthIndex = monthIndex;
    this.label = label;
    this.year = year;
    this.roomsCount = roomsCount;
  }
}