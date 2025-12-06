export const CURRENCIES = {
  SAR: {
    en: 'SAR',
    ar: 'ريال سعودي'
  },
  USD: {
    en: 'USD',
    ar: 'دولار أمريكي'
  }
} as const;

export type Language = 'en' | 'ar';