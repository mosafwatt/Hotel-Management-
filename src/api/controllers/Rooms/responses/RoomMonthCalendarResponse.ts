import { ApiProperty } from '@nestjs/swagger';

export class RoomMonthCalendarItem {
  @ApiProperty({ example: '2025-12' })
  id: string;

  @ApiProperty({ example: 0 })
  monthIndex: number;

  @ApiProperty({ example: 'Dec' })
  label: string;

  @ApiProperty({ example: 'ديسمبر' })
  labelAr: string;

  @ApiProperty({ example: 2025 })
  year: number;

  @ApiProperty({ example: 12 })
  monthNumber: number;

  @ApiProperty({ example: true })
  disabled: boolean;

  @ApiProperty({ example: 'Room is booked for this month' })
  disabledReason?: string;

  constructor(
    id: string,
    monthIndex: number,
    label: string,
    labelAr: string,
    year: number,
    monthNumber: number,
    disabled: boolean,
    disabledReason?: string
  ) {
    this.id = id;
    this.monthIndex = monthIndex;
    this.label = label;
    this.labelAr = labelAr;
    this.year = year;
    this.monthNumber = monthNumber;
    this.disabled = disabled;
    this.disabledReason = disabledReason;
  }
}