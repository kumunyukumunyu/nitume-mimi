/**
 * Fare estimate formatting for customer UI (Phase 0).
 */
import {STRINGS} from '../constants/strings';

export interface FareEstimateDisplay {
  amount: number;
  distanceKm: number;
  durationMin: number;
}

/** Example: Kadirio: TZS 2,800 | 6.5 km | 18 dk */
export function formatFareEstimateLine(
  estimate: FareEstimateDisplay,
): string {
  const tzs = estimate.amount.toLocaleString('sw-TZ');
  return `Kadirio: TZS ${tzs} | ${estimate.distanceKm} ${STRINGS.kilometers} | ${estimate.durationMin} ${STRINGS.minutesShort}`;
}
