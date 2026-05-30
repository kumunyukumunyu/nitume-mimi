/**
 * Dashibodi kuu ya msimamizi — muhtasari, safari za hivi karibuni, vitendo vya haraka.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminScreenHeader} from '../../components/admin/AdminScreenHeader';
import {DemoModeBanner} from '../../components/DemoModeBanner';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import type {AdminStackParamList} from '../../navigation/AdminNavigator';
import {
  fetchAdminDashboard,
  type AdminDashboardData,
  type AdminTripRow,
} from '../../api/admin';
import {loginWithDemoOtp} from '../../api/auth';
import {DEMO_ADMIN_PHONE} from '../../api/config';
import {checkBackendHealth, isNetworkError} from '../../api/apiClient';
import {getServiceLabel} from '../../utils/serviceLabels';

type Props = NativeStackScreenProps<AdminStackParamList, 'AdminDashboard'>;

const DEMO_DASHBOARD: AdminDashboardData = {
  trips_today: 24,
  active_drivers: 12,
  total_drivers: 18,
  revenue_today: 186400,
  pending_payments: 3,
  open_support_tickets: 2,
  recent_trips: [
    {
      id: 'demo-1',
      pickup_address: 'Kinondoni',
      dropoff_address: 'Posta',
      status: 'completed',
      estimated_fare: 7400,
      final_fare: 7400,
      is_paid: true,
      vehicle_type: 'bajaji',
      service_type: 'personal_ride',
      created_at: null,
      driver_name: 'Kapela M.',
    },
    {
      id: 'demo-2',
      pickup_address: 'Ubungo',
      dropoff_address: 'Mwenge',
      status: 'in_progress',
      estimated_fare: 5200,
      final_fare: null,
      is_paid: false,
      vehicle_type: 'bajaji',
      service_type: 'delivery',
      created_at: null,
      driver_name: 'Amina H.',
    },
  ],
};

function StatCard({
  label,
  value,
  accent,
  warn,
}: {
  label: string;
  value: string;
  accent?: boolean;
  warn?: boolean;
}) {
  return (
    <View
      style={[
        styles.statCard,
        accent && styles.statCardAccent,
        warn && styles.statCardWarn,
      ]}>
      <Text style={[styles.statLabel, accent && styles.statLabelOnAccent]}>{label}</Text>
      <Text style={[styles.statValue, accent && styles.statValueOnAccent]}>{value}</Text>
    </View>
  );
}

function TripTableRow({trip}: {trip: AdminTripRow}) {
  const route = `${trip.pickup_address} → ${trip.dropoff_address}`;
  const fare = trip.final_fare ?? trip.estimated_fare;
  return (
    <View style={styles.tableRow}>
      <View style={styles.tableMain}>
        <Text style={styles.tableRoute} numberOfLines={1}>
          {route}
        </Text>
        <Text style={styles.tableMeta}>
          {getServiceLabel(trip.service_type)} • {trip.status}
          {trip.is_paid ? ' • ✓ Imelipwa' : ''}
        </Text>
      </View>
      <Text style={styles.tableFare}>TZS {fare.toLocaleString('sw-TZ')}</Text>
    </View>
  );
}

export const AdminDashboard: React.FC<Props> = ({navigation}) => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    try {
      const dash = await fetchAdminDashboard();
      setData(dash);
      setBackendOnline(true);
    } catch (err) {
      if (isNetworkError(err)) {
        setBackendOnline(false);
        setData(DEMO_DASHBOARD);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const online = await checkBackendHealth();
      if (online) {
        try {
          await loginWithDemoOtp(DEMO_ADMIN_PHONE);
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

  const dash = data ?? DEMO_DASHBOARD;

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <AdminScreenHeader
        title={STRINGS.admin.dashboard}
        subtitle="Muhtasari wa leo — Tanzania"
        showBack={false}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        <DemoModeBanner
          mode={
            backendOnline === null
              ? 'checking'
              : backendOnline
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
            <View style={styles.statsGrid}>
              <StatCard
                label={STRINGS.admin.tripsToday}
                value={String(dash.trips_today)}
                accent
              />
              <StatCard
                label={STRINGS.admin.activeDrivers}
                value={String(dash.active_drivers)}
              />
              <StatCard
                label={STRINGS.admin.totalRevenue}
                value={`TZS ${(dash.revenue_today / 1000).toFixed(0)}k`}
                accent
              />
              <StatCard
                label={STRINGS.admin.pendingPayments}
                value={String(dash.pending_payments)}
                warn={dash.pending_payments > 0}
              />
            </View>

            <Text style={styles.sectionTitle}>{STRINGS.admin.recentTrips}</Text>
            <View style={styles.tableCard}>
              {dash.recent_trips.length === 0 ? (
                <Text style={styles.empty}>Hakuna safari bado leo.</Text>
              ) : (
                dash.recent_trips.map(t => <TripTableRow key={t.id} trip={t} />)
              )}
              <TouchableOpacity
                style={styles.viewAll}
                onPress={() => navigation.navigate('TripsManagement')}>
                <Text style={styles.viewAllText}>{STRINGS.admin.viewAllTrips}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionTitle}>{STRINGS.admin.quickActions}</Text>
            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => navigation.navigate('PendingDrivers')}>
                <Text style={styles.actionEmoji}>🪪</Text>
                <Text style={styles.actionLabel}>{STRINGS.admin.pendingKyc}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => navigation.navigate('DriversManagement')}>
                <Text style={styles.actionEmoji}>✓</Text>
                <Text style={styles.actionLabel}>{STRINGS.admin.verifyDriver}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => navigation.navigate('SupportTickets')}>
                <Text style={styles.actionEmoji}>🆘</Text>
                <Text style={styles.actionLabel}>{STRINGS.admin.viewSupport}</Text>
                {dash.open_support_tickets > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{dash.open_support_tickets}</Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => navigation.navigate('Reports')}>
                <Text style={styles.actionEmoji}>📊</Text>
                <Text style={styles.actionLabel}>{STRINGS.admin.generateReport}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.menuSection}>
              {[
                {key: 'PendingDrivers' as const, label: STRINGS.admin.pendingKyc},
                {key: 'DriversManagement' as const, label: STRINGS.admin.drivers},
                {key: 'TripsManagement' as const, label: STRINGS.admin.trips},
                {key: 'SupportTickets' as const, label: STRINGS.admin.support},
                {key: 'Reports' as const, label: STRINGS.admin.reports},
              ].map(item => (
                <TouchableOpacity
                  key={item.key}
                  style={styles.menuItem}
                  onPress={() => navigation.navigate(item.key)}>
                  <Text style={styles.menuText}>{item.label}</Text>
                  <Text style={styles.arrow}>›</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scroll: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  loader: {marginTop: 40},
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: theme.spacing.lg,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...theme.shadow.card,
  },
  statCardAccent: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statCardWarn: {borderColor: COLORS.warning},
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statLabelOnAccent: {color: 'rgba(255,255,255,0.85)'},
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 6,
  },
  statValueOnAccent: {color: COLORS.white},
  sectionTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.sm,
  },
  tableCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderTopWidth: 3,
    borderTopColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tableMain: {flex: 1, marginRight: 8},
  tableRoute: {fontWeight: '700', color: COLORS.text, fontSize: 14},
  tableMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '600',
  },
  tableFare: {fontWeight: '800', color: COLORS.secondary, fontSize: 13},
  empty: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    paddingVertical: 12,
  },
  viewAll: {marginTop: 10, alignItems: 'center'},
  viewAllText: {color: COLORS.primary, fontWeight: '700'},
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: theme.spacing.lg,
  },
  actionCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    minHeight: 88,
    justifyContent: 'center',
    ...theme.shadow.card,
    position: 'relative',
  },
  actionEmoji: {fontSize: 22, marginBottom: 6},
  actionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {color: COLORS.white, fontSize: 10, fontWeight: '800'},
  menuSection: {gap: 8},
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadow.card,
  },
  menuText: {fontWeight: '700', color: COLORS.text},
  arrow: {fontSize: 22, color: COLORS.secondary, fontWeight: '700'},
});
