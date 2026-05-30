/**
 * Tiketi za msaada — arifa za dharura / panic.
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
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AdminScreenHeader} from '../../components/admin/AdminScreenHeader';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {
  fetchAdminSupport,
  resolveSupportTicket,
  type AdminTicketRow,
} from '../../api/admin';
import {getApiErrorMessage, isNetworkError} from '../../api/apiClient';

const PRIORITY_LABEL: Record<string, string> = {
  critical: 'Dharura',
  high: 'Juu',
  normal: 'Kawaida',
};

export const SupportTickets: React.FC = () => {
  const [tickets, setTickets] = useState<AdminTicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchAdminSupport();
      setTickets(res.tickets);
    } catch (err) {
      if (isNetworkError(err)) {
        setTickets([]);
      }
    }
  }, []);

  useEffect(() => {
    void load().finally(() => setLoading(false));
  }, [load]);

  const handleResolve = (ticket: AdminTicketRow) => {
    Alert.alert(STRINGS.admin.resolveTicket, ticket.subject, [
      {text: STRINGS.cancel, style: 'cancel'},
      {
        text: STRINGS.confirm,
        onPress: async () => {
          try {
            await resolveSupportTicket(ticket.id);
            setTickets(prev =>
              prev.map(t =>
                t.id === ticket.id ? {...t, status: 'resolved'} : t,
              ),
            );
          } catch (err) {
            if (isNetworkError(err)) {
              setTickets(prev =>
                prev.filter(t => t.id !== ticket.id),
              );
            } else {
              Alert.alert(
                STRINGS.appName,
                getApiErrorMessage(err, 'Imeshindikana.'),
              );
            }
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <AdminScreenHeader title={STRINGS.admin.support} />
      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.secondary}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={t => String(t.id)}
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
            <Text style={styles.empty}>{STRINGS.admin.noTickets}</Text>
          }
          renderItem={({item}) => {
            const urgent = item.priority === 'critical';
            return (
              <View style={[styles.card, urgent && styles.cardUrgent]}>
                <View style={styles.cardHeader}>
                  <Text style={styles.ticketId}>#{item.id}</Text>
                  <Text
                    style={[styles.priority, urgent && styles.priorityUrgent]}>
                    {PRIORITY_LABEL[item.priority] ?? item.priority}
                  </Text>
                </View>
                <Text style={styles.subject}>{item.subject}</Text>
                {item.trip_id ? (
                  <Text style={styles.meta}>Safari: {item.trip_id.slice(0, 12)}</Text>
                ) : null}
                <Text style={styles.meta}>
                  {item.status === 'open' ? 'Wazi' : item.status}
                </Text>
                {item.status === 'open' && (
                  <TouchableOpacity
                    style={styles.resolveBtn}
                    onPress={() => handleResolve(item)}>
                    <Text style={styles.resolveText}>
                      {STRINGS.admin.resolveTicket}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loader: {marginTop: 40},
  list: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  empty: {
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: 32,
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.warning,
    ...theme.shadow.card,
  },
  cardUrgent: {borderLeftColor: COLORS.error},
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  ticketId: {fontWeight: '800', color: COLORS.primary},
  priority: {fontWeight: '700', color: COLORS.textSecondary, fontSize: 12},
  priorityUrgent: {color: COLORS.error},
  subject: {fontWeight: '700', color: COLORS.text, fontSize: 15},
  meta: {fontSize: 12, color: COLORS.textSecondary, marginTop: 4},
  resolveBtn: {
    marginTop: 12,
    backgroundColor: COLORS.secondary,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
  },
  resolveText: {color: COLORS.white, fontWeight: '800'},
});
