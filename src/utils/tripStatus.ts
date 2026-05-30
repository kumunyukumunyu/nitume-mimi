import type {TimelineStage} from '../components/TripStatusTimeline';
import type {TripDetailResponse} from '../api/trips';

export function parseCoord(value: number | string | null | undefined): number | null {
  if (value == null || value === '') {
    return null;
  }
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return Number.isFinite(n) ? n : null;
}

/** Linganisha hali ya backend na hatua za timeline ya UI */
export function mapTripStatusToTimelineStage(status: string): TimelineStage {
  switch (status) {
    case 'searching':
    case 'driver_found':
      return 'driver_on_way';
    case 'accepted':
      return 'arrived';
    case 'in_progress':
      return 'in_progress';
    case 'completed':
      return 'completed';
    default:
      return 'driver_on_way';
  }
}

export function stageLabelFromBackendStatus(status: string): string {
  switch (status) {
    case 'searching':
      return 'Inatafuta dereva...';
    case 'driver_found':
      return 'Dereva amepatikana';
    case 'accepted':
      return 'Dereva amefika';
    case 'in_progress':
      return 'Safari inaendelea...';
    case 'completed':
      return 'Safari imekamilika';
    case 'cancelled':
      return 'Safari imeghairiwa';
    default:
      return 'Inafuatiliwa...';
  }
}

export function getDriverPositionFromTrip(
  trip: TripDetailResponse,
  fallback: {latitude: number; longitude: number},
): {latitude: number; longitude: number} {
  const lat = parseCoord(trip.driver_latitude);
  const lng = parseCoord(trip.driver_longitude);
  if (lat != null && lng != null) {
    return {latitude: lat, longitude: lng};
  }
  return fallback;
}
