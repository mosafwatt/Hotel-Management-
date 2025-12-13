import { ApiProperty } from '@nestjs/swagger';
import { PackageMonthCalendarItem } from './PackageMonthCalendarResponse';
import { PackageResponse } from './PackageResponse';

export class PackageWithCalendarResponse {
  @ApiProperty({ type: PackageResponse })
  package: PackageResponse;

  @ApiProperty({ type: [PackageMonthCalendarItem] })
  calendar: PackageMonthCalendarItem[];

  constructor(pkg: PackageResponse, calendar: PackageMonthCalendarItem[]) {
    this.package = pkg;
    this.calendar = calendar;
  }
}