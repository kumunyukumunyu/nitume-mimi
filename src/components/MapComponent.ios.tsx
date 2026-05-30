/**
 * OpenStreetMap map — iOS.
 * Apple Maps base + UrlTile (tile.openstreetmap.org). No Google provider.
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import MapView, {Marker, Polyline, Region, UrlTile} from 'react-native-maps';
import {
  DAR_ES_SALAAM,
  MAP_DROPOFF_COLOR,
  MAP_PICKUP_COLOR,
  MAP_PROVIDER_OSM,
  OSM_TILE_URL,
} from '../constants/config';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import type {LatLng} from '../types/location';
import {getRegionForCoordinates} from '../utils/geo';

export interface MapComponentProps {
  height?: number;
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  showRoute?: boolean;
  region?: Region;
  routeCalculatedLabel?: string;
}

export const MAP_PROVIDER = MAP_PROVIDER_OSM;

const FIT_PADDING = {top: 72, right: 56, bottom: 56, left: 56};

function MapPin({color}: {color: string}) {
  return (
    <View style={styles.pinWrap}>
      <View style={[styles.pinRing, {borderColor: color}]}>
        <View style={[styles.pinDot, {backgroundColor: color}]} />
      </View>
    </View>
  );
}

export const MapComponent: React.FC<MapComponentProps> = ({
  height = 380,
  pickup = null,
  dropoff = null,
  showRoute = true,
  region: regionProp,
  routeCalculatedLabel = STRINGS.routeCalculated,
}) => {
  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const routeLabelOpacity = useRef(new Animated.Value(0)).current;
  const routeLabelScale = useRef(new Animated.Value(0.92)).current;

  const hasBothPoints = Boolean(pickup && dropoff);
  const hasRoute = Boolean(showRoute && hasBothPoints);

  const initialRegion = useMemo(
    () =>
      regionProp ??
      getRegionForCoordinates(
        hasBothPoints ? pickup : null,
        hasBothPoints ? dropoff : null,
        DAR_ES_SALAAM,
      ),
    [regionProp, pickup, dropoff, hasBothPoints],
  );

  const fitMapToRoute = useCallback(() => {
    if (!mapRef.current || !pickup || !dropoff) {
      return;
    }
    mapRef.current.fitToCoordinates([pickup, dropoff], {
      edgePadding: FIT_PADDING,
      animated: true,
    });
  }, [pickup, dropoff]);

  useEffect(() => {
    if (!mapReady || !hasBothPoints) {
      return;
    }
    const timer = setTimeout(fitMapToRoute, 180);
    return () => clearTimeout(timer);
  }, [
    mapReady,
    hasBothPoints,
    pickup?.latitude,
    pickup?.longitude,
    dropoff?.latitude,
    dropoff?.longitude,
    fitMapToRoute,
  ]);

  useEffect(() => {
    Animated.timing(overlayOpacity, {
      toValue: hasRoute ? 1 : 0,
      duration: hasRoute ? 420 : 260,
      useNativeDriver: true,
    }).start();
  }, [hasRoute, overlayOpacity]);

  useEffect(() => {
    if (!hasRoute) {
      routeLabelOpacity.setValue(0);
      routeLabelScale.setValue(0.92);
      return;
    }
    Animated.parallel([
      Animated.timing(routeLabelOpacity, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }),
      Animated.spring(routeLabelScale, {
        toValue: 1,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [hasRoute, routeLabelOpacity, routeLabelScale]);

  return (
    <View style={[styles.container, {height}]}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType="none"
        initialRegion={initialRegion}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        loadingEnabled
        onMapReady={() => setMapReady(true)}>
        <UrlTile
          urlTemplate={OSM_TILE_URL}
          maximumZ={19}
          minimumZ={10}
          tileSize={256}
          zIndex={-1}
          shouldReplaceMapContent
        />
        {hasRoute && pickup && dropoff && (
          <Polyline
            coordinates={[pickup, dropoff]}
            strokeColor={COLORS.primary}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
            geodesic
          />
        )}
        {hasBothPoints && pickup && (
          <Marker
            coordinate={pickup}
            title={STRINGS.pickup}
            identifier="pickup"
            anchor={{x: 0.5, y: 0.5}}
            tracksViewChanges={false}>
            <MapPin color={MAP_PICKUP_COLOR} />
          </Marker>
        )}
        {hasBothPoints && dropoff && (
          <Marker
            coordinate={dropoff}
            title={STRINGS.dropoff}
            identifier="dropoff"
            anchor={{x: 0.5, y: 0.5}}
            tracksViewChanges={false}>
            <MapPin color={MAP_DROPOFF_COLOR} />
          </Marker>
        )}
      </MapView>

      <Animated.View
        style={[styles.routePulse, {opacity: overlayOpacity}]}
        pointerEvents="none"
      />

      {hasRoute && (
        <Animated.View
          style={[
            styles.routeBadge,
            {
              opacity: routeLabelOpacity,
              transform: [{scale: routeLabelScale}],
            },
          ]}
          pointerEvents="none">
          <Text style={styles.routeBadgeText}>{routeCalculatedLabel}</Text>
        </Animated.View>
      )}

      <Text style={styles.attribution} pointerEvents="none">
        {STRINGS.osmAttribution}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.mapOverlay,
  },
  map: {flex: 1, width: '100%'},
  pinWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
  },
  pinRing: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  pinDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  routePulse: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: 'transparent',
  },
  routeBadge: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.md,
    ...theme.shadow.card,
  },
  routeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  attribution: {
    position: 'absolute',
    bottom: 4,
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 9,
    color: COLORS.textSecondary,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
});
