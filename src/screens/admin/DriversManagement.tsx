/**
 * Usimamizi wa madereva — orodha, uthibitishaji, upatikanaji.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AdminScreenHeader} from '../../components/admin/AdminScreenHeader';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {
  fetchAdminDrivers,
  updateAdminDriver,
  type AdminDriverRow,
} from '../../api/admin';
import {getApiErrorMessage, isNetworkError} from '../../api/apiClient';
import {getVehicleLabel} from '../../utils/serviceLabels';

const DEMO_DRIVERS: AdminDriverRow[] = [
  {
    id: 1,
    name: 'Kapela Mwakasege',
    phone: '255712000001',
    vehicle_type: 'bajaji',
    plate_number: 'T 732 CBU',
    rating: 4.8,
    total_trips: 324,
    is_available: true,
    is_verified: true,
  },
  {
    id: 2,
    name: 'Amina Hassan',
    phone: '255712000002',
    vehicle_type: 'pikipiki',
    plate_number: 'T 441 PKK',
    rating: 4.6,
    total_trips: 210,
    is_available: false,
    is_verified: false,
  },
];

export const DriversManagement: React.FC = () => {
  const [drivers, setDrivers] = useState<AdminDriverRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchAdminDrivers();
      setDrivers(res.drivers);
    } catch (err) {
      if (isNetworkError(err)) {
        setDrivers(DEMO_DRIVERS);
      }
    }
  }, []);

  useEffect(() => {
    void load().finally(() => setLoading(false));
  }, [load]);

  const patchDriver = async (
    id: number,
    patch: {is_verified?: boolean; is_available?: boolean},
  ) => {
    try {
      const updated = await updateAdminDriver(id, patch);
      setDrivers(prev => prev.map(d => (d.id === id ? updated : d)));
    } catch (err) {
      if (isNetworkError(err)) {
        setDrivers(prev =>
          prev.map(d => (d.id === id ? {...d, ...patch} : d)),
        );
      } else {
        Alert.alert(STRINGS.appName, getApiErrorMessage(err, 'Imeshindikana.'));
      }
    }
  };

  const renderItem = ({item}: {item: AdminDriverRow}) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name.slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.sub}>
            {getVehicleLabel(item.vehicle_type)} • {item.plate_number}
          </Text>
          <Text style={styles.sub}>
            ⭐ {item.rating.toFixed(1)} • {item.total_trips} safari
          </Text>
        </View>
        <View
          style={[
            styles.verifyBadge,
            item.is_verified ? styles.verified : styles.unverified,
          ]}>
          <Text style={styles.verifyText}>
            {item.is_verified ? STRINGS.admin.verified : STRINGS.admin.pendingVerify}
          </Text>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>
          {item.is_available ? STRINGS.admin.online : STRINGS.admin.offline}
        </Text>
        <Switch
          value={item.is_available}
          onValueChange={v => void patchDriver(item.id, {is_available: v})}
          trackColor={{false: COLORS.border, true: COLORS.secondary}}
          thumbColor={COLORS.white}
        />
      </View>

      {!item.is_verified && (
        <TouchableOpacity
          style={styles.verifyBtnWrap}
          onPress={() => {
            Alert.alert(
              STRINGS.admin.verifyDriver,
              `Thibitisha ${item.name}?`,
              [
                {text: STRINGS.cancel, style: 'cancel'},
                {
                  text: STRINGS.confirm,
                  onPress: () => void patchDriver(item.id, {is_verified: true}),
                },
              ],
            );
          }}>
          <Text style={styles.verifyBtn}>{STRINGS.admin.verifyDriver} →</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <AdminScreenHeader title={STRINGS.admin.drivers} />
      {loading ? (
        <ActivityIndicator
          size="large"
          color={COLORS.secondary}
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={drivers}
          keyExtractor={d => String(d.id)}
          renderItem={renderItem}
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
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loader: {marginTop: 40},
  list: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  card: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
    ...theme.shadow.card,
  },
  cardHeader: {flexDirection: 'row', alignItems: 'flex-start'},
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {color: COLORS.white, fontWeight: '800'},
  cardMeta: {flex: 1, marginLeft: 12},
  name: {fontWeight: '800', fontSize: 16, color: COLORS.text},
  sub: {fontSize: 12, color: COLORS.textSecondary, marginTop: 2, fontWeight: '600'},
  verifyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.sm,
  },
  verified: {backgroundColor: 'rgba(16,185,129,0.15)'},
  unverified: {backgroundColor: 'rgba(245,158,11,0.15)'},
  verifyText: {fontSize: 9, fontWeight: '800', color: COLORS.primary},
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  toggleLabel: {fontWeight: '700', color: COLORS.text},
  verifyBtnWrap: {marginTop: 10, alignSelf: 'flex-end'},
  verifyBtn: {
    color: COLORS.secondary,
    fontWeight: '800',
  },
});
