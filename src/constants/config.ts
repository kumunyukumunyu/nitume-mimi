/**
 * App-wide configuration constants.
 */

/** Map center — Dar es Salaam (street-level default zoom) */
export const DAR_ES_SALAAM = {
  latitude: -6.7924,
  longitude: 39.2083,
  latitudeDelta: 0.03,
  longitudeDelta: 0.03,
} as const;

/** Marker colours — pickup green, dropoff red */
export const MAP_PICKUP_COLOR = '#10B981';
export const MAP_DROPOFF_COLOR = '#EF4444';

/** Leaflet / UrlTile default zoom when centred on DSM */
export const MAP_DEFAULT_ZOOM = 15;

export type DarEsSalaamRegion = typeof DAR_ES_SALAAM;

/** OpenStreetMap — free tiles, no API key or billing */
export const MAP_PROVIDER_OSM = 'osm' as const;

/** Standard OSM tile server (see https://www.openstreetmap.org/copyright) */
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Aina za safari (chini ya huduma ya usafiri) */
export type ServiceType =
  | 'personal_ride'
  | 'group_ride'
  | 'family_ride'
  | 'delivery';

/** Chombo cha usafiri — huamua makadirio ya nauli */
export type VehicleType = 'pikipiki' | 'bajaji' | 'gari';

export const SERVICE_OPTIONS: {
  id: ServiceType;
  labelKey: keyof typeof import('./strings').STRINGS.services;
  baseFare: number;
  perKm: number;
  enabled: boolean;
}[] = [
  {
    id: 'personal_ride',
    labelKey: 'personalRide',
    baseFare: 3000,
    perKm: 800,
    enabled: true,
  },
  {
    id: 'group_ride',
    labelKey: 'groupRide',
    baseFare: 2800,
    perKm: 720,
    enabled: true,
  },
  {
    id: 'family_ride',
    labelKey: 'familyRide',
    baseFare: 3500,
    perKm: 850,
    enabled: true,
  },
  {
    id: 'delivery',
    labelKey: 'delivery',
    baseFare: 2500,
    perKm: 600,
    enabled: true,
  },
];

/** Vituo vya mfano — Dar es Salaam (pickup / dropoff / route) */
export function getDemoRoutePoints(
  center: {latitude: number; longitude: number} = DAR_ES_SALAAM,
) {
  return {
    pickup: {
      latitude: center.latitude + 0.008,
      longitude: center.longitude - 0.012,
    },
    dropoff: {
      latitude: center.latitude - 0.012,
      longitude: center.longitude + 0.015,
    },
  };
}

export const VEHICLE_OPTIONS: {
  id: VehicleType;
  labelKey: keyof typeof import('./strings').STRINGS.vehicles;
  icon: string;
  baseFareFactor: number;
  perKmFactor: number;
}[] = [
  {
    id: 'pikipiki',
    labelKey: 'pikipiki',
    icon: '🏍️',
    baseFareFactor: 0.7,
    perKmFactor: 0.75,
  },
  {
    id: 'bajaji',
    labelKey: 'bajaji',
    icon: '🛺',
    baseFareFactor: 0.9,
    perKmFactor: 0.88,
  },
  {
    id: 'gari',
    labelKey: 'gari',
    icon: '🚕',
    baseFareFactor: 1.15,
    perKmFactor: 1.1,
  },
];

/** Demo umbali hadi API ya njia iunganishwe */
export const DEMO_DISTANCE_KM = 6.5;

export const SERVICE_ICONS: Record<ServiceType, string> = {
  personal_ride: '🚗',
  group_ride: '👥',
  family_ride: '👨‍👩‍👧',
  delivery: '📦',
};
