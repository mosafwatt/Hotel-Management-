export class LocalizationHelper {
  static getLocalizedField<T>(obj: T, field: string, lang: string): any {
    const fieldEn = `${field}En`;
    const fieldAr = `${field}Ar`;
    return lang === 'ar' ? obj[fieldAr] : obj[fieldEn];
  }

  static getLocalizedCurrency(room: any, lang: string, currency: string): string {
    const isUSD = currency === 'USD';
    if (isUSD) {
      return lang === 'ar' ? room.currencyUSDAr : room.currencyUSDEn;
    }
    return lang === 'ar' ? room.currencySarAr : room.currencySarEn;
  }

  static getLocalizedPrice(room: any, currency: string): number {
    return currency === 'USD' ? room.priceUsd : room.priceSar;
  }
}