/**
 * Ripoti — mapato, safari, takwimu za jukwaa.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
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
import {fetchAdminReports, type AdminReportsData} from '../../api/admin';
import {isNetworkError} from '../../api/apiClient';

const DEMO_REPORTS: AdminReportsData = {
  period: 'week',
  total_trips: 168,
  completed_trips: 142,
  cancelled_trips: 8,
  gross_revenue: 1240500,
  platform_commission: 186075,
  net_to_drivers: 1054425,
  trips_by_status: {
    completed: 142,
    in_progress: 6,
    searching: 4,
  },
  mpesa_payments: 128,
  cash_payments: 14,
};

export const ReportsScreen: React.FC = () => {
  const [period, setPeriod] = useState<'today' | 'week'>('week');
  const [data, setData] = useState<AdminReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchAdminReports(period);
      setData(res);
    } catch (err) {
      if (isNetworkError(err)) {
        setData({...DEMO_REPORTS, period});
      }
    }
  }, [period]);

  useEffect(() => {
    setLoading(true);
    void load().finally(() => setLoading(false));
  }, [load]);

  const report = data ?? DEMO_REPORTS;

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <AdminScreenHeader title={STRINGS.admin.reports} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }>
        <View style={styles.periodRow}>
          {(['today', 'week'] as const).map(p => (
            <TouchableOpacity
              key={p}
              style={[styles.chip, period === p && styles.chipActive]}
              onPress={() => setPeriod(p)}>
              <Text style={[styles.chipText, period === p && styles.chipTextActive]}>
                {p === 'today' ? STRINGS.admin.filterToday : STRINGS.admin.filterWeek}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.secondary} />
        ) : (
          <>
            <View style={styles.hero}>
              <Text style={styles.heroLabel}>Mapato Jumla</Text>
              <Text style={styles.heroValue}>
                TZS {report.gross_revenue.toLocaleString('sw-TZ')}
              </Text>
              <Text style={styles.heroSub}>
                {report.completed_trips} safari zilizokamilika
              </Text>
            </View>

            <View style={styles.grid}>
              <View style={styles.metric}>
                <Text style={styles.metricVal}>{report.total_trips}</Text>
                <Text style={styles.metricLabel}>Safari Zote</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricVal}>{report.cancelled_trips}</Text>
                <Text style={styles.metricLabel}>Zilizoghairiwa</Text>
              </View>
              <View style={styles.metric}>
                <Text style={[styles.metricVal, styles.green]}>
                  TZS {(report.net_to_drivers / 1000).toFixed(0)}k
                </Text>
                <Text style={styles.metricLabel}>Kwa Madereva</Text>
              </View>
              <View style={styles.metric}>
                <Text style={[styles.metricVal, styles.accent]}>
                  TZS {(report.platform_commission / 1000).toFixed(0)}k
                </Text>
                <Text style={styles.metricLabel}>Kamisheni (15%)</Text>
              </View>
            </View>

            <Text style={styles.section}>Malipo</Text>
            <View style={styles.rowCard}>
              <Text style={styles.rowLabel}>M-Pesa</Text>
              <Text style={styles.rowValue}>{report.mpesa_payments}</Text>
            </View>
            <View style={styles.rowCard}>
              <Text style={styles.rowLabel}>Fedha taslimu</Text>
              <Text style={styles.rowValue}>{report.cash_payments}</Text>
            </View>

            <Text style={styles.section}>Safari kwa Hali</Text>
            {Object.entries(report.trips_by_status).map(([status, count]) => (
              <View key={status} style={styles.rowCard}>
                <Text style={styles.rowLabel}>{status}</Text>
                <Text style={styles.rowValue}>{count}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scroll: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  periodRow: {flexDirection: 'row', gap: 8, marginBottom: theme.spacing.md},
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {backgroundColor: COLORS.primary, borderColor: COLORS.primary},
  chipText: {fontWeight: '700', color: COLORS.textSecondary},
  chipTextActive: {color: COLORS.white},
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  heroLabel: {color: 'rgba(255,255,255,0.85)', fontWeight: '600'},
  heroValue: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  heroSub: {color: COLORS.secondary, marginTop: 8, fontWeight: '600'},
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: theme.spacing.lg,
  },
  metric: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    ...theme.shadow.card,
  },
  metricVal: {fontSize: 20, fontWeight: '800', color: COLORS.text},
  metricLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  green: {color: COLORS.secondary},
  accent: {color: COLORS.primary},
  section: {
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.sm,
    marginTop: 4,
  },
  rowCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: 8,
    ...theme.shadow.card,
  },
  rowLabel: {fontWeight: '600', color: COLORS.text},
  rowValue: {fontWeight: '800', color: COLORS.secondary},
});
