import { UserFacility } from '../enums/facility.enum';

export interface FacilityMapping {
  dbFacilityTypes: string[];
  dbFacilityIds: string[];
  isRoomProperty?: string;
}

export const FACILITY_MAPPING: Record<UserFacility, FacilityMapping> = {
  [UserFacility.FOOD]: {
    dbFacilityTypes: ['food_beverages'],
    dbFacilityIds: [
      '376a852d-0360-4fc5-ba84-8e676e2d0d7b', // Coffee Capsules
      '755e061f-d531-4599-a416-d1549533e73d', // Coffee Creamer
      'cde9318b-dcb7-428c-8d04-fd9b81d23789', // Coffee Spoon
      '7f67b5f8-64df-485f-9008-51aafad5dd72'  // Water
    ]
  },
  [UserFacility.WIFI]: {
    dbFacilityTypes: [],
    dbFacilityIds: [],
    isRoomProperty: 'showWifi'
  },
  [UserFacility.RELAXATION]: {
    dbFacilityTypes: ['amenities'],
    dbFacilityIds: [
      'd1fe3e1d-63f2-4c2a-8520-9f5e2545a992' // Amenities parent
    ]
  },
  [UserFacility.LAUNDRY]: {
    dbFacilityTypes: ['laundry_service'],
    dbFacilityIds: [
      '32af0d46-958e-486d-b479-0580cfbbc905' // Laundry Service parent
    ]
  },
  [UserFacility.ROOM_SERVICE]: {
    dbFacilityTypes: ['room_service'],
    dbFacilityIds: [
      'f646ba48-f7e6-4b48-9d7a-303cfcacc506' // Room Service parent
    ]
  },
  [UserFacility.SWIMMING]: {
    dbFacilityTypes: [ 'amenities' ],
    dbFacilityIds: ['440a26dc-3275-461d-ab04-f17c38c03aa2']
  },
  [UserFacility.CLEANLINESS]: {
    dbFacilityTypes: ['hygiene_toiletries'],
    dbFacilityIds: [
      'd1fe3e1d-63f2-4c2a-8520-9f5e2545a992' // Amenities parent (contains hygiene items)
    ]
  },
  [UserFacility.PORTER]: {
    dbFacilityTypes: ['luggage_service'],
    dbFacilityIds: [
      '7433b426-b5fd-4754-9597-9837aef33fd9' // Luggage Service parent
    ]
  }
};

export const FACILITY_ID_TO_USER_FACILITY: Record<string, UserFacility> = {
  '376a852d-0360-4fc5-ba84-8e676e2d0d7b': UserFacility.FOOD,
  '755e061f-d531-4599-a416-d1549533e73d': UserFacility.FOOD,
  'cde9318b-dcb7-428c-8d04-fd9b81d23789': UserFacility.FOOD,
  '7f67b5f8-64df-485f-9008-51aafad5dd72': UserFacility.FOOD,
  'd1fe3e1d-63f2-4c2a-8520-9f5e2545a992': UserFacility.RELAXATION,
  '32af0d46-958e-486d-b479-0580cfbbc905': UserFacility.LAUNDRY,
  'f646ba48-f7e6-4b48-9d7a-303cfcacc506': UserFacility.ROOM_SERVICE,
  '7433b426-b5fd-4754-9597-9837aef33fd9': UserFacility.PORTER
};

export const FACILITY_TYPE_TO_USER_FACILITY: Record<string, UserFacility[]> = {
  'food_beverages': [UserFacility.FOOD],
  'amenities': [UserFacility.RELAXATION, UserFacility.CLEANLINESS],
  'laundry_service': [UserFacility.LAUNDRY],
  'room_service': [UserFacility.ROOM_SERVICE],
  'hygiene_toiletries': [UserFacility.CLEANLINESS],
  'luggage_service': [UserFacility.PORTER]
};

// Helper function to get user facilities from a room's database facilities
export function getUserFacilitiesFromRoom(roomFacilities: any[]): UserFacility[] {
  const userFacilities = new Set<UserFacility>();

  if (!roomFacilities || roomFacilities.length === 0) {
    return [];
  }

  roomFacilities.forEach(facility => {
    // Check by facility ID
    if (facility.id && FACILITY_ID_TO_USER_FACILITY[facility.id]) {
      userFacilities.add(FACILITY_ID_TO_USER_FACILITY[facility.id]);
    }

    // Check by facility type
    if (facility.facilityType && FACILITY_TYPE_TO_USER_FACILITY[facility.facilityType]) {
      FACILITY_TYPE_TO_USER_FACILITY[facility.facilityType].forEach(f => {
        userFacilities.add(f);
      });
    }
  });

  return Array.from(userFacilities);
}

// Helper function to map user facilities to database filters
export function mapUserFacilitiesToDbFilters(userFacilities: string[]) {
  if (!userFacilities || userFacilities.length === 0) {
    return { facilityTypes: [], facilityIds: [], roomProperties: [] };
  }

  const facilityTypes: string[] = [];
  const facilityIds: string[] = [];
  const roomProperties: string[] = [];

  userFacilities.forEach(facilityId => {
    const mapping = FACILITY_MAPPING[facilityId as UserFacility];
    if (mapping) {
      if (mapping.dbFacilityTypes && mapping.dbFacilityTypes.length > 0) {
        facilityTypes.push(...mapping.dbFacilityTypes);
      }
      if (mapping.dbFacilityIds && mapping.dbFacilityIds.length > 0) {
        facilityIds.push(...mapping.dbFacilityIds);
      }
      if (mapping.isRoomProperty) {
        roomProperties.push(mapping.isRoomProperty);
      }
    }
  });
    return {
    facilityTypes: [...new Set(facilityTypes)],
    facilityIds: [...new Set(facilityIds)],
    roomProperties: [...new Set(roomProperties)]
  };
}