/**
 * Customer home — NITUME MIMI (Kiswahili UI).
 * Primary #1E3A8A · Accent #10B981 · OSM map · Dar es Salaam
 *
 * Single vertical ScrollView for main content (no nested VirtualizedLists).
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Animated,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {HomeHeader} from '../../components/HomeHeader';
import {ServiceChips} from '../../components/ServiceChips';
import {VehicleChips} from '../../components/VehicleChips';
import {LocationSearchField} from '../../components/LocationSearchField';
import {MapComponent} from '../../components/MapComponent';
import {CustomButton} from '../../components/CustomButton';
import {PanicButton} from '../../components/PanicButton';
import {
  TripConfirmationSheet,
  type DriverCardInfo,
  type TripConfirmationState,
} from '../../components/TripConfirmationSheet';
import {STRINGS} from '../../constants/strings';
import {
  DEMO_DISTANCE_KM,
  ServiceType,
  VehicleType,
} from '../../constants/config';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {globalStyles} from '../../styles/globalStyles';
import {checkBackendHealth} from '../../api/apiClient';
import {loginWithDemoOtp, isAuthenticated} from '../../api/auth';
import {
  cancelTrip,
  confirmTrip,
  estimateFare as estimateFareApi,
  isNetworkError,
  pollTripUntilDriverFound,
  requestTrip,
} from '../../api/trips';
import {mapDriverFromTrip} from '../../utils/tripMappers';
import {
  distanceKmBetween,
  estimateDurationMinutes,
} from '../../utils/geo';
import {geocodeAddress} from '../../api/nominatim';
import type {GeoPlace, LatLng} from '../../types/location';
import type {CustomerStackParamList} from '../../navigation/CustomerNavigator';
import {calculateFare} from '../../utils/calculateFare';
import {FareEstimateSkeleton} from '../../components/FareEstimateSkeleton';
import {
  DemoModeBanner,
  type AppConnectionMode,
} from '../../components/DemoModeBanner';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Home'>;

const MAP_HEIGHT = 380;

interface InfoPillProps {
  label: string;
  value: string;
  accent?: boolean;
}

function InfoPill({label, value, accent}: InfoPillProps) {
  return (
    <View style={[pillStyles.pill, accent && pillStyles.pillAccent]}>
      <Text style={pillStyles.label}>{label}</Text>
      <Text style={[pillStyles.value, accent && pillStyles.valueAccent]}>
        {value}
      </Text>
    </View>
  );
}

const pillStyles = StyleSheet.create({
  pill: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: COLORS.background,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillAccent: {
    backgroundColor: COLORS.mapOverlay,
    borderColor: COLORS.secondary,
    borderWidth: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  value: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  valueAccent: {color: COLORS.primary},
});

export const HomeScreen: React.FC<Props> = ({navigation}) => {
  const [serviceType, setServiceType] = useState<ServiceType>('personal_ride');
  const [vehicleType, setVehicleType] = useState<VehicleType>('bajaji');
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [pickupCoord, setPickupCoord] = useState<LatLng | null>(null);
  const [dropoffCoord, setDropoffCoord] = useState<LatLng | null>(null);
  const [geocoding, setGeocoding] = useState(false);
  const [fare, setFare] = useState<number | null>(null);
  const [distanceKm, setDistanceKm] = useState(DEMO_DISTANCE_KM);
  const [durationMin, setDurationMin] = useState<number | null>(null);
  const [timeConditionKey, setTimeConditionKey] = useState<keyof typeof STRINGS.timeConditions>('normal');
  const [submitting, setSubmitting] = useState(false);
  const [tripRequestId, setTripRequestId] = useState<string | null>(null);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [tripSheetState, setTripSheetState] =
    useState<TripConfirmationState>('waiting_driver');
  const [currentDriver, setCurrentDriver] = useState<DriverCardInfo>({
    name: 'Kapela M.',
    vehicleLabel: 'Bajaji',
    plateNumber: 'T 732 CBU',
    rating: 4.8,
    etaMinutes: 4,
  });

  const contentFade = useRef(new Animated.Value(0)).current;
  const contentSlide = useRef(new Animated.Value(24)).current;
  const farePulse = useRef(new Animated.Value(1)).current;
  const mapOverlayOpacity = useRef(new Animated.Value(0)).current;
  const routeReadyPulse = useRef(new Animated.Value(0)).current;
  const driverFoundTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tripStartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollCancelledRef = useRef(false);

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [usingDemoMode, setUsingDemoMode] = useState(false);
  const [pollingDriver, setPollingDriver] = useState(false);
  const [confirmingTrip, setConfirmingTrip] = useState(false);
  const [fareEstimating, setFareEstimating] = useState(false);

  const hasLocations =
    pickup.trim().length > 0 && dropoff.trim().length > 0;
  const canSubmit = hasLocations && !geocoding && !submitting;
  const hasMapRoute = Boolean(pickupCoord && dropoffCoord);

  const connectionMode: AppConnectionMode =
    backendOnline === null
      ? 'checking'
      : backendOnline && !usingDemoMode
        ? 'live'
        : 'demo';

  const vehicleLabelMap: Record<VehicleType, string> = useMemo(
    () => ({
      pikipiki: 'Piki piki',
      bajaji: 'Bajaji',
      gari: 'Gari',
    }),
    [],
  );

  const routeDistanceKm = useMemo(() => {
    if (!pickupCoord || !dropoffCoord) {
      return null;
    }
    return Math.round(distanceKmBetween(pickupCoord, dropoffCoord) * 10) / 10;
  }, [pickupCoord, dropoffCoord]);

  const routeDurationMin = useMemo(() => {
    if (routeDistanceKm == null) {
      return null;
    }
    return estimateDurationMinutes(routeDistanceKm, vehicleType);
  }, [routeDistanceKm, vehicleType]);

  useEffect(() => {
    if (routeDistanceKm != null) {
      setDistanceKm(routeDistanceKm);
      setDurationMin(routeDurationMin);
    }
  }, [routeDistanceKm, routeDurationMin]);

  useEffect(() => {
    Animated.timing(mapOverlayOpacity, {
      toValue: hasMapRoute ? 1 : 0,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [hasMapRoute, mapOverlayOpacity]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const online = await checkBackendHealth();
      if (mounted) {
        setBackendOnline(online);
      }
      if (online && !isAuthenticated()) {
        try {
          await loginWithDemoOtp('255700000000');
        } catch {
          // demo login optional
        }
      }
    })();
    return () => {
      mounted = false;
      pollCancelledRef.current = true;
      if (driverFoundTimer.current) {
        clearTimeout(driverFoundTimer.current);
      }
      if (tripStartTimer.current) {
        clearTimeout(tripStartTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasLocations || (pickupCoord && dropoffCoord)) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setGeocoding(true);
      try {
        const needsPickup = !pickupCoord && pickup.trim().length >= 3;
        const needsDropoff = !dropoffCoord && dropoff.trim().length >= 3;
        const [p, d] = await Promise.all([
          needsPickup ? geocodeAddress(pickup) : Promise.resolve(null),
          needsDropoff ? geocodeAddress(dropoff) : Promise.resolve(null),
        ]);
        if (cancelled) {
          return;
        }
        if (p) {
          setPickupCoord({latitude: p.latitude, longitude: p.longitude});
          if (p.label !== pickup) {
            setPickup(p.label);
          }
        }
        if (d) {
          setDropoffCoord({latitude: d.latitude, longitude: d.longitude});
          if (d.label !== dropoff) {
            setDropoff(d.label);
          }
        }
      } finally {
        if (!cancelled) {
          setGeocoding(false);
        }
      }
    }, 900);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pickup, dropoff, pickupCoord, dropoffCoord, hasLocations]);

  useEffect(() => {
    if (!pickupCoord || !dropoffCoord) {
      routeReadyPulse.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.timing(routeReadyPulse, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.spring(routeReadyPulse, {
        toValue: 0.85,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, [
    pickupCoord?.latitude,
    pickupCoord?.longitude,
    dropoffCoord?.latitude,
    dropoffCoord?.longitude,
    routeReadyPulse,
  ]);

  const handlePickupPlace = (place: GeoPlace | null) => {
    setPickupCoord(
      place
        ? {latitude: place.latitude, longitude: place.longitude}
        : null,
    );
  };

  const handleDropoffPlace = (place: GeoPlace | null) => {
    setDropoffCoord(
      place
        ? {latitude: place.latitude, longitude: place.longitude}
        : null,
    );
  };

  const effectiveDistanceKm = routeDistanceKm ?? distanceKm ?? DEMO_DISTANCE_KM;
  const localPricing = useMemo(
    () =>
      calculateFare({
        serviceType,
        vehicleType,
        distanceKm: effectiveDistanceKm,
      }),
    [serviceType, vehicleType, effectiveDistanceKm],
  );

  useEffect(() => {
    Animated.parallel([
      Animated.timing(contentFade, {toValue: 1, duration: 450, useNativeDriver: true}),
      Animated.spring(contentSlide, {
        toValue: 0,
        friction: 9,
        tension: 65,
        useNativeDriver: true,
      }),
    ]).start();
  }, [contentFade, contentSlide]);

  useEffect(() => {
    if (!hasLocations) {
      setFare(null);
      setTimeConditionKey('normal');
      return;
    }
    setFare(localPricing.amount);
    setTimeConditionKey(localPricing.timeLabelKey);
  }, [hasLocations, localPricing.amount, localPricing.timeLabelKey]);

  useEffect(() => {
    if (!hasLocations || !backendOnline) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setFareEstimating(true);
      try {
        const result = await estimateFareApi({
          service_type: serviceType,
          vehicle_type: vehicleType,
          pickup_address: pickup,
          dropoff_address: dropoff,
        });
        if (cancelled) {
          return;
        }
        setFare(result.estimated_fare);
        setDistanceKm(result.distance_km);
        setDurationMin(estimateDurationMinutes(result.distance_km, vehicleType));
      } catch {
        // Tumia makadirio ya ndani
      } finally {
        if (!cancelled) {
          setFareEstimating(false);
        }
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    hasLocations,
    backendOnline,
    serviceType,
    vehicleType,
    pickup,
    dropoff,
  ]);

  const displayAmount = fare ?? (hasLocations ? localPricing.amount : null);

  const tzsDisplay =
    displayAmount != null
      ? `TZS ${displayAmount.toLocaleString('sw-TZ')}`
      : '—';

  const distanceDisplay =
    routeDistanceKm != null
      ? `${routeDistanceKm} ${STRINGS.kilometers}`
      : hasLocations
        ? `${distanceKm} ${STRINGS.kilometers}`
        : '—';

  const durationDisplay =
    durationMin != null
      ? `${durationMin} ${STRINGS.minutesShort}`
      : routeDurationMin != null
        ? `${routeDurationMin} ${STRINGS.minutesShort}`
        : '—';

  useEffect(() => {
    if (displayAmount == null) {
      return;
    }
    Animated.sequence([
      Animated.timing(farePulse, {toValue: 1.03, duration: 90, useNativeDriver: true}),
      Animated.spring(farePulse, {toValue: 1, friction: 5, useNativeDriver: true}),
    ]).start();
  }, [displayAmount, farePulse]);

  const defaultDriverCard = useCallback(
    (): DriverCardInfo => ({
      name: 'Kapela Mwakasege',
      vehicleLabel: vehicleLabelMap[vehicleType],
      plateNumber: vehicleType === 'gari' ? 'T 511 DRV' : 'T 732 CBU',
      rating: 4.8,
      etaMinutes: vehicleType === 'gari' ? 6 : vehicleType === 'pikipiki' ? 3 : 4,
    }),
    [vehicleLabelMap, vehicleType],
  );

  const openRequestSheetDemo = useCallback(
    (requestId: string) => {
      setUsingDemoMode(true);
      setTripRequestId(requestId);
      setTripSheetState('waiting_driver');
      setCurrentDriver(defaultDriverCard());
      setSheetVisible(true);
      if (driverFoundTimer.current) {
        clearTimeout(driverFoundTimer.current);
      }
      driverFoundTimer.current = setTimeout(() => {
        setTripSheetState('driver_found');
      }, 3200);
    },
    [defaultDriverCard],
  );

  const openRequestSheetWithBackend = useCallback(
    (requestId: string) => {
      setUsingDemoMode(false);
      pollCancelledRef.current = false;
      setTripRequestId(requestId);
      setTripSheetState('waiting_driver');
      setCurrentDriver(defaultDriverCard());
      setSheetVisible(true);
      setPollingDriver(true);

      if (driverFoundTimer.current) {
        clearTimeout(driverFoundTimer.current);
      }

      void (async () => {
        try {
          const trip = await pollTripUntilDriverFound(requestId);
          if (pollCancelledRef.current) {
            return;
          }
          setCurrentDriver(mapDriverFromTrip(trip, vehicleType));
          setTripSheetState('driver_found');
        } catch (err) {
          if (!pollCancelledRef.current) {
            if (isNetworkError(err)) {
              Alert.alert(
                STRINGS.appName,
                'Muunganisho umekatika wakati wa kutafuta dereva. Tunaonyesha dereva wa mfano.',
              );
            }
            setTripSheetState('driver_found');
            setCurrentDriver(defaultDriverCard());
          }
        } finally {
          if (!pollCancelledRef.current) {
            setPollingDriver(false);
          }
        }
      })();
    },
    [defaultDriverCard, vehicleType],
  );

  const handleSendRequest = async () => {
    if (!hasLocations) {
      Alert.alert(STRINGS.appName, 'Tafadhali jaza mahali unapotokea na unapokwenda kwanza.');
      return;
    }
    if (geocoding) {
      Alert.alert(STRINGS.appName, 'Tunasubiri kuthibitisha maeneo kwenye ramani, tafadhali subiri kidogo.');
      return;
    }
    const estimated = fare ?? localPricing.amount;
    setSubmitting(true);
    try {
      const trip = await requestTrip({
        service_type: serviceType,
        vehicle_type: vehicleType,
        pickup_address: pickup,
        dropoff_address: dropoff,
        estimated_fare: estimated,
      });
      setBackendOnline(true);
      openRequestSheetWithBackend(String(trip.id));
    } catch (error) {
      if (isNetworkError(error)) {
        setBackendOnline(false);
        setUsingDemoMode(true);
        Alert.alert(
          STRINGS.appName,
          'Seva haijapatikana. Tunaendelea na mode ya majaribio (bila backend).',
        );
        openRequestSheetDemo(`demo-${Date.now()}`);
      } else {
        Alert.alert(
          STRINGS.appName,
          'Imeshindikana kutuma ombi. Jaribu tena.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const closeTripSheet = useCallback(() => {
    pollCancelledRef.current = true;
    if (driverFoundTimer.current) {
      clearTimeout(driverFoundTimer.current);
      driverFoundTimer.current = null;
    }
    if (tripStartTimer.current) {
      clearTimeout(tripStartTimer.current);
      tripStartTimer.current = null;
    }
    setSheetVisible(false);
    setTripSheetState('waiting_driver');
    setTripRequestId(null);
    setPollingDriver(false);
    setConfirmingTrip(false);
  }, []);

  const handleCancelRequest = useCallback(async () => {
    const id = tripRequestId;
    if (id && backendOnline && !id.startsWith('demo')) {
      try {
        await cancelTrip(id);
      } catch {
        // endelea kufunga sheet
      }
    }
    closeTripSheet();
  }, [tripRequestId, backendOnline, closeTripSheet]);

  const handleRejectDriver = useCallback(() => {
    void handleCancelRequest();
  }, [handleCancelRequest]);

  const handleConfirmTrip = useCallback(async () => {
    const id = tripRequestId ?? 'demo-trip-1';
    setConfirmingTrip(true);

    if (backendOnline && !usingDemoMode && !id.startsWith('demo')) {
      try {
        await confirmTrip(id);
      } catch (err) {
        Alert.alert(
          STRINGS.appName,
          isNetworkError(err)
            ? 'Hakuna mtandao. Safari itaendelea kwa mode ya majaribio kwenye kifaa.'
            : 'Imeshindikana kuthibitisha kwenye seva. Safari itaendelea kwa mode ya majaribio.',
        );
      }
    }

    setTripSheetState('trip_confirmed');
    setConfirmingTrip(false);

    if (tripStartTimer.current) {
      clearTimeout(tripStartTimer.current);
    }
    tripStartTimer.current = setTimeout(() => {
      closeTripSheet();
      navigation.navigate('TripTracking', {tripId: id});
    }, 1400);
  }, [
    tripRequestId,
    backendOnline,
    usingDemoMode,
    closeTripSheet,
    navigation,
  ]);

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <HomeHeader onProfilePress={() => navigation.navigate('Login')} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <Animated.View
          style={[
            styles.main,
            {opacity: contentFade, transform: [{translateY: contentSlide}]},
          ]}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces>
            <DemoModeBanner mode={connectionMode} />

            {/* CHAGUA HUDUMA — 2-column card grid (ServiceChips) */}
            <ServiceChips selectedId={serviceType} onSelect={setServiceType} />

            <VehicleChips selectedId={vehicleType} onSelect={setVehicleType} />

            <View style={styles.locationCard}>
              <LocationSearchField
                label={STRINGS.pickup}
                value={pickup}
                onChangeText={setPickup}
                coordinate={pickupCoord}
                onPlaceSelected={handlePickupPlace}
                placeholder={STRINGS.pickupPlaceholder}
                icon="📍"
                embedded
              />
              <View style={styles.locationDivider} />
              <LocationSearchField
                label={STRINGS.dropoff}
                value={dropoff}
                onChangeText={setDropoff}
                coordinate={dropoffCoord}
                onPlaceSelected={handleDropoffPlace}
                placeholder={STRINGS.dropoffPlaceholder}
                icon="🎯"
                embedded
              />
            </View>

            <View style={styles.mapSection}>
              <View style={styles.mapRouteGlow}>
                <MapComponent
                  height={MAP_HEIGHT}
                  pickup={pickupCoord}
                  dropoff={dropoffCoord}
                  showRoute={Boolean(pickupCoord && dropoffCoord)}
                  routeCalculatedLabel="Route imekokotwa"
                />
                <Animated.View
                  style={[
                    styles.mapRouteGlowRing,
                    {
                      opacity: routeReadyPulse,
                      transform: [
                        {
                          scale: routeReadyPulse.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.015],
                          }),
                        },
                      ],
                    },
                  ]}
                  pointerEvents="none"
                />
              </View>
              <Animated.View
                style={[styles.mapStatsBar, {opacity: mapOverlayOpacity}]}
                pointerEvents="none">
                <View style={styles.mapStat}>
                  <Text style={styles.mapStatLabel}>{STRINGS.metricDistance}</Text>
                  <Text style={styles.mapStatValue}>{distanceDisplay}</Text>
                </View>
                <View style={styles.mapStatDivider} />
                <View style={styles.mapStat}>
                  <Text style={styles.mapStatLabel}>
                    {STRINGS.estimatedDuration}
                  </Text>
                  <Text style={styles.mapStatValue}>{durationDisplay}</Text>
                </View>
              </Animated.View>
              {hasLocations && !hasMapRoute && !geocoding && (
                <Text style={styles.mapHint}>{STRINGS.mapRouteHint}</Text>
              )}
              {geocoding && (
                <Text style={styles.mapHint}>{STRINGS.loading}</Text>
              )}
            </View>

            <Animated.View
              style={[styles.fareCard, {transform: [{scale: farePulse}]}]}>
              <Text style={styles.fareTitle}>{STRINGS.fareInfoTitle}</Text>
              {geocoding && hasLocations ? (
                <>
                  <FareEstimateSkeleton />
                  <Text style={styles.fareHint}>
                    Tunakokotoa umbali na nauli...
                  </Text>
                </>
              ) : fareEstimating && hasLocations && connectionMode === 'live' ? (
                <>
                  <FareEstimateSkeleton />
                  <Text style={styles.fareHint}>
                    Tunapata makadirio kutoka kwa seva...
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.pillsRow}>
                    <InfoPill
                      label={STRINGS.metricDistance}
                      value={distanceDisplay}
                    />
                    <InfoPill
                      label={STRINGS.estimatedDuration}
                      value={durationDisplay}
                    />
                    <InfoPill
                      label={STRINGS.averageFare}
                      value={tzsDisplay}
                      accent
                    />
                  </View>
                  {hasLocations && displayAmount != null && (
                    <Text style={styles.timeNote}>
                      {STRINGS.timeConditions[timeConditionKey]}
                    </Text>
                  )}
                  {!hasLocations && (
                    <Text style={styles.fareHint}>{STRINGS.fareEmptyHint}</Text>
                  )}
                </>
              )}
            </Animated.View>
          </ScrollView>

          <View style={styles.footer}>
            <CustomButton
              title={STRINGS.sendRequest}
              onPress={handleSendRequest}
              loading={submitting}
              disabled={!canSubmit}
              style={styles.cta}
            />
            {geocoding ? (
              <Text style={[styles.submitHint, styles.submitHintActive]}>
                Tunathibitisha maeneo kwenye ramani...
              </Text>
            ) : !hasLocations ? (
              <Text style={styles.submitHint}>
                Jaza UNAPOTOKEA na UNAPOKWENDA ili kutuma ombi.
              </Text>
            ) : null}
          </View>
        </Animated.View>

        <PanicButton floating style={styles.panicFloating} />
      </KeyboardAvoidingView>

      <TripConfirmationSheet
        isVisible={sheetVisible}
        state={tripSheetState}
        driver={currentDriver}
        usingBackend={backendOnline === true && !usingDemoMode}
        isPollingDriver={pollingDriver}
        isConfirming={confirmingTrip}
        onCancelRequest={handleCancelRequest}
        onConfirmTrip={handleConfirmTrip}
        onRejectDriver={handleRejectDriver}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {flex: 1},
  main: {flex: 1, backgroundColor: COLORS.background},
  scroll: {flex: 1},
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
  },
  locationCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  locationDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: theme.spacing.xs,
  },
  mapSection: {marginBottom: theme.spacing.md, position: 'relative'},
  mapRouteGlow: {
    borderRadius: theme.borderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  mapRouteGlowRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: COLORS.secondary,
  },
  mapStatsBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: theme.borderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    ...theme.shadow.card,
  },
  mapStat: {flex: 1, alignItems: 'center'},
  mapStatDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  mapStatLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  mapStatValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  mapHint: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic',
  },
  fareCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderTopWidth: 4,
    borderTopColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  fareTitle: {
    fontSize: theme.fontSize.xs,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: theme.spacing.sm,
  },
  pillsRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  timeNote: {
    fontSize: theme.fontSize.xs,
    color: COLORS.secondary,
    fontWeight: '600',
    marginTop: theme.spacing.sm,
    lineHeight: 16,
  },
  fareHint: {
    fontSize: theme.fontSize.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
  footer: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    ...theme.shadow.card,
  },
  cta: {
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 18,
    backgroundColor: COLORS.secondary,
    ...theme.shadow.button,
  },
  submitHint: {
    marginTop: 8,
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: theme.fontSize.xs,
    fontStyle: 'italic',
  },
  submitHintActive: {
    color: COLORS.primary,
    fontWeight: '700',
    fontStyle: 'normal',
  },
  panicFloating: {
    position: 'absolute',
    right: theme.spacing.md,
    bottom: 100,
    zIndex: 300,
    elevation: 14,
  },
});
