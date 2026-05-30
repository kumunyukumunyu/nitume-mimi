import type {LatLng} from '../types/location';
import type {VehicleType} from '../constants/config';

const EARTH_RADIUS_KM = 6371;

/** Haversine distance in kilometres */
export function distanceKmBetween(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** City traffic–aware ETA (minutes) for Dar es Salaam */
export function estimateDurationMinutes(
  distanceKm: number,
  vehicleType: VehicleType,
): number {
  const avgSpeedKmh: Record<VehicleType, number> = {
    pikipiki: 28,
    bajaji: 22,
    gari: 20,
  };
  const speed = avgSpeedKmh[vehicleType];
  return Math.max(3, Math.round((distanceKm / speed) * 60));
}

export function getRegionForPoint(
  point: LatLng,
  delta = 0.03,
): {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
} {
  return {
    latitude: point.latitude,
    longitude: point.longitude,
    latitudeDelta: delta,
    longitudeDelta: delta,
  };
}

/** Fit map viewport to one or two points (delta clamped 0.02–0.12) */
export function getRegionForCoordinates(
  pickup: LatLng | null,
  dropoff: LatLng | null,
  fallback: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  },
) {
  if (pickup && dropoff) {
    const minLat = Math.min(pickup.latitude, dropoff.latitude);
    const maxLat = Math.max(pickup.latitude, dropoff.latitude);
    const minLon = Math.min(pickup.longitude, dropoff.longitude);
    const maxLon = Math.max(pickup.longitude, dropoff.longitude);
    const latDelta = Math.min(
      0.12,
      Math.max(0.02, (maxLat - minLat) * 1.55 + 0.012),
    );
    const lonDelta = Math.min(
      0.12,
      Math.max(0.02, (maxLon - minLon) * 1.55 + 0.012),
    );
    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLon + maxLon) / 2,
      latitudeDelta: latDelta,
      longitudeDelta: lonDelta,
    };
  }
  if (pickup) {
    return getRegionForPoint(pickup, 0.03);
  }
  if (dropoff) {
    return getRegionForPoint(dropoff, 0.03);
  }
  return fallback;
}
