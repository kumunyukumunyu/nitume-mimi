/**
 * API ya dereva — maombi, kukubali, hali, mapato.
 */
import {API_CONFIG, DEMO_DRIVER_PHONE} from './config';
import {apiGet, apiPatch, apiPost} from './apiClient';
import {getSessionPhone} from './authToken';
import type {TripDetailResponse} from './trips';

export interface DriverTripRequest {
  id: string;
  status: string;
  service_type: string;
  vehicle_type: string;
  pickup_address: string;
  dropoff_address: string;
  distance_km: number | string;
  estimated_fare: number;
  created_at?: string;
  customer_name: string;
  customer_phone_masked: string;
  pickup_latitude?: number | string | null;
  pickup_longitude?: number | string | null;
  dropoff_latitude?: number | string | null;
  dropoff_longitude?: number | string | null;
}

export interface DriverProfile {
  id: number;
  phone: string;
  name: string;
  vehicle_type: string;
  plate_number: string;
  rating: number | string;
  total_trips: number;
  is_available: boolean;
  is_verified: boolean;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

export interface DriverEarnings {
  today_gross: number;
  today_net: number;
  today_commission: number;
  today_trips: number;
  total_trips: number;
  rating: number;
  recent_trips: {
    id: string;
    pickup_address: string;
    dropoff_address: string;
    estimated_fare: number;
    final_fare: number | null;
    status: string;
    updated_at: string | null;
  }[];
}

export type DriverTripAction = 'arrived' | 'start' | 'complete';

export function getDriverPhone(): string {
  return getSessionPhone() ?? DEMO_DRIVER_PHONE;
}

export async function fetchTripRequests(): Promise<DriverTripRequest[]> {
  const phone = getDriverPhone();
  const data = await apiGet<{count: number; requests: DriverTripRequest[]}>(
    `${API_CONFIG.ENDPOINTS.DRIVERS_REQUESTS}?driver_phone=${encodeURIComponent(phone)}`,
  );
  return data.requests ?? [];
}

export async function fetchDriverProfile(): Promise<DriverProfile> {
  const phone = getDriverPhone();
  return apiGet<DriverProfile>(
    `${API_CONFIG.ENDPOINTS.DRIVERS_ME}?driver_phone=${encodeURIComponent(phone)}`,
  );
}

export async function updateDriverAvailability(
  isAvailable: boolean,
  coords?: {latitude: number; longitude: number},
): Promise<DriverProfile> {
  const phone = getDriverPhone();
  const body: Record<string, unknown> = {
    driver_phone: phone,
    is_available: isAvailable,
  };
  if (coords) {
    body.latitude = coords.latitude;
    body.longitude = coords.longitude;
  }
  return apiPatch<DriverProfile>(
    `${API_CONFIG.ENDPOINTS.DRIVERS_ME}?driver_phone=${encodeURIComponent(phone)}`,
    body,
  );
}

export async function acceptTrip(tripId: string): Promise<TripDetailResponse> {
  return apiPost<TripDetailResponse>(API_CONFIG.ENDPOINTS.TRIP_ACCEPT(tripId), {
    driver_phone: getDriverPhone(),
  });
}

export async function rejectTrip(tripId: string): Promise<{status: string}> {
  return apiPost(API_CONFIG.ENDPOINTS.TRIP_REJECT(tripId), {
    driver_phone: getDriverPhone(),
  });
}

export async function updateDriverTripStatus(
  tripId: string,
  action: DriverTripAction,
): Promise<TripDetailResponse> {
  return apiPost<TripDetailResponse>(
    API_CONFIG.ENDPOINTS.TRIP_DRIVER_STATUS(tripId),
    {driver_phone: getDriverPhone(), action},
  );
}

export async function updateTripDriverLocation(
  tripId: string,
  latitude: number,
  longitude: number,
): Promise<void> {
  await apiPost(API_CONFIG.ENDPOINTS.TRIP_LOCATION(tripId), {
    driver_phone: getDriverPhone(),
    latitude,
    longitude,
  });
}

export async function fetchDriverEarnings(): Promise<DriverEarnings> {
  const phone = getDriverPhone();
  return apiGet<DriverEarnings>(
    `${API_CONFIG.ENDPOINTS.DRIVERS_EARNINGS}?driver_phone=${encodeURIComponent(phone)}`,
  );
}
