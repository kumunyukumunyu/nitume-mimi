/**
 * Usimamizi wa safari — chuja kwa muda na hali.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AdminScreenHeader} from '../../components/admin/AdminScreenHeader';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {fetchAdminTrips, type AdminTripRow} from '../../api/admin';
import {isNetworkError} from '../../api/apiClient';
import {getServiceLabel} from '../../utils/serviceLabels';

type Period = 'today' | 'week' | 'all';
type StatusFilter = '' | 'searching' | 'in_progress' | 'completed' | 'cancelled';

const STATUS_LABELS: Record<string, string> = {
  searching: 'Inatafuta',
  driver_found: 'Dereva amepatikana',
  in_progress: 'Inaendelea',
  completed: 'Imekamilika',
  cancelled: 'Imefutwa',
};

export const TripsManagement: React.FC = () => {
  const [trips, setTrips] = useState<AdminTripRow[]>([]);
  const [period, setPeriod] = useState<Period>('today');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchAdminTrips({
        period,
        status: statusFilter || undefined,
      });
      setTrips(res.trips);
    } catch (err) {
      if (isNetworkError(err)) {
        setTrips([]);
      }
    }
  }, [period, statusFilter]);

  useEffect(() => {
    setLoading(true);
    void load().finally(() => setLoading(false));
  }, [load]);

  const periods: {id: Period; label: string}[] = [
    {id: 'today', label: STRINGS.admin.filterToday},
    {id: 'week', label: STRINGS.admin.filterWeek},
    {id: 'all', label: STRINGS.admin.filterAll},
  ];

  const statuses: {id: StatusFilter; label: string}[] = [
    {id: '', label: 'Zote'},
    {id: 'searching', label: 'Inatafuta'},
    {id: 'in_progress', label: 'Inaendelea'},
    {id: 'completed', label: 'Imekamilika'},
  ];

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <AdminScreenHeader title={STRINGS.admin.trips} />
      <View style={styles.filters}>
        <View style={styles.chipRow}>
          {periods.map(p => (
            <TouchableOpacity
              key={p.id}
              style={[styles.chip, period === p.id && styles.chipActive]}
              onPress={() => setPeriod(p.id)}>
              <Text
                style={[styles.chipText, period === p.id && styles.chipTextActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.chipRow}>
          {statuses.map(s => (
            <TouchableOpacity
              key={s.id || 'all'}
              style={[styles.chip, statusFilter === s.id && styles.chipActive]}
              onPress={() => setStatusFilter(s.id)}>
              <Text
                style={[
                  styles.chipText,
                  statusFilter === s.id && styles.chipTextActive,
                ]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.secondary}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={trips}
          keyExtractor={t => t.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>Hakuna safari kwa kichujio hiki.</Text>
          }
          renderItem={({item}) => {
            const fare = item.final_fare ?? item.estimated_fare;
            return (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.tripId}>#{item.id.slice(0, 10)}</Text>
                  <Text style={styles.status}>
                    {STATUS_LABELS[item.status] ?? item.status}
                  </Text>
                </View>
                <Text style={styles.route} numberOfLines={2}>
                  {item.pickup_address} → {item.dropoff_address}
                </Text>
                <Text style={styles.meta}>
                  {getServiceLabel(item.service_type)}
                  {item.driver_name ? ` • ${item.driver_name}` : ''}
                </Text>
                <View style={styles.cardFooter}>
                  <Text style={styles.fare}>
                    TZS {fare.toLocaleString('sw-TZ')}
                  </Text>
                  <Text style={item.is_paid ? styles.paid : styles.unpaid}>
                    {item.is_paid ? '✓ Imelipwa' : 'Haijalipwa'}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  filters: {paddingHorizontal: theme.spacing.md, paddingBottom: 8},
  chipRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8},
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {fontWeight: '700', fontSize: 12, color: COLORS.textSecondary},
  chipTextActive: {color: COLORS.white},
  loader: {marginTop: 24},
  list: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  empty: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: 24,
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  tripId: {fontWeight: '700', color: COLORS.textSecondary, fontSize: 12},
  status: {fontWeight: '800', color: COLORS.secondary, fontSize: 12},
  route: {fontWeight: '700', color: COLORS.text, lineHeight: 20},
  meta: {fontSize: 12, color: COLORS.textSecondary, marginTop: 4},
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  fare: {fontWeight: '800', color: COLORS.primary},
  paid: {color: COLORS.secondary, fontWeight: '700', fontSize: 12},
  unpaid: {color: COLORS.warning, fontWeight: '700', fontSize: 12},
});
