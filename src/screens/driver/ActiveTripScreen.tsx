/**
 * Safari hai — ramani, mteja, hatua za safari, vitendo vya dereva.
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {MapComponent} from '../../components/MapComponent';
import {PanicButton} from '../../components/PanicButton';
import {CustomButton} from '../../components/CustomButton';
import {DemoModeBanner} from '../../components/DemoModeBanner';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {DAR_ES_SALAAM} from '../../constants/config';
import type {LatLng} from '../../types/location';
import type {DriverStackParamList} from '../../navigation/DriverNavigator';
import {getTrip, type TripDetailResponse} from '../../api/trips';
import {
  updateDriverTripStatus,
  updateTripDriverLocation,
} from '../../api/drivers';
import {getApiErrorMessage, isNetworkError} from '../../api/apiClient';
import {
  driverPhaseLabel,
  mapStatusToDriverPhase,
  type DriverActivePhase,
} from '../../utils/driverTripStatus';
import {getDriverPositionFromTrip, parseCoord} from '../../utils/tripStatus';

type Props = NativeStackScreenProps<DriverStackParamList, 'ActiveTrip'>;

const POLL_MS = 2000;
const LOCATION_MS = 5000;

export const ActiveTripScreen: React.FC<Props> = ({navigation, route}) => {
  const {tripId} = route.params;
  const isDemo = tripId.startsWith('demo');

  const [loading, setLoading] = useState(true);
  const [trip, setTrip] = useState<TripDetailResponse | null>(null);
  const [phase, setPhase] = useState<DriverActivePhase>('heading_pickup');
  const [submitting, setSubmitting] = useState(false);
  const [liveBackend, setLiveBackend] = useState(false);
  const [driverPos, setDriverPos] = useState<LatLng>({
    latitude: DAR_ES_SALAAM.latitude - 0.012,
    longitude: DAR_ES_SALAAM.longitude - 0.015,
  });
  const demoProgress = useRef(0);

  const pickup: LatLng = useMemo(
    () => ({
      latitude:
        parseCoord(trip?.pickup_latitude) ?? DAR_ES_SALAAM.latitude - 0.008,
      longitude:
        parseCoord(trip?.pickup_longitude) ?? DAR_ES_SALAAM.longitude - 0.01,
    }),
    [trip],
  );

  const dropoff: LatLng = useMemo(
    () => ({
      latitude:
        parseCoord(trip?.dropoff_latitude) ?? DAR_ES_SALAAM.latitude + 0.01,
      longitude:
        parseCoord(trip?.dropoff_longitude) ?? DAR_ES_SALAAM.longitude + 0.012,
    }),
    [trip],
  );

  const mapDropoff = phase === 'heading_pickup' || phase === 'at_pickup' ? pickup : dropoff;

  const loadTrip = useCallback(async () => {
    if (isDemo) {
      setTrip({
        id: tripId,
        status: 'driver_found',
        service_type: 'personal_ride',
        vehicle_type: 'bajaji',
        pickup_address: 'Kinondoni, Dar es Salaam',
        dropoff_address: 'Posta, Dar es Salaam',
        distance_km: 5.2,
        estimated_fare: 7400,
        customer_name: 'Amina Juma',
        customer_phone_masked: '2557***890',
      });
      setPhase('heading_pickup');
      setLiveBackend(false);
      setLoading(false);
      return;
    }
    try {
      const data = await getTrip(tripId);
      setTrip(data);
      setPhase(mapStatusToDriverPhase(data.status));
      setDriverPos(prev => getDriverPositionFromTrip(data, prev));
      setLiveBackend(true);
    } catch (err) {
      if (isNetworkError(err)) {
        setLiveBackend(false);
      }
    } finally {
      setLoading(false);
    }
  }, [tripId, isDemo]);

  useEffect(() => {
    void loadTrip();
  }, [loadTrip]);

  useEffect(() => {
    if (loading || isDemo) {
      return;
    }
    const interval = setInterval(() => {
      void (async () => {
        try {
          const data = await getTrip(tripId);
          setTrip(data);
          setPhase(mapStatusToDriverPhase(data.status));
          setDriverPos(prev => getDriverPositionFromTrip(data, prev));
        } catch {
          // endelea
        }
      })();
    }, POLL_MS);
    return () => clearInterval(interval);
  }, [loading, isDemo, tripId]);

  useEffect(() => {
    if (loading || phase === 'completed') {
      return;
    }
    if (isDemo) {
      const interval = setInterval(() => {
        demoProgress.current = Math.min(1, demoProgress.current + 0.05);
        setDriverPos({
          latitude:
            pickup.latitude +
            (mapDropoff.latitude - pickup.latitude) * demoProgress.current,
          longitude:
            pickup.longitude +
            (mapDropoff.longitude - pickup.longitude) * demoProgress.current,
        });
      }, 1200);
      return () => clearInterval(interval);
    }
    const locInterval = setInterval(() => {
      void updateTripDriverLocation(tripId, driverPos.latitude, driverPos.longitude);
    }, LOCATION_MS);
    return () => clearInterval(locInterval);
  }, [loading, phase, isDemo, tripId, driverPos, pickup, mapDropoff]);

  const handleAction = async () => {
    if (phase === 'completed') {
      navigation.navigate('DriverTabs');
      return;
    }

    let action: 'arrived' | 'start' | 'complete' | null = null;
    if (phase === 'heading_pickup') {
      action = 'arrived';
    } else if (phase === 'at_pickup') {
      action = 'start';
    } else if (phase === 'in_progress') {
      action = 'complete';
    }

    if (!action) {
      return;
    }

    if (isDemo) {
      if (action === 'arrived') {
        setPhase('at_pickup');
      } else if (action === 'start') {
        setPhase('in_progress');
      } else {
        setPhase('completed');
        setTimeout(() => navigation.navigate('DriverTabs'), 1500);
      }
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateDriverTripStatus(tripId, action);
      setTrip(updated);
      setPhase(mapStatusToDriverPhase(updated.status));
      if (updated.status === 'completed') {
        Alert.alert(STRINGS.appName, STRINGS.driver.statusCompleted, [
          {text: 'Sawa', onPress: () => navigation.navigate('DriverTabs')},
        ]);
      }
    } catch (err) {
      Alert.alert(
        STRINGS.appName,
        getApiErrorMessage(err, 'Imeshindikana kusasisha hali.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const actionLabel = useMemo(() => {
    if (phase === 'heading_pickup') {
      return STRINGS.driver.arrived;
    }
    if (phase === 'at_pickup') {
      return STRINGS.driver.startTrip;
    }
    if (phase === 'in_progress') {
      return STRINGS.driver.finishTrip;
    }
    return 'Rudi Nyumbani';
  }, [phase]);

  const initials = (trip?.customer_name ?? 'Mteja')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  if (loading) {
    return (
      <SafeAreaView style={[globalStyles.container, styles.centered]}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
        <Text style={styles.loadingText}>Inapakia safari...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <View style={styles.topBar}>
        <Text style={styles.title}>{STRINGS.driver.activeTrip}</Text>
        <Text style={styles.phase}>{driverPhaseLabel(phase)}</Text>
        <Text style={styles.tripId}>#{tripId.slice(0, 12)}</Text>
      </View>

      <View style={styles.bannerWrap}>
        <DemoModeBanner mode={isDemo || !liveBackend ? 'demo' : 'live'} />
      </View>

      <MapComponent
        height={260}
        pickup={driverPos}
        dropoff={mapDropoff}
        showRoute
        routeCalculatedLabel={
          phase === 'in_progress' ? 'Unapeleka mteja' : 'Unaelekea kuchukua'
        }
      />

      <View style={styles.customerCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.customerInfo}>
          <Text style={styles.customerName}>{trip?.customer_name ?? 'Mteja'}</Text>
          <Text style={styles.customerPhone}>
            {trip?.customer_phone_masked ?? '07** *** ***'}
          </Text>
          <Text style={styles.pickupLabel}>Mahali pa kuchukua:</Text>
          <Text style={styles.pickupAddr}>{trip?.pickup_address}</Text>
        </View>
      </View>

      {phase === 'in_progress' && (
        <View style={styles.routeCard}>
          <Text style={styles.routeLabel}>Unapeleka mteja:</Text>
          <Text style={styles.routeDest}>{trip?.dropoff_address}</Text>
        </View>
      )}

      <View style={styles.stepRow}>
        {(['heading_pickup', 'at_pickup', 'in_progress', 'completed'] as const).map(
          (p, i) => (
            <View
              key={p}
              style={[
                styles.step,
                (['heading_pickup', 'at_pickup', 'in_progress', 'completed'].indexOf(
                  phase,
                ) >= i ||
                  phase === 'completed') &&
                  styles.stepActive,
              ]}
            />
          ),
        )}
      </View>

      <View style={styles.actions}>
        <CustomButton
          title={actionLabel}
          onPress={handleAction}
          loading={submitting}
          disabled={submitting}
          variant={phase === 'completed' ? 'secondary' : 'primary'}
        />
        <PanicButton tripId={tripId} style={styles.panic} />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  centered: {alignItems: 'center', justifyContent: 'center', flex: 1},
  loadingText: {
    marginTop: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  topBar: {
    padding: theme.spacing.md,
    backgroundColor: COLORS.primary,
  },
  title: {color: COLORS.white, fontSize: 20, fontWeight: '800'},
  phase: {
    color: COLORS.secondary,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  tripId: {color: 'rgba(255,255,255,0.8)', marginTop: 2, fontSize: 12},
  bannerWrap: {paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.sm},
  customerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    margin: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    padding: theme.spacing.md,
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadow.card,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {color: COLORS.white, fontWeight: '800'},
  customerInfo: {flex: 1, marginLeft: theme.spacing.md},
  customerName: {fontWeight: '800', fontSize: theme.fontSize.md},
  customerPhone: {color: COLORS.textSecondary, marginTop: 2, fontWeight: '600'},
  pickupLabel: {
    marginTop: 8,
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  pickupAddr: {
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
    fontSize: theme.fontSize.sm,
  },
  routeCard: {
    marginHorizontal: theme.spacing.md,
    padding: theme.spacing.md,
    backgroundColor: COLORS.mapOverlay,
    borderRadius: theme.borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  routeLabel: {color: COLORS.textSecondary, fontSize: theme.fontSize.sm},
  routeDest: {
    fontWeight: '800',
    color: COLORS.primary,
    fontSize: theme.fontSize.md,
    marginTop: 4,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  step: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  stepActive: {backgroundColor: COLORS.secondary},
  actions: {padding: theme.spacing.md, paddingTop: 0},
  panic: {marginTop: theme.spacing.md, alignSelf: 'center'},
});
