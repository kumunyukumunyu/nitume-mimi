/** Geographic point for map / routing */
export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface GeoPlace extends LatLng {
  label: string;
  placeId?: number;
}
