/**
 * Mapato ya dereva — leo, kamisheni, safari za hivi karibuni.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Header} from '../../components/Header';
import {DemoModeBanner} from '../../components/DemoModeBanner';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {checkBackendHealth, isNetworkError} from '../../api/apiClient';
import {loginWithDemoOtp} from '../../api/auth';
import {DEMO_DRIVER_PHONE} from '../../api/config';
import {fetchDriverEarnings, type DriverEarnings} from '../../api/drivers';

const DEMO_EARNINGS: DriverEarnings = {
  today_gross: 52800,
  today_net: 44880,
  today_commission: 7920,
  today_trips: 8,
  total_trips: 324,
  rating: 4.8,
  recent_trips: [
    {
      id: '1',
      pickup_address: 'Kinondoni',
      dropoff_address: 'Posta',
      estimated_fare: 7400,
      final_fare: 7400,
      status: 'completed',
      updated_at: null,
    },
    {
      id: '2',
      pickup_address: 'Ubungo',
      dropoff_address: 'Mwenge',
      estimated_fare: 5200,
      final_fare: 5200,
      status: 'completed',
      updated_at: null,
    },
  ],
};

function statusLabel(status: string): string {
  switch (status) {
    case 'completed':
      return 'Imekamilika';
    case 'in_progress':
      return 'Inaendelea';
    case 'cancelled':
      return 'Imefutwa';
    default:
      return status;
  }
}

export const EarningsScreen: React.FC = () => {
  const [data, setData] = useState<DriverEarnings | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [usingDemo, setUsingDemo] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    try {
      const earnings = await fetchDriverEarnings();
      setData(earnings);
      setUsingDemo(false);
      setBackendOnline(true);
    } catch (err) {
      if (isNetworkError(err)) {
        setData(DEMO_EARNINGS);
        setUsingDemo(true);
        setBackendOnline(false);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const online = await checkBackendHealth();
      if (online) {
        try {
          await loginWithDemoOtp(DEMO_DRIVER_PHONE);
        } catch {
          // optional
        }
      }
      await load();
      if (mounted) {
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const earnings = data ?? DEMO_EARNINGS;

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <Header title={STRINGS.driver.tabEarnings} showLogo={false} />
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        <DemoModeBanner
          mode={
            backendOnline === null
              ? 'checking'
              : backendOnline && !usingDemo
                ? 'live'
                : 'demo'
          }
        />

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.secondary}
            style={styles.loader}
          />
        ) : (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>{STRINGS.driver.totalEarnings}</Text>
              <Text style={styles.heroAmount}>
                TZS {earnings.today_net.toLocaleString('sw-TZ')}
              </Text>
              <Text style={styles.heroSub}>
                {earnings.today_trips} safari leo • ⭐ {earnings.rating.toFixed(1)}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Jumla (kabla ya kamisheni)</Text>
                <Text style={styles.summaryValue}>
                  TZS {earnings.today_gross.toLocaleString('sw-TZ')}
                </Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>{STRINGS.driver.commission}</Text>
                <Text style={[styles.summaryValue, styles.commission]}>
                  - TZS {earnings.today_commission.toLocaleString('sw-TZ')}
                </Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>{STRINGS.driver.recentTrips}</Text>
            {earnings.recent_trips.length === 0 ? (
              <Text style={styles.empty}>Hakuna safari bado leo.</Text>
            ) : (
              earnings.recent_trips.map(trip => (
                <View key={trip.id} style={styles.tripRow}>
                  <View style={styles.tripMeta}>
                    <Text style={styles.tripRoute} numberOfLines={1}>
                      {trip.pickup_address} → {trip.dropoff_address}
                    </Text>
                    <Text style={styles.tripStatus}>{statusLabel(trip.status)}</Text>
                  </View>
                  <Text style={styles.tripAmount}>
                    TZS{' '}
                    {(trip.final_fare ?? trip.estimated_fare).toLocaleString('sw-TZ')}
                  </Text>
                </View>
              ))
            )}

            <Text style={styles.note}>
              Malipo yanaingia kupitia M-Pesa kila Jumatano. Jumla ya safari:{' '}
              {earnings.total_trips}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  body: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  loader: {marginTop: 40},
  hero: {
    backgroundColor: COLORS.primary,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
  },
  heroLabel: {color: 'rgba(255,255,255,0.85)', fontWeight: '600'},
  heroAmount: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: '800',
    marginTop: 4,
  },
  heroSub: {color: COLORS.secondary, marginTop: 8, fontWeight: '600'},
  summaryRow: {gap: 10, marginBottom: theme.spacing.lg},
  summaryCard: {
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadow.card,
  },
  summaryLabel: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
  commission: {color: COLORS.error},
  sectionTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.sm,
  },
  tripRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  tripMeta: {flex: 1, marginRight: 8},
  tripRoute: {fontWeight: '700', color: COLORS.text},
  tripStatus: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  tripAmount: {fontWeight: '800', color: COLORS.secondary},
  empty: {
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: theme.spacing.md,
  },
  note: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: theme.spacing.lg,
    fontSize: theme.fontSize.sm,
    lineHeight: 20,
  },
});
