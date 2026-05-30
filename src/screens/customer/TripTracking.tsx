/**
 * Trip tracking — live backend sync + demo fallback.
 */
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Animated, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Header} from '../../components/Header';
import {MapComponent} from '../../components/MapComponent';
import {PanicButton} from '../../components/PanicButton';
import {CustomButton} from '../../components/CustomButton';
import {DemoModeBanner} from '../../components/DemoModeBanner';
import {
  TripStatusTimeline,
  type TimelineStage,
} from '../../components/TripStatusTimeline';
import {DAR_ES_SALAAM} from '../../constants/config';
import {STRINGS} from '../../constants/strings';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {globalStyles} from '../../styles/globalStyles';
import type {LatLng} from '../../types/location';
import type {CustomerStackParamList} from '../../navigation/CustomerNavigator';
import {getTrip, isNetworkError, type TripDetailResponse} from '../../api/trips';
import {mapDriverFromTrip} from '../../utils/tripMappers';
import {
  getDriverPositionFromTrip,
  mapTripStatusToTimelineStage,
  stageLabelFromBackendStatus,
} from '../../utils/tripStatus';

type Props = NativeStackScreenProps<CustomerStackParamList, 'TripTracking'>;

const DEMO_FARE = 8200;
const POLL_MS = 2000;

const CUSTOMER_ORIGIN: LatLng = {
  latitude: DAR_ES_SALAAM.latitude - 0.0035,
  longitude: DAR_ES_SALAAM.longitude - 0.005,
};

const DESTINATION: LatLng = {
  latitude: DAR_ES_SALAAM.latitude + 0.011,
  longitude: DAR_ES_SALAAM.longitude + 0.012,
};

const DRIVER_START: LatLng = {
  latitude: DAR_ES_SALAAM.latitude - 0.015,
  longitude: DAR_ES_SALAAM.longitude - 0.018,
};

function interpolate(from: LatLng, to: LatLng, t: number): LatLng {
  return {
    latitude: from.latitude + (to.latitude - from.latitude) * t,
    longitude: from.longitude + (to.longitude - from.longitude) * t,
  };
}

function demoProgressToStage(progress: number): TimelineStage {
  if (progress < 0.38) {
    return 'driver_on_way';
  }
  if (progress < 0.5) {
    return 'arrived';
  }
  if (progress < 0.98) {
    return 'in_progress';
  }
  return 'completed';
}

function MapSkeleton() {
  const shimmer = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {toValue: 0.85, duration: 800, useNativeDriver: true}),
        Animated.timing(shimmer, {toValue: 0.4, duration: 800, useNativeDriver: true}),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  return (
    <Animated.View style={[styles.mapSkeleton, {opacity: shimmer}]}>
      <Text style={styles.mapSkeletonText}>Ramani inapakia...</Text>
    </Animated.View>
  );
}

export const TripTracking: React.FC<Props> = ({navigation, route}) => {
  const {tripId} = route.params;
  const isDemoTrip = tripId.startsWith('demo');

  const [isLoading, setIsLoading] = useState(true);
  const [isLiveBackend, setIsLiveBackend] = useState(false);
  const [hasTripError, setHasTripError] = useState(false);
  const [tripDetail, setTripDetail] = useState<TripDetailResponse | null>(null);
  const [driverInfo, setDriverInfo] = useState<{
    name: string;
    vehicleLabel: string;
    plateNumber: string;
    rating: number;
  }>({
    name: 'Kapela Mwakasege',
    vehicleLabel: 'Bajaji',
    plateNumber: 'T 732 CBU',
    rating: 4.8,
  });
  const [demoProgress, setDemoProgress] = useState(0);
  const [driverPosition, setDriverPosition] = useState<LatLng>(DRIVER_START);

  const pulse = useRef(new Animated.Value(1)).current;
  const liveDot = useRef(new Animated.Value(1)).current;

  const stage: TimelineStage = useMemo(() => {
    if (isLiveBackend && tripDetail) {
      return mapTripStatusToTimelineStage(tripDetail.status);
    }
    return demoProgressToStage(demoProgress);
  }, [isLiveBackend, tripDetail, demoProgress]);

  const statusTitle = useMemo(() => {
    if (isLiveBackend && tripDetail) {
      return stageLabelFromBackendStatus(tripDetail.status);
    }
    if (stage === 'driver_on_way') {
      return 'Dereva anakuja';
    }
    if (stage === 'arrived') {
      return 'Dereva amefika';
    }
    if (stage === 'in_progress') {
      return 'Safari inaendelea...';
    }
    return 'Safari imekamilika';
  }, [isLiveBackend, tripDetail, stage]);

  const etaMinutes = useMemo(() => {
    if (tripDetail?.driver_eta_minutes != null) {
      return tripDetail.driver_eta_minutes;
    }
    if (stage === 'completed') {
      return 0;
    }
    return Math.max(2, Math.round((1 - demoProgress) * 12));
  }, [tripDetail, stage, demoProgress]);

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);

    const load = async () => {
      if (isDemoTrip) {
        if (mounted) {
          setIsLiveBackend(false);
          setHasTripError(false);
          setIsLoading(false);
        }
        return;
      }

      try {
        const trip = await getTrip(tripId);
        if (!mounted) {
          return;
        }
        setTripDetail(trip);
        setDriverInfo(mapDriverFromTrip(trip, trip.vehicle_type as 'bajaji'));
        setDriverPosition(getDriverPositionFromTrip(trip, DRIVER_START));
        setIsLiveBackend(true);
        setHasTripError(false);
      } catch (err) {
        if (mounted) {
          setIsLiveBackend(false);
          setHasTripError(isNetworkError(err));
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    void load();
    return () => {
      mounted = false;
    };
  }, [tripId, isDemoTrip]);

  useEffect(() => {
    if (isLoading || stage === 'completed') {
      return;
    }

    if (isLiveBackend && !isDemoTrip) {
      const interval = setInterval(async () => {
        try {
          const trip = await getTrip(tripId);
          setTripDetail(trip);
          setDriverInfo(mapDriverFromTrip(trip, trip.vehicle_type as 'bajaji'));
          setDriverPosition(getDriverPositionFromTrip(trip, DRIVER_START));
        } catch {
          // endelea na data ya mwisho
        }
      }, POLL_MS);
      return () => clearInterval(interval);
    }

    const interval = setInterval(() => {
      setDemoProgress(prev => {
        const next = Math.min(1, prev + 0.028);
        setDriverPosition(
          next <= 0.5
            ? interpolate(DRIVER_START, CUSTOMER_ORIGIN, Math.min(next / 0.5, 1))
            : interpolate(CUSTOMER_ORIGIN, DESTINATION, Math.min((next - 0.5) / 0.5, 1)),
        );
        return next;
      });
    }, 1100);
    return () => clearInterval(interval);
  }, [isLoading, stage, isLiveBackend, isDemoTrip, tripId]);

  useEffect(() => {
    Animated.sequence([
      Animated.timing(pulse, {toValue: 1.02, duration: 220, useNativeDriver: true}),
      Animated.spring(pulse, {toValue: 1, friction: 6, useNativeDriver: true}),
    ]).start();
  }, [stage, pulse]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(liveDot, {toValue: 1.35, duration: 700, useNativeDriver: true}),
        Animated.timing(liveDot, {toValue: 1, duration: 700, useNativeDriver: true}),
      ]),
    );
    if (!isLoading && stage !== 'completed') {
      loop.start();
    }
    return () => loop.stop();
  }, [isLoading, stage, liveDot]);

  const paymentAmount =
    tripDetail?.final_fare ?? tripDetail?.estimated_fare ?? DEMO_FARE;

  useEffect(() => {
    if (stage !== 'completed' || tripDetail?.is_paid) {
      return;
    }
    const t = setTimeout(() => {
      navigation.navigate('Payment', {
        tripId,
        amount: paymentAmount,
      });
    }, 2200);
    return () => clearTimeout(t);
  }, [navigation, stage, tripId, tripDetail?.is_paid, paymentAmount]);

  const connectionMode =
    isDemoTrip || (!isLiveBackend && (hasTripError || !tripDetail)) ? 'demo' : 'live';

  return (
    <SafeAreaView style={globalStyles.container}>
      <Header title="Fuatilia Safari" showLogo={false} />
      <View style={styles.container}>
        <DemoModeBanner mode={connectionMode} />

        {isLoading ? (
          <View style={styles.centeredState}>
            <ActivityIndicator size="large" color={COLORS.secondary} />
            <Text style={styles.loadingText}>Tunapakia taarifa za safari...</Text>
            <MapSkeleton />
          </View>
        ) : (
          <>
            <Animated.View style={[styles.statusCard, {transform: [{scale: pulse}]}]}>
              <View style={styles.statusHeader}>
                <View style={styles.statusHeaderText}>
                  <Text style={styles.statusLabel}>Hali ya safari</Text>
                  <Text style={styles.statusValue}>{statusTitle}</Text>
                </View>
                {stage !== 'completed' && (
                  <View style={styles.liveWrap}>
                    <Animated.View
                      style={[styles.liveDot, {transform: [{scale: liveDot}]}]}
                    />
                    <Text style={styles.liveText}>
                      {isLiveBackend ? 'LIVE' : 'DEMO'}
                    </Text>
                  </View>
                )}
              </View>
              <TripStatusTimeline activeStage={stage} />
              <Text style={styles.tripCode}>Safari #{tripId.slice(0, 12)}</Text>
              {hasTripError && (
                <Text style={styles.warningText}>
                  Seva haipatikani — tunaonyesha ufuatiliaji wa mfano kwenye kifaa.
                </Text>
              )}
            </Animated.View>

            <MapComponent
              height={280}
              pickup={driverPosition}
              dropoff={DESTINATION}
              showRoute
              routeCalculatedLabel={
                isLiveBackend ? 'Dereva anasogea (live)' : 'Dereva yuko njiani'
              }
            />

            <View style={styles.driverCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {driverInfo.name.slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={styles.driverMeta}>
                <Text style={styles.driverName}>{driverInfo.name}</Text>
                <Text style={styles.driverSub}>
                  {driverInfo.vehicleLabel} • {driverInfo.plateNumber}
                </Text>
                <Text style={styles.driverSub}>
                  Ukadiriaji {driverInfo.rating.toFixed(1)} ★
                </Text>
                <Text style={styles.etaText}>
                  {stage === 'completed'
                    ? 'Umefika salama — asante kwa kutumia NITUME MIMI'
                    : `Muda wa kufika: dakika ${etaMinutes}`}
                </Text>
              </View>
            </View>

            <View style={styles.footerActions}>
              <PanicButton tripId={tripId} />
              {stage === 'completed' && !tripDetail?.is_paid && (
                <CustomButton
                  title="Nenda Malipo"
                  onPress={() =>
                    navigation.navigate('Payment', {
                      tripId,
                      amount: paymentAmount,
                    })
                  }
                  style={styles.payButton}
                />
              )}
              {stage === 'completed' && tripDetail?.is_paid && (
                <CustomButton
                  title={STRINGS.continueToRating}
                  onPress={() => navigation.navigate('Rating', {tripId})}
                  style={styles.payButton}
                />
              )}
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.md,
  },
  centeredState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  mapSkeleton: {
    width: '100%',
    height: 220,
    marginTop: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapSkeletonText: {
    color: COLORS.textSecondary,
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  statusHeaderText: {flex: 1},
  statusLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  statusValue: {
    marginTop: 4,
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  liveWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16,185,129,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.secondary,
  },
  liveText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#047857',
    letterSpacing: 0.5,
  },
  tripCode: {
    marginTop: 10,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  warningText: {
    marginTop: 8,
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  driverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: theme.spacing.md,
    ...theme.shadow.card,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 16,
  },
  driverMeta: {
    marginLeft: 12,
    flex: 1,
  },
  driverName: {
    fontSize: 18,
    color: COLORS.text,
    fontWeight: '800',
  },
  driverSub: {
    marginTop: 2,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  etaText: {
    marginTop: 6,
    fontSize: 14,
    color: COLORS.secondary,
    fontWeight: '800',
    lineHeight: 20,
  },
  footerActions: {
    gap: 10,
    paddingBottom: theme.spacing.sm,
  },
  payButton: {
    borderRadius: theme.borderRadius.lg,
    backgroundColor: COLORS.primary,
  },
});
