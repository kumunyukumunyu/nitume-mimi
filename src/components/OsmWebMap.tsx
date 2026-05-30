/**
 * OpenStreetMap — Leaflet in WebView (Android). HQ tiles, route when both points set.
 */
import React, {useMemo, useRef} from 'react';
import {StyleSheet} from 'react-native';
import {WebView} from 'react-native-webview';
import {
  DAR_ES_SALAAM,
  MAP_DEFAULT_ZOOM,
  MAP_DROPOFF_COLOR,
  MAP_PICKUP_COLOR,
  OSM_TILE_URL,
} from '../constants/config';
import type {LatLng} from '../types/location';

export interface OsmMapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta?: number;
  longitudeDelta?: number;
}

interface OsmWebMapProps {
  height?: number;
  region?: OsmMapRegion;
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  showRoute?: boolean;
}

function deltaToZoom(delta: number): number {
  const clamped = Math.min(0.12, Math.max(0.02, delta));
  return Math.round(Math.log2(360 / clamped) - 1);
}

function buildLeafletHtml(
  region: OsmMapRegion,
  pickup: LatLng | null,
  dropoff: LatLng | null,
  showRoute: boolean,
): string {
  const tileUrl = OSM_TILE_URL;
  const hasBoth = Boolean(pickup && dropoff);
  const drawRoute = Boolean(hasBoth && showRoute);
  const defaultZoom = deltaToZoom(region.latitudeDelta ?? 0.03);
  const centerLat = region.latitude;
  const centerLon = region.longitude;

  const markersJs =
    hasBoth && pickup && dropoff
      ? `
      const pickupMarker = L.circleMarker([${pickup.latitude}, ${pickup.longitude}], {
        radius: 11, color: '${MAP_PICKUP_COLOR}', weight: 3,
        fillColor: '${MAP_PICKUP_COLOR}', fillOpacity: 1
      }).addTo(map);
      pickupMarker.bindPopup('<b>Unapotokea</b>');
      const dropoffMarker = L.circleMarker([${dropoff.latitude}, ${dropoff.longitude}], {
        radius: 11, color: '${MAP_DROPOFF_COLOR}', weight: 3,
        fillColor: '${MAP_DROPOFF_COLOR}', fillOpacity: 1
      }).addTo(map);
      dropoffMarker.bindPopup('<b>Unapokwenda</b>');
    `
      : '';

  const routeJs = drawRoute
    ? `
    const route = L.polyline(
      [[${pickup!.latitude}, ${pickup!.longitude}], [${dropoff!.latitude}, ${dropoff!.longitude}]],
      { color: '${MAP_PICKUP_COLOR}', weight: 6, opacity: 0.92, lineCap: 'round' }
    ).addTo(map);
    route._path && route._path.setAttribute('stroke-dasharray', '10 6');
    const bounds = L.latLngBounds([
      [${pickup!.latitude}, ${pickup!.longitude}],
      [${dropoff!.latitude}, ${dropoff!.longitude}]
    ]);
    map.flyToBounds(bounds, { padding: [48, 48], duration: 0.85, maxZoom: 17 });
    `
    : `
    map.setView([${centerLat}, ${centerLon}], ${MAP_DEFAULT_ZOOM});
    `;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; }
    .leaflet-control-attribution { font-size: 9px !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    const map = L.map('map', { zoomControl: true, attributionControl: true });
    L.tileLayer('${tileUrl}', {
      maxZoom: 19,
      minZoom: 10,
      tileSize: 256,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    ${markersJs}
    ${routeJs}
  </script>
</body>
</html>`;
}

export const OsmWebMap: React.FC<OsmWebMapProps> = ({
  height = 380,
  region = DAR_ES_SALAAM,
  pickup = null,
  dropoff = null,
  showRoute = true,
}) => {
  const webRef = useRef<WebView>(null);

  const mapKey = useMemo(
    () =>
      [
        region.latitude.toFixed(5),
        region.longitude.toFixed(5),
        pickup?.latitude,
        pickup?.longitude,
        dropoff?.latitude,
        dropoff?.longitude,
        showRoute,
      ].join('|'),
    [region, pickup, dropoff, showRoute],
  );

  const html = useMemo(
    () => buildLeafletHtml(region, pickup, dropoff, showRoute),
    [mapKey, region, pickup, dropoff, showRoute],
  );

  return (
    <WebView
      ref={webRef}
      key={mapKey}
      style={[styles.map, {height}]}
      originWhitelist={['*']}
      source={{html}}
      scrollEnabled={false}
      nestedScrollEnabled
      javaScriptEnabled
      domStorageEnabled
      cacheEnabled
    />
  );
};

const styles = StyleSheet.create({
  map: {width: '100%', backgroundColor: '#e8f4fc'},
});
