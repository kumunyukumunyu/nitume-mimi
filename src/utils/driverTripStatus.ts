import {STRINGS} from '../constants/strings';

export type DriverActivePhase =
  | 'heading_pickup'
  | 'at_pickup'
  | 'in_progress'
  | 'completed';

export function mapStatusToDriverPhase(status: string): DriverActivePhase {
  switch (status) {
    case 'driver_found':
      return 'heading_pickup';
    case 'accepted':
      return 'at_pickup';
    case 'in_progress':
      return 'in_progress';
    case 'completed':
      return 'completed';
    default:
      return 'heading_pickup';
  }
}

export function driverPhaseLabel(phase: DriverActivePhase): string {
  switch (phase) {
    case 'heading_pickup':
      return STRINGS.driver.statusPickup;
    case 'at_pickup':
      return 'Mteja amesubiri — anza safari';
    case 'in_progress':
      return STRINGS.driver.statusInProgress;
    case 'completed':
      return STRINGS.driver.statusCompleted;
  }
}
