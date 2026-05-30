/**
 * Admin KYC review — pending driver applications.
 */
import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AdminScreenHeader} from '../../components/admin/AdminScreenHeader';
import {CustomButton} from '../../components/CustomButton';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {globalStyles} from '../../styles/globalStyles';
import {
  approveDriverApplication,
  fetchPendingDrivers,
  rejectDriverApplication,
  requestDriverMoreInfo,
  type PendingDriverApplication,
} from '../../api/admin';
import {loginWithDemoOtp} from '../../api/auth';
import {checkBackendHealth, getApiErrorMessage} from '../../api/apiClient';
import type {AdminStackParamList} from '../../navigation/AdminNavigator';

type Props = NativeStackScreenProps<AdminStackParamList, 'PendingDrivers'>;

export const PendingDriversScreen: React.FC<Props> = ({navigation}) => {
  const [apps, setApps] = useState<PendingDriverApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<PendingDriverApplication | null>(
    null,
  );
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [moreInfoNotes, setMoreInfoNotes] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [showMoreInfo, setShowMoreInfo] = useState(false);

  const load = useCallback(async () => {
    const online = await checkBackendHealth();
    if (online) {
      await loginWithDemoOtp('255700000099');
    }
    const data = await fetchPendingDrivers();
    setApps(data.applications);
  }, []);

  useEffect(() => {
    load()
      .catch(() => setApps([]))
      .finally(() => setLoading(false));
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  };

  const handleApprove = async (app: PendingDriverApplication) => {
    setActionLoading(true);
    try {
      const result = await approveDriverApplication(app.id);
      Alert.alert('Imefanikiwa', result.message);
      setSelected(null);
      await load();
    } catch (error) {
      Alert.alert('Hitilafu', getApiErrorMessage(error, 'Imeshindikana.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selected || !rejectReason.trim()) {
      Alert.alert('NITUME MIMI', 'Andika sababu ya kukataa.');
      return;
    }
    setActionLoading(true);
    try {
      await rejectDriverApplication(selected.id, rejectReason.trim());
      setShowReject(false);
      setSelected(null);
      setRejectReason('');
      await load();
    } catch (error) {
      Alert.alert('Hitilafu', getApiErrorMessage(error, 'Imeshindikana.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleMoreInfo = async () => {
    if (!selected || !moreInfoNotes.trim()) {
      Alert.alert('NITUME MIMI', 'Andika maelezo yanayohitajika.');
      return;
    }
    setActionLoading(true);
    try {
      await requestDriverMoreInfo(selected.id, moreInfoNotes.trim());
      setShowMoreInfo(false);
      setSelected(null);
      setMoreInfoNotes('');
      await load();
    } catch (error) {
      Alert.alert('Hitilafu', getApiErrorMessage(error, 'Imeshindikana.'));
    } finally {
      setActionLoading(false);
    }
  };

  const scoreColor = (score: number | null) => {
    if (score == null) {
      return COLORS.textSecondary;
    }
    if (score >= 0.85) {
      return COLORS.secondary;
    }
    if (score >= 0.65) {
      return COLORS.primary;
    }
    return COLORS.error;
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <AdminScreenHeader title="KYC — Madereva Wanasubiri" />

      {loading ? (
        <ActivityIndicator style={styles.loader} color={COLORS.primary} />
      ) : (
        <ScrollView
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={styles.list}>
          {apps.length === 0 ? (
            <Text style={styles.empty}>Hakuna maombi yanayosubiri ukaguzi.</Text>
          ) : (
            apps.map(app => (
              <TouchableOpacity
                key={app.id}
                style={styles.card}
                onPress={() => setSelected(app)}>
                <View style={styles.cardHeader}>
                  <Text style={styles.name}>{app.full_name}</Text>
                  <View
                    style={[
                      styles.badge,
                      app.status === 'more_info' && styles.badgeWarn,
                    ]}>
                    <Text style={styles.badgeText}>
                      {app.status === 'more_info' ? 'Maelezo+' : 'Inasubiri'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.meta}>{app.phone} · {app.email}</Text>
                <Text style={styles.meta}>
                  {app.vehicle_type} · {app.plate_number}
                </Text>
                <Text style={[styles.score, {color: scoreColor(app.face_match_score)}]}>
                  AI Face Match:{' '}
                  {app.face_match_score != null
                    ? `${(app.face_match_score * 100).toFixed(0)}%`
                    : '—'}
                </Text>
                <Text style={styles.tapHint}>Gusa kuona nyaraka →</Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={selected != null} animationType="slide">
        <SafeAreaView style={globalStyles.container}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setSelected(null)}>
              <Text style={styles.modalBack}>← Funga</Text>
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Ukaguzi wa KYC</Text>
            <View style={styles.modalHeaderSpacer} />
          </View>
          {selected && (
            <ScrollView contentContainerStyle={styles.detail}>
              <Text style={styles.detailName}>{selected.full_name}</Text>
              <Text style={styles.detailMeta}>
                {selected.phone} · {selected.email}
              </Text>
              <Text style={styles.detailMeta}>
                Leseni: {selected.license_number} · Plate: {selected.plate_number}
              </Text>
              <Text
                style={[
                  styles.scoreLarge,
                  {color: scoreColor(selected.face_match_score)},
                ]}>
                AI Face Match Score:{' '}
                {selected.face_match_score != null
                  ? `${(selected.face_match_score * 100).toFixed(1)}%`
                  : '—'}
              </Text>
              <Text style={styles.liveness}>
                Liveness: {selected.liveness_passed ? '✓ Imethibitishwa' : '✗ Haijakamilika'}
              </Text>

              <Text style={styles.docsTitle}>Nyaraka Zilizopakiwa</Text>
              {(selected.documents ?? []).map(doc => (
                <View key={doc.type} style={styles.docBlock}>
                  <Text style={styles.docLabel}>{doc.label}</Text>
                  {doc.url ? (
                    <Image source={{uri: doc.url}} style={styles.docImage} />
                  ) : (
                    <Text style={styles.noDoc}>Hakuna picha</Text>
                  )}
                </View>
              ))}

              <View style={styles.actions}>
                <CustomButton
                  title="Idhinisha"
                  onPress={() => handleApprove(selected)}
                  loading={actionLoading}
                  style={styles.actionBtn}
                />
                <CustomButton
                  title="Omba Maelezo Zaidi"
                  variant="outline"
                  onPress={() => setShowMoreInfo(true)}
                  style={styles.actionBtn}
                />
                <CustomButton
                  title="Kataa"
                  variant="outline"
                  onPress={() => setShowReject(true)}
                  style={styles.rejectBtn}
                />
              </View>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      <Modal visible={showReject} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Sababu ya Kukataa</Text>
            <TextInput
              style={styles.modalInput}
              value={rejectReason}
              onChangeText={setRejectReason}
              placeholder="Andika sababu..."
              multiline
            />
            <CustomButton title="Thibitisha Kukataa" onPress={handleReject} loading={actionLoading} />
            <CustomButton title="Ghairi" variant="outline" onPress={() => setShowReject(false)} style={styles.modalCancel} />
          </View>
        </View>
      </Modal>

      <Modal visible={showMoreInfo} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Maelezo Zaidi Yanayohitajika</Text>
            <TextInput
              style={styles.modalInput}
              value={moreInfoNotes}
              onChangeText={setMoreInfoNotes}
              placeholder="Mfano: Pakia tena NIDA wazi..."
              multiline
            />
            <CustomButton title="Tuma Ombi" onPress={handleMoreInfo} loading={actionLoading} />
            <CustomButton title="Ghairi" variant="outline" onPress={() => setShowMoreInfo(false)} style={styles.modalCancel} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loader: {marginTop: 40},
  list: {padding: theme.spacing.md, paddingBottom: 40},
  empty: {textAlign: 'center', color: COLORS.textSecondary, marginTop: 40},
  card: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadow.card,
  },
  cardHeader: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  name: {fontSize: theme.fontSize.lg, fontWeight: '800', color: COLORS.primary},
  badge: {
    backgroundColor: COLORS.mapOverlay,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  badgeWarn: {backgroundColor: '#FEF3C7'},
  badgeText: {fontSize: 11, fontWeight: '700', color: COLORS.primary},
  meta: {color: COLORS.textSecondary, marginTop: 4, fontSize: theme.fontSize.sm},
  score: {marginTop: 8, fontWeight: '700'},
  tapHint: {marginTop: 8, fontSize: 11, color: COLORS.secondary, fontWeight: '600'},
  detail: {padding: theme.spacing.md},
  detailName: {fontSize: 22, fontWeight: '800', color: COLORS.primary},
  detailMeta: {color: COLORS.textSecondary, marginTop: 4},
  scoreLarge: {fontSize: theme.fontSize.lg, fontWeight: '800', marginTop: theme.spacing.md},
  liveness: {marginTop: 4, fontWeight: '600'},
  docsTitle: {
    marginTop: theme.spacing.lg,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.sm,
  },
  docBlock: {marginBottom: theme.spacing.md},
  docLabel: {fontWeight: '700', marginBottom: 6},
  docImage: {
    width: '100%',
    height: 160,
    borderRadius: theme.borderRadius.md,
    backgroundColor: COLORS.background,
  },
  noDoc: {fontStyle: 'italic', color: COLORS.textSecondary},
  actions: {marginTop: theme.spacing.lg, gap: 10},
  actionBtn: {marginBottom: 4},
  rejectBtn: {marginBottom: 4, borderColor: COLORS.error},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  modalBox: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
  },
  modalTitle: {fontWeight: '800', color: COLORS.primary, marginBottom: theme.spacing.sm},
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: theme.borderRadius.md,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: theme.spacing.sm,
  },
  modalCancel: {marginTop: 8},
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalBack: {color: COLORS.primary, fontWeight: '700'},
  modalHeaderTitle: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '800',
    color: COLORS.primary,
  },
  modalHeaderSpacer: {width: 60},
});
