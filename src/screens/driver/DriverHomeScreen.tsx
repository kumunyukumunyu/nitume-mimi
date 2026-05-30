/**
 * Dashibodi ya dereva — mtandaoni, maombi kutoka backend, mapato ya leo.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useNavigation, CompositeNavigationProp} from '@react-navigation/native';
import type {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {Header} from '../../components/Header';
import {CustomButton} from '../../components/CustomButton';
import {DemoModeBanner, type AppConnectionMode} from '../../components/DemoModeBanner';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {DAR_ES_SALAAM} from '../../constants/config';
import {checkBackendHealth, getApiErrorMessage, isNetworkError} from '../../api/apiClient';
import {loginWithDemoOtp} from '../../api/auth';
import {DEMO_DRIVER_PHONE} from '../../api/config';
import {
  acceptTrip,
  fetchDriverEarnings,
  fetchDriverProfile,
  fetchTripRequests,
  rejectTrip,
  updateDriverAvailability,
  type DriverTripRequest,
} from '../../api/drivers';
import {getServiceLabel, getVehicleLabel} from '../../utils/serviceLabels';
import type {
  DriverStackParamList,
  DriverTabParamList,
} from '../../navigation/DriverNavigator';

type DriverHomeNav = CompositeNavigationProp<
  BottomTabNavigationProp<DriverTabParamList, 'DriverHomeTab'>,
  NativeStackNavigationProp<DriverStackParamList>
>;

const POLL_MS = 4000;

const DEMO_REQUESTS: DriverTripRequest[] = [
  {
    id: 'demo-req-1',
    status: 'searching',
    service_type: 'personal_ride',
    vehicle_type: 'bajaji',
    pickup_address: 'Kinondoni, Dar es Salaam',
    dropoff_address: 'Posta, Dar es Salaam',
    distance_km: 5.2,
    estimated_fare: 7400,
    customer_name: 'Amina Juma',
    customer_phone_masked: '2557***890',
  },
  {
    id: 'demo-req-2',
    status: 'searching',
    service_type: 'delivery',
    vehicle_type: 'bajaji',
    pickup_address: 'Ubungo, Dar es Salaam',
    dropoff_address: 'Mwenge, Dar es Salaam',
    distance_km: 4.1,
    estimated_fare: 5200,
    customer_name: 'Hassan M.',
    customer_phone_masked: '2557***112',
  },
];

function RequestCard({
  req,
  onOpen,
  onAccept,
  onReject,
  busy,
}: {
  req: DriverTripRequest;
  onOpen: () => void;
  onAccept: () => void;
  onReject: () => void;
  busy: boolean;
}) {
  const route = `${req.pickup_address} → ${req.dropoff_address}`;
  const km =
    typeof req.distance_km === 'string'
      ? parseFloat(req.distance_km)
      : req.distance_km;

  return (
    <View style={styles.requestCard}>
      <Text style={styles.requestRoute} onPress={onOpen}>
        {route}
      </Text>
      <Text style={styles.requestMeta}>
        {getServiceLabel(req.service_type)} • {getVehicleLabel(req.vehicle_type)}
      </Text>
      <Text style={styles.requestCustomer}>
        {req.customer_name} • {req.customer_phone_masked}
      </Text>
      <View style={styles.requestFooter}>
        <View>
          <Text style={styles.requestFare}>
            TZS {req.estimated_fare.toLocaleString('sw-TZ')}
          </Text>
          <Text style={styles.requestEta}>
            {km} km • {STRINGS.driver.requestExpires}
          </Text>
        </View>
      </View>
      <View style={styles.requestActions}>
        <CustomButton
          title={STRINGS.driver.acceptRequest}
          onPress={onAccept}
          loading={busy}
          disabled={busy}
          style={styles.acceptBtn}
        />
        <CustomButton
          title={STRINGS.driver.rejectRequest}
          onPress={onReject}
          variant="outline"
          disabled={busy}
          style={styles.rejectBtn}
        />
      </View>
    </View>
  );
}

export const DriverHomeScreen: React.FC = () => {
  const navigation = useNavigation<DriverHomeNav>();
  const [isOnline, setIsOnline] = useState(false);
  const [isVerified, setIsVerified] = useState(true);
  const [requests, setRequests] = useState<DriverTripRequest[]>([]);
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [todayTrips, setTodayTrips] = useState(0);
  const [rating, setRating] = useState(4.8);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [usingDemo, setUsingDemo] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const connectionMode: AppConnectionMode =
    backendOnline === null
      ? 'checking'
      : backendOnline && !usingDemo
        ? 'live'
        : 'demo';

  const loadData = useCallback(async () => {
    try {
      const [reqs, earnings, profile] = await Promise.all([
        fetchTripRequests(),
        fetchDriverEarnings(),
        fetchDriverProfile(),
      ]);
      setRequests(reqs);
      setTodayEarnings(earnings.today_net);
      setTodayTrips(earnings.today_trips);
      setRating(Number(profile.rating) || 4.8);
      setIsVerified(profile.is_verified);
      setIsOnline(profile.is_verified ? profile.is_available : false);
      setBackendOnline(true);
      setUsingDemo(false);
    } catch (err) {
      if (isNetworkError(err)) {
        setBackendOnline(false);
        setUsingDemo(true);
        setIsVerified(true);
        setRequests(DEMO_REQUESTS);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const online = await checkBackendHealth();
      if (!mounted) {
        return;
      }
      setBackendOnline(online);
      if (online) {
        try {
          await loginWithDemoOtp(DEMO_DRIVER_PHONE);
        } catch {
          // endelea
        }
      }
      await loadData();
      if (mounted) {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadData]);

  useEffect(() => {
    if (!isOnline || loading) {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
      return;
    }
    pollRef.current = setInterval(() => {
      void loadData();
    }, POLL_MS);
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
      }
    };
  }, [isOnline, loading, loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleOnlineToggle = async (value: boolean) => {
    if (value && !isVerified && !usingDemo) {
      Alert.alert(STRINGS.appName, STRINGS.driver.kycBlockedOnline);
      return;
    }
    setIsOnline(value);
    if (usingDemo) {
      return;
    }
    try {
      await updateDriverAvailability(value, {
        latitude: DAR_ES_SALAAM.latitude,
        longitude: DAR_ES_SALAAM.longitude,
      });
    } catch {
      Alert.alert(STRINGS.appName, 'Imeshindikana kusasisha hali mtandaoni.');
      setIsOnline(!value);
    }
  };

  const handleAccept = (req: DriverTripRequest) => {
    Alert.alert(STRINGS.driver.acceptRequest, STRINGS.driver.confirmAccept, [
      {text: STRINGS.driver.no, style: 'cancel'},
      {
        text: STRINGS.driver.yes,
        onPress: async () => {
          if (req.id.startsWith('demo')) {
            navigation.navigate('ActiveTrip', {tripId: req.id});
            return;
          }
          setActionId(req.id);
          try {
            await acceptTrip(req.id);
            navigation.navigate('ActiveTrip', {tripId: req.id});
          } catch (err) {
            Alert.alert(
              STRINGS.appName,
              getApiErrorMessage(err, 'Imeshindikana kukubali ombi.'),
            );
          } finally {
            setActionId(null);
            void loadData();
          }
        },
      },
    ]);
  };

  const handleReject = (req: DriverTripRequest) => {
    Alert.alert(STRINGS.driver.rejectRequest, STRINGS.driver.confirmReject, [
      {text: STRINGS.driver.no, style: 'cancel'},
      {
        text: STRINGS.driver.yes,
        style: 'destructive',
        onPress: async () => {
          if (req.id.startsWith('demo')) {
            setRequests(prev => prev.filter(r => r.id !== req.id));
            return;
          }
          setActionId(req.id);
          try {
            await rejectTrip(req.id);
            void loadData();
          } catch (err) {
            Alert.alert(
              STRINGS.appName,
              getApiErrorMessage(err, 'Imeshindikana kukataa.'),
            );
          } finally {
            setActionId(null);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <Header title={STRINGS.driver.homeTitle} showLogo={false} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        <DemoModeBanner mode={connectionMode} />

        {!isVerified && !usingDemo && (
          <View style={styles.kycBanner}>
            <Text style={styles.kycBannerText}>{STRINGS.driver.kycNotVerified}</Text>
          </View>
        )}

        <View
          style={[
            styles.onlineRow,
            isOnline ? styles.onlineRowActive : styles.onlineRowOff,
          ]}>
          <View style={styles.onlineTextWrap}>
            <View style={styles.onlineTitleRow}>
              <View
                style={[
                  styles.statusDot,
                  {backgroundColor: isOnline ? COLORS.secondary : COLORS.error},
                ]}
              />
              <Text style={styles.onlineLabel}>
                {isOnline ? STRINGS.driver.online : STRINGS.driver.offline}
              </Text>
            </View>
            <Text style={styles.onlineHint}>
              {isOnline
                ? 'Unapokea maombi mapya kutoka kwa wateja'
                : 'Hutapokea maombi hadi uwashe'}
            </Text>
          </View>
          <Switch
            value={isOnline}
            onValueChange={handleOnlineToggle}
            trackColor={{false: COLORS.border, true: COLORS.secondary}}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={styles.statsRow}>
          <View style={[styles.statCard, styles.statPrimary]}>
            <Text style={styles.statLabelOnPrimary}>{STRINGS.driver.earnings}</Text>
            <Text style={styles.statValueOnPrimary}>
              TZS {todayEarnings.toLocaleString('sw-TZ')}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{STRINGS.driver.tripsToday}</Text>
            <Text style={[styles.statValue, styles.statSmall]}>{todayTrips}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>{STRINGS.driver.rating}</Text>
            <Text style={[styles.statValue, styles.statSmall]}>⭐ {rating.toFixed(1)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>{STRINGS.driver.available}</Text>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.secondary}
            style={styles.loader}
          />
        ) : !isOnline ? (
          <View style={styles.offlineBox}>
            <Text style={styles.offlineText}>
              Washa &quot;Niko Mtandaoni&quot; ili kuona maombi
            </Text>
          </View>
        ) : requests.length === 0 ? (
          <View style={styles.offlineBox}>
            <Text style={styles.offlineEmoji}>📭</Text>
            <Text style={styles.offlineText}>{STRINGS.driver.noRequests}</Text>
            <Text style={styles.offlineSub}>
              Omba mteja atume ombi kutoka programu ya mteja
            </Text>
          </View>
        ) : (
          requests.map(req => (
            <RequestCard
              key={req.id}
              req={req}
              busy={actionId === req.id}
              onOpen={() =>
                navigation.navigate('TripRequest', {requestId: req.id})
              }
              onAccept={() => handleAccept(req)}
              onReject={() => handleReject(req)}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  kycBanner: {
    backgroundColor: '#FEE2E2',
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error,
  },
  kycBannerText: {
    color: COLORS.error,
    fontWeight: '700',
    fontSize: theme.fontSize.sm,
  },
  onlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 2,
    ...theme.shadow.card,
  },
  onlineRowActive: {borderColor: COLORS.secondary},
  onlineRowOff: {borderColor: COLORS.border},
  onlineTextWrap: {flex: 1, marginRight: 12},
  onlineTitleRow: {flexDirection: 'row', alignItems: 'center', gap: 8},
  statusDot: {width: 10, height: 10, borderRadius: 5},
  onlineLabel: {
    fontSize: theme.fontSize.md,
    fontWeight: '800',
    color: COLORS.primary,
  },
  onlineHint: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: theme.spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadow.card,
  },
  statPrimary: {
    flex: 1.4,
    backgroundColor: COLORS.secondary,
  },
  statLabel: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  statLabelOnPrimary: {
    fontSize: theme.fontSize.xs,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  statValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
  statValueOnPrimary: {
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 4,
  },
  statSmall: {fontSize: theme.fontSize.md},
  sectionTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.sm,
  },
  loader: {marginVertical: theme.spacing.xl},
  requestCard: {
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  requestRoute: {
    fontWeight: '800',
    fontSize: theme.fontSize.md,
    color: COLORS.text,
  },
  requestMeta: {color: COLORS.textSecondary, marginTop: 4, fontWeight: '600'},
  requestCustomer: {
    color: COLORS.primary,
    marginTop: 4,
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
  },
  requestFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  requestFare: {
    fontWeight: '800',
    color: COLORS.secondary,
    fontSize: theme.fontSize.lg,
  },
  requestEta: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  requestActions: {marginTop: 12, gap: 8},
  acceptBtn: {borderRadius: theme.borderRadius.lg},
  rejectBtn: {borderRadius: theme.borderRadius.lg},
  offlineBox: {
    padding: theme.spacing.lg,
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  offlineEmoji: {fontSize: 36, marginBottom: 8},
  offlineText: {
    color: COLORS.text,
    textAlign: 'center',
    fontWeight: '700',
  },
  offlineSub: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    fontSize: theme.fontSize.sm,
  },
});
