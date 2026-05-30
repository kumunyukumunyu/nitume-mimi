/**
 * Makadirio ya nauli — huduma + chombo + hali ya wakati (demo).
 */
import type {ServiceType, VehicleType} from '../constants/config';
import {SERVICE_OPTIONS, VEHICLE_OPTIONS} from '../constants/config';

export interface FarePricingInput {
  serviceType: ServiceType;
  vehicleType: VehicleType;
  distanceKm: number;
  at?: Date;
}

export interface FarePricingResult {
  amount: number;
  durationMin: number;
  timeLabelKey: keyof typeof import('../constants/strings').STRINGS.timeConditions;
  timeMultiplier: number;
}

/** Saa za msongamano / usiku — makadirio yanabadilika kulingana na wakati */
export function getTimeOfDayMultiplier(at: Date = new Date()): {
  multiplier: number;
  labelKey: FarePricingResult['timeLabelKey'];
} {
  const hour = at.getHours();
  if ((hour >= 7 && hour < 9) || (hour >= 17 && hour < 20)) {
    return {multiplier: 1.25, labelKey: 'peak'};
  }
  if (hour >= 22 || hour < 5) {
    return {multiplier: 1.12, labelKey: 'night'};
  }
  if (hour >= 11 && hour < 14) {
    return {multiplier: 1.08, labelKey: 'midday'};
  }
  return {multiplier: 1, labelKey: 'normal'};
}

export function estimateDurationMin(distanceKm: number, vehicleType: VehicleType): number {
  const speed =
    vehicleType === 'pikipiki' ? 28 : vehicleType === 'bajaji' ? 22 : 32;
  return Math.max(5, Math.round((distanceKm / speed) * 60));
}

export function computeFareEstimate(input: FarePricingInput): FarePricingResult {
  const service = SERVICE_OPTIONS.find(s => s.id === input.serviceType)!;
  const vehicle = VEHICLE_OPTIONS.find(v => v.id === input.vehicleType)!;
  const {multiplier: timeMultiplier, labelKey: timeLabelKey} =
    getTimeOfDayMultiplier(input.at);

  const base = service.baseFare * vehicle.baseFareFactor;
  const variable = Math.round(
    service.perKm * vehicle.perKmFactor * input.distanceKm,
  );
  const amount = Math.round((base + variable) * timeMultiplier);

  return {
    amount,
    durationMin: estimateDurationMin(input.distanceKm, input.vehicleType),
    timeLabelKey,
    timeMultiplier,
  };
}
