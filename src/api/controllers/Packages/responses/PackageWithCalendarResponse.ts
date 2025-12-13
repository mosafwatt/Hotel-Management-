import { ApiProperty } from '@nestjs/swagger';
import { PackageMonthCalendarItem } from './PackageMonthCalendarResponse';
import { FullPackageResponse } from './FullPackageResponse';

export class PackageWithCalendarResponse {
  @ApiProperty({ type: FullPackageResponse })
  package: FullPackageResponse;

  @ApiProperty({ type: [PackageMonthCalendarItem] })
  calendar: PackageMonthCalendarItem[];

  constructor(pkg: FullPackageResponse, calendar: PackageMonthCalendarItem[]) {
    this.package = pkg;
    this.calendar = calendar;
  }
}