import { BadRequestException } from '@nestjs/common';

export class DateHelper {
  static parseMonthDate(monthString: string): Date {
    const date = new Date(monthString);
    if (isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid date format: ${monthString}`);
    }
    return date;
  }

  static getMonthStart(year: number, month: number): Date {
    return new Date(year, month - 1, 1, 0, 0, 0, 0);
  }

  static getMonthEnd(year: number, month: number): Date {
    return new Date(year, month, 0, 23, 59, 59, 999);
  }

  static validateDateRange(checkin: Date, checkout: Date): void {
    if (checkin >= checkout) {
      throw new BadRequestException('Checkout must be after checkin');
    }
  }

  static validateYearRange(year: number, currentYear: number): void {
    if (year < currentYear || year > currentYear + 1) {
      throw new BadRequestException(`Year must be between ${currentYear} and ${currentYear + 1}`);
    }
  }
}