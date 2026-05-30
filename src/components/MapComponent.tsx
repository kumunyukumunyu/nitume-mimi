/**
 * OpenStreetMap map — Android (default).
 * Leaflet + tile.openstreetmap.org via WebView — no Google Maps SDK.
 */
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {OsmWebMap} from './OsmWebMap';
import {
  DAR_ES_SALAAM,
  MAP_PROVIDER_OSM,
} from '../constants/config';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import type {LatLng} from '../types/location';
import {getRegionForCoordinates} from '../utils/geo';
import type {OsmMapRegion} from './OsmWebMap';

export interface MapComponentProps {
  height?: number;
  pickup?: LatLng | null;
  dropoff?: LatLng | null;
  showRoute?: boolean;
  region?: OsmMapRegion;
  routeCalculatedLabel?: string;
}

/** App-level OSM provider id (not a react-native-maps enum). */
export const MAP_PROVIDER = MAP_PROVIDER_OSM;

export const MapComponent: React.FC<MapComponentProps> = ({
  height = 380,
  pickup = null,
  dropoff = null,
  showRoute = true,
  region: regionProp,
  routeCalculatedLabel = 'Route imekokotwa',
}) => {
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const routeLabelOpacity = useRef(new Animated.Value(0)).current;
  const routeLabelScale = useRef(new Animated.Value(0.92)).current;
  const routeDrawProgress = useRef(new Animated.Value(0)).current;

  const [activePickup, setActivePickup] = useState<LatLng | null>(null);
  const [activeDropoff, setActiveDropoff] = useState<LatLng | null>(null);
  const [routeReady, setRouteReady] = useState(false);

  const hasRoute = Boolean(showRoute && routeReady && activePickup && activeDropoff);

  useEffect(() => {
    if (showRoute && pickup && dropoff) {
      setActivePickup(pickup);
      setActiveDropoff(dropoff);
      setRouteReady(true);
      return;
    }
    setRouteReady(false);
    setActivePickup(null);
    setActiveDropoff(null);
  }, [
    showRoute,
    pickup?.latitude,
    pickup?.longitude,
    dropoff?.latitude,
    dropoff?.longitude,
    pickup,
    dropoff,
  ]);

  const mapRegion = useMemo(
    () =>
      regionProp ??
      getRegionForCoordinates(
        hasRoute ? activePickup : null,
        hasRoute ? activeDropoff : null,
        DAR_ES_SALAAM,
      ),
    [regionProp, hasRoute, activePickup, activeDropoff],
  );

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
      routeDrawProgress.setValue(0);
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
      Animated.timing(routeDrawProgress, {
        toValue: 1,
        duration: 520,
        useNativeDriver: true,
      }),
    ]).start();
  }, [hasRoute, routeLabelOpacity, routeLabelScale, routeDrawProgress]);

  return (
    <View style={[styles.container, {height}]}>
      <OsmWebMap
        height={height}
        region={mapRegion}
        pickup={hasRoute ? activePickup : null}
        dropoff={hasRoute ? activeDropoff : null}
        showRoute={hasRoute}
      />

      <Animated.View
        style={[
          styles.routePulse,
          {
            opacity: overlayOpacity,
            transform: [
              {
                scale: routeDrawProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1.02, 1],
                }),
              },
            ],
          },
        ]}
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
