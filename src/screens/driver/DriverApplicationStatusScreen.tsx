/**
 * Post-submission KYC status — polling, SMS notice, approval entry.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Header} from '../../components/Header';
import {CustomButton} from '../../components/CustomButton';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {globalStyles} from '../../styles/globalStyles';
import {STRINGS} from '../../constants/strings';
import {
  fetchDriverApplicationStatus,
  type DriverApplicationStatusResponse,
} from '../../api/driverOnboarding';
import {loginWithDemoOtp} from '../../api/auth';
import {
  updateDriverOnboardingStatus,
  clearDriverOnboardingSession,
} from '../../utils/driverOnboardingSession';
import type {DriverStackParamList} from '../../navigation/DriverNavigator';

type Props = NativeStackScreenProps<
  DriverStackParamList,
  'DriverApplicationStatus'
>;

const POLL_MS = 30000;

export const DriverApplicationStatusScreen: React.FC<Props> = ({
  route,
  navigation,
}) => {
  const {phone} = route.params;
  const [data, setData] = useState<DriverApplicationStatusResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [entering, setEntering] = useState(false);
  const prevStatus = useRef<string | null>(null);

  const handleEnterApp = useCallback(async () => {
    setEntering(true);
    try {
      await loginWithDemoOtp(phone);
      updateDriverOnboardingStatus('approved');
      clearDriverOnboardingSession();
      navigation.replace('DriverTabs');
    } catch {
      Alert.alert(STRINGS.error, STRINGS.driver.kycNetworkError);
    } finally {
      setEntering(false);
    }
  }, [navigation, phone]);

  const notifyApproved = useCallback(() => {
    Alert.alert(
      STRINGS.driver.kycApprovedTitle,
      `SMS: Hongera! Maombi yako yameidhinishwa. ${STRINGS.driver.kycApprovedSms}`,
      [
        {text: 'Baadaye', style: 'cancel'},
        {
          text: STRINGS.driver.kycApprovedEnter,
          onPress: () => void handleEnterApp(),
        },
      ],
    );
  }, [handleEnterApp]);

  const load = useCallback(async () => {
    try {
      const result = await fetchDriverApplicationStatus(phone);
      setData(result);
      updateDriverOnboardingStatus(result.status as never);

      if (
        prevStatus.current &&
        prevStatus.current !== 'approved' &&
        (result.status === 'approved' || result.is_verified)
      ) {
        notifyApproved();
      }
      prevStatus.current = result.status;
    } catch {
      setData({status: 'pending', message: STRINGS.driver.kycNetworkError});
    }
  }, [notifyApproved, phone]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => {
      void load();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleReapply = () => {
    clearDriverOnboardingSession();
    navigation.replace('DriverRegistration');
  };

  const status = data?.status ?? 'pending';
  const isPending = status === 'pending' || status === 'more_info';
  const isApproved = status === 'approved' || data?.is_verified;
  const isRejected = status === 'rejected';

  return (
    <SafeAreaView style={globalStyles.container}>
      <Header title="Hali ya Maombi" showLogo={false} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {loading ? (
          <ActivityIndicator color={COLORS.primary} size="large" />
        ) : (
          <>
            <View style={styles.iconCircle}>
              <Text style={styles.icon}>
                {isApproved ? '✅' : isRejected ? '❌' : '⏳'}
              </Text>
            </View>

            {isPending && (
              <>
                <Text style={styles.title}>Maombi Yanakaguliwa</Text>
                <Text style={styles.message}>
                  {STRINGS.driver.kycSubmitPendingMsg}
                </Text>
                <Text style={styles.smsNote}>{STRINGS.driver.kycApprovedSms}</Text>
                {status === 'more_info' && data?.admin_notes ? (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteTitle}>Maelezo ya Msimamizi:</Text>
                    <Text style={styles.noteText}>{data.admin_notes}</Text>
                    <CustomButton
                      title={STRINGS.driver.kycResubmit}
                      onPress={handleReapply}
                      style={styles.btn}
                    />
                  </View>
                ) : null}
              </>
            )}

            {isApproved && (
              <>
                <Text style={styles.title}>{STRINGS.driver.kycApprovedTitle}</Text>
                <Text style={styles.message}>
                  Maombi yako yameidhinishwa na msimamizi. Unaweza kuingia sasa.
                </Text>
                <CustomButton
                  title={STRINGS.driver.kycApprovedEnter}
                  onPress={handleEnterApp}
                  loading={entering}
                  style={styles.btn}
                />
              </>
            )}

            {isRejected && (
              <>
                <Text style={styles.title}>{STRINGS.driver.kycRejectedTitle}</Text>
                <Text style={styles.message}>
                  {data?.rejection_reason ??
                    'Tafadhali wasiliana na msaada kwa maelezo zaidi.'}
                </Text>
                <CustomButton
                  title={STRINGS.driver.kycReapply}
                  onPress={handleReapply}
                  variant="outline"
                  style={styles.btn}
                />
              </>
            )}

            <Text style={styles.phone}>Simu: {phone}</Text>
            {data?.face_match_score != null && (
              <Text style={styles.meta}>
                AI Face Match: {(data.face_match_score * 100).toFixed(0)}%
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.mapOverlay,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  icon: {fontSize: 40},
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },
  message: {
    fontSize: theme.fontSize.md,
    color: COLORS.text,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: theme.spacing.sm,
  },
  smsNote: {
    fontSize: theme.fontSize.sm,
    color: COLORS.secondary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },
  noteBox: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  noteTitle: {fontWeight: '800', color: COLORS.primary, marginBottom: 6},
  noteText: {color: COLORS.text, lineHeight: 20},
  btn: {width: '100%', marginTop: theme.spacing.sm},
  phone: {marginTop: theme.spacing.lg, color: COLORS.textSecondary},
  meta: {marginTop: 4, color: COLORS.textSecondary, fontSize: 12},
});
