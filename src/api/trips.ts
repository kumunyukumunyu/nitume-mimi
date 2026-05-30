/**
 * Safari — makadirio, ombi, kufuatilia, kuthibitisha (Django API).
 */
import {ServiceType, VehicleType} from '../constants/config';
import {API_CONFIG} from './config';
import {apiGet, apiPost, isNetworkError} from './apiClient';

export interface TripEstimateRequest {
  service_type: ServiceType;
  vehicle_type: VehicleType;
  pickup_address: string;
  dropoff_address: string;
}

export interface CreateTripRequest extends TripEstimateRequest {
  estimated_fare: number;
}

export interface TripCreateResponse {
  id: string;
  status: string;
  estimated_fare: number;
  distance_km?: number;
  message?: string;
}

export interface TripDriverInfo {
  id?: string;
  name: string;
  phone?: string;
  vehicle_type?: string;
  plate_number?: string;
  rating?: number;
  eta_minutes?: number;
}

export interface TripDetailResponse {
  id: string;
  status: string;
  service_type: string;
  vehicle_type: string;
  pickup_address: string;
  dropoff_address: string;
  distance_km: number | string;
  estimated_fare: number;
  final_fare?: number | null;
  is_paid?: boolean;
  driver_eta_minutes?: number;
  driver?: TripDriverInfo | null;
  customer_name?: string;
  customer_phone_masked?: string;
  created_at?: string;
  updated_at?: string;
  accepted_at?: string | null;
  driver_latitude?: number | string | null;
  driver_longitude?: number | string | null;
  route_progress?: number;
  pickup_latitude?: number | string | null;
  pickup_longitude?: number | string | null;
  dropoff_latitude?: number | string | null;
  dropoff_longitude?: number | string | null;
}

const DRIVER_READY_STATUSES = new Set([
  'driver_found',
  'accepted',
  'in_progress',
]);

export async function estimateFare(
  payload: TripEstimateRequest,
): Promise<{estimated_fare: number; distance_km: number}> {
  return apiPost(API_CONFIG.ENDPOINTS.TRIPS_ESTIMATE, payload);
}

/** POST /trips/request/ — endpoint kuu wa Phase 2 */
export async function requestTrip(
  payload: CreateTripRequest,
): Promise<TripCreateResponse> {
  return apiPost<TripCreateResponse>(API_CONFIG.ENDPOINTS.TRIPS_REQUEST, payload);
}

/** POST /trips/ — urafiki na zamani */
export async function createTrip(
  payload: CreateTripRequest,
): Promise<TripCreateResponse> {
  return requestTrip(payload);
}

export async function getTrip(tripId: string): Promise<TripDetailResponse> {
  return apiGet<TripDetailResponse>(API_CONFIG.ENDPOINTS.TRIP_DETAIL(tripId));
}

export async function confirmTrip(tripId: string): Promise<TripDetailResponse> {
  return apiPost<TripDetailResponse>(
    API_CONFIG.ENDPOINTS.TRIP_CONFIRM(tripId),
    {},
  );
}

export async function cancelTrip(
  tripId: string,
): Promise<{id: string; status: string}> {
  return apiPost(API_CONFIG.ENDPOINTS.TRIP_CANCEL(tripId), {});
}

export function isDriverReadyStatus(status: string): boolean {
  return DRIVER_READY_STATUSES.has(status);
}

/**
 * Subiri hadi backend itoe dereva (uigaji ~3s kwenye server).
 */
export async function pollTripUntilDriverFound(
  tripId: string,
  options?: {intervalMs?: number; maxAttempts?: number},
): Promise<TripDetailResponse> {
  const intervalMs = options?.intervalMs ?? 1200;
  const maxAttempts = options?.maxAttempts ?? 25;

  for (let i = 0; i < maxAttempts; i++) {
    const trip = await getTrip(tripId);
    if (isDriverReadyStatus(trip.status) && trip.driver) {
      return trip;
    }
    await new Promise<void>(resolve => setTimeout(resolve, intervalMs));
  }
  return getTrip(tripId);
}

export {isNetworkError};
