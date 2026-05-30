/**
 * OpenStreetMap Nominatim — free geocoding (Tanzania / Dar es Salaam).
 * @see https://operations.osmfoundation.org/policies/nominatim/
 */
import type {GeoPlace} from '../types/location';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'NitumeMimi/1.0 (contact@nitumemimi.local)';

/** Bias search toward Dar es Salaam */
const DSM_VIEWBOX = '38.9,-7.2,39.5,-6.6';

export interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

let lastRequestAt = 0;

async function throttle(): Promise<void> {
  const wait = 1100 - (Date.now() - lastRequestAt);
  if (wait > 0) {
    await new Promise(r => setTimeout(r, wait));
  }
  lastRequestAt = Date.now();
}

async function nominatimFetch(path: string): Promise<unknown> {
  await throttle();
  const res = await fetch(`${NOMINATIM_BASE}${path}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': USER_AGENT,
    },
  });
  if (!res.ok) {
    throw new Error(`Nominatim ${res.status}`);
  }
  return res.json();
}

export async function searchPlaces(query: string): Promise<GeoPlace[]> {
  const q = query.trim();
  if (q.length < 3) {
    return [];
  }
  const params = new URLSearchParams({
    q: `${q}, Dar es Salaam, Tanzania`,
    format: 'json',
    addressdetails: '0',
    limit: '6',
    countrycodes: 'tz',
    viewbox: DSM_VIEWBOX,
    bounded: '1',
  });
  const data = (await nominatimFetch(
    `/search?${params.toString()}`,
  )) as NominatimResult[];
  return data.map(row => ({
    label: shortenDisplayName(row.display_name),
    latitude: parseFloat(row.lat),
    longitude: parseFloat(row.lon),
    placeId: row.place_id,
  }));
}

export async function geocodeAddress(address: string): Promise<GeoPlace | null> {
  const results = await searchPlaces(address);
  return results[0] ?? null;
}

function shortenDisplayName(full: string): string {
  const parts = full.split(',').map(p => p.trim());
  if (parts.length <= 3) {
    return full;
  }
  return parts.slice(0, 3).join(', ');
}
