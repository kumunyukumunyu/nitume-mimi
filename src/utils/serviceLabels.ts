import type {ServiceType, VehicleType} from '../constants/config';
import {STRINGS} from '../constants/strings';

const SERVICE_MAP: Record<ServiceType, keyof typeof STRINGS.services> = {
  personal_ride: 'personalRide',
  group_ride: 'groupRide',
  family_ride: 'familyRide',
  delivery: 'delivery',
};

const VEHICLE_LABELS: Record<VehicleType, string> = {
  pikipiki: 'Piki piki',
  bajaji: 'Bajaji',
  gari: 'Gari',
};

export function getServiceLabel(serviceType: string): string {
  const key = SERVICE_MAP[serviceType as ServiceType];
  if (key && STRINGS.services[key]) {
    return STRINGS.services[key];
  }
  return serviceType;
}

export function getVehicleLabel(vehicleType: string): string {
  return VEHICLE_LABELS[vehicleType as VehicleType] ?? vehicleType;
}
