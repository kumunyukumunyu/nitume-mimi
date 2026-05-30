import type {DriverCardInfo} from '../components/TripConfirmationSheet';
import type {TripDetailResponse} from '../api/trips';
import type {VehicleType} from '../constants/config';

const VEHICLE_LABELS: Record<VehicleType, string> = {
  pikipiki: 'Piki piki',
  bajaji: 'Bajaji',
  gari: 'Gari',
};

export function mapDriverFromTrip(
  trip: TripDetailResponse,
  fallbackVehicle: VehicleType,
): DriverCardInfo {
  const d = trip.driver;
  if (!d) {
    return {
      name: 'Dereva',
      vehicleLabel: VEHICLE_LABELS[fallbackVehicle],
      plateNumber: 'T ———',
      rating: 4.8,
      etaMinutes: trip.driver_eta_minutes ?? 4,
    };
  }
  const vt = (d.vehicle_type as VehicleType) || fallbackVehicle;
  return {
    name: d.name || 'Dereva',
    vehicleLabel: VEHICLE_LABELS[vt] ?? d.vehicle_type ?? 'Bajaji',
    plateNumber: d.plate_number ?? 'T ———',
    rating: d.rating ?? 4.8,
    etaMinutes: d.eta_minutes ?? trip.driver_eta_minutes ?? 4,
  };
}
