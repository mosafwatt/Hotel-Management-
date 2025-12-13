export enum UserFacility {
  FOOD = 'food',
  WIFI = 'wifi',
  RELAXATION = 'relaxation',
  LAUNDRY = 'laundry',
  ROOM_SERVICE = 'roomService',
  SWIMMING = 'swimming',
  CLEANLINESS = 'cleanliness',
  PORTER = 'porter'
}

// Array of all user facilities for validation
export const ALL_USER_FACILITIES = Object.values(UserFacility);

// Type guard for UserFacility
export function isUserFacility(value: string): value is UserFacility {
  return ALL_USER_FACILITIES.includes(value as UserFacility);
}

// Function to parse and validate facilities from query string
export function parseUserFacilities(facilitiesParam?: string): UserFacility[] {
  if (!facilitiesParam) return [];

  const facilities = facilitiesParam.split(',').map(f => f.trim());
  const validFacilities: UserFacility[] = [];

  facilities.forEach(facility => {
    if (isUserFacility(facility)) {
      validFacilities.push(facility);
    }
  });

  return validFacilities;
}

// Function to get display name for a facility
export function getFacilityDisplayName(facility: UserFacility, lang: 'en' | 'ar' = 'en'): string {
  const displayNames = {
    [UserFacility.FOOD]: { en: 'Food', ar: 'طعام' },
    [UserFacility.WIFI]: { en: 'Wifi', ar: 'واي فاي' },
    [UserFacility.RELAXATION]: { en: 'Relaxation', ar: 'استرخاء' },
    [UserFacility.LAUNDRY]: { en: 'Laundry service', ar: 'خدمة الغسيل' },
    [UserFacility.ROOM_SERVICE]: { en: 'Room Service', ar: 'خدمة الغرف' },
    [UserFacility.SWIMMING]: { en: 'Swimming', ar: 'سباحة' },
    [UserFacility.CLEANLINESS]: { en: 'Cleanliness', ar: 'النظافة' },
    [UserFacility.PORTER]: { en: 'Porter service', ar: 'خدمة الحمال' }
  };

  return displayNames[facility][lang];
}

// Function to get icon/image path for a facility
export function getFacilityIcon(facility: UserFacility): string {
  const icons = {
    [UserFacility.FOOD]: '/Facilities-icons/food.png',
    [UserFacility.WIFI]: '/Facilities-icons/wifi.png',
    [UserFacility.RELAXATION]: '/Facilities-icons/swimming-pool.png',
    [UserFacility.LAUNDRY]: '/Facilities-icons/machine.png',
    [UserFacility.ROOM_SERVICE]: '/Facilities-icons/room-cleaning.png',
    [UserFacility.SWIMMING]: '/Facilities-icons/pool.svg',
    [UserFacility.CLEANLINESS]: '/Facilities-icons/amenities.png',
    [UserFacility.PORTER]: '/Facilities-icons/service.png'
  };

  return icons[facility];
}