import type {ServiceType, VehicleType} from '../constants/config';

export interface CalculateFareInput {
  serviceType: ServiceType;
  vehicleType: VehicleType;
  distanceKm: number;
  at?: Date;
}

export interface CalculateFareResult {
  amount: number;
  baseFare: number;
  perKmRate: number;
  distanceKm: number;
  serviceMultiplier: number;
  timeMultiplier: number;
  timeLabelKey: 'peak' | 'night' | 'midday' | 'normal';
}

const VEHICLE_PRICING: Record<VehicleType, {base: number; perKm: number}> = {
  pikipiki: {base: 1500, perKm: 400},
  bajaji: {base: 2000, perKm: 500},
  gari: {base: 3500, perKm: 700},
};

const SERVICE_MULTIPLIER: Record<ServiceType, number> = {
  personal_ride: 1,
  group_ride: 0.94,
  family_ride: 1.12,
  delivery: 1.06,
};

function getTimeMultiplier(at: Date = new Date()): {
  multiplier: number;
  labelKey: CalculateFareResult['timeLabelKey'];
} {
  const hour = at.getHours();
  if ((hour >= 7 && hour < 9) || (hour >= 17 && hour < 20)) {
    return {multiplier: 1.08, labelKey: 'peak'};
  }
  if (hour >= 22 || hour < 5) {
    return {multiplier: 1.05, labelKey: 'night'};
  }
  if (hour >= 11 && hour < 14) {
    return {multiplier: 1.03, labelKey: 'midday'};
  }
  return {multiplier: 1, labelKey: 'normal'};
}

export function calculateFare({
  serviceType,
  vehicleType,
  distanceKm,
  at,
}: CalculateFareInput): CalculateFareResult {
  const safeDistanceKm = Math.max(1, Number.isFinite(distanceKm) ? distanceKm : 1);
  const normalizedDistance = Math.round(safeDistanceKm * 10) / 10;
  const vehiclePricing = VEHICLE_PRICING[vehicleType];
  const serviceMultiplier = SERVICE_MULTIPLIER[serviceType];
  const {multiplier: timeMultiplier, labelKey: timeLabelKey} = getTimeMultiplier(at);

  const subtotal =
    (vehiclePricing.base + vehiclePricing.perKm * normalizedDistance) *
    serviceMultiplier;
  const amount = Math.round(subtotal * timeMultiplier);

  return {
    amount,
    baseFare: vehiclePricing.base,
    perKmRate: vehiclePricing.perKm,
    distanceKm: normalizedDistance,
    serviceMultiplier,
    timeMultiplier,
    timeLabelKey,
  };
}
