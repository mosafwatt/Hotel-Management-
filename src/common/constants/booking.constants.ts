export const BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in'] as const;
export type BookingStatus = typeof BOOKING_STATUSES[number];

