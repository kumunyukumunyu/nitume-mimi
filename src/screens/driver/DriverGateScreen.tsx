/**
 * Driver onboarding gate — routes to registration, pending, or main app.
 */
import React, {useEffect, useState} from 'react';
import {View, ActivityIndicator, StyleSheet, Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {COLORS} from '../../styles/colors';
import {globalStyles} from '../../styles/globalStyles';
import {checkBackendHealth} from '../../api/apiClient';
import {fetchDriverApplicationStatus} from '../../api/driverOnboarding';
import {fetchDriverProfile} from '../../api/drivers';
import {loginWithDemoOtp} from '../../api/auth';
import {DEMO_DRIVER_PHONE} from '../../api/config';
import {
  getDriverOnboardingSession,
  updateDriverOnboardingStatus,
} from '../../utils/driverOnboardingSession';
import {STRINGS} from '../../constants/strings';
import type {DriverStackParamList} from '../../navigation/DriverNavigator';

type Props = NativeStackScreenProps<DriverStackParamList, 'DriverGate'>;

export const DriverGateScreen: React.FC<Props> = ({navigation}) => {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const resolveRoute = async () => {
      const session = getDriverOnboardingSession();
      const online = await checkBackendHealth();

      if (online) {
        try {
          if (session?.phone) {
            const status = await fetchDriverApplicationStatus(session.phone);
            if (cancelled) {
              return;
            }
            updateDriverOnboardingStatus(status.status as never);
            if (status.status === 'approved' || status.is_verified) {
              await loginWithDemoOtp(session.phone);
              navigation.replace('DriverTabs');
              return;
            }
            navigation.replace('DriverApplicationStatus', {phone: session.phone});
            return;
          }

          await loginWithDemoOtp(DEMO_DRIVER_PHONE);
          const profile = await fetchDriverProfile();
          if (cancelled) {
            return;
          }
          if (profile.is_verified) {
            navigation.replace('DriverTabs');
            return;
          }
        } catch {
          // fall through to registration
        }
      } else if (session?.status === 'approved') {
        navigation.replace('DriverTabs');
        return;
      } else if (session?.phone) {
        navigation.replace('DriverApplicationStatus', {phone: session.phone});
        return;
      }

      if (!cancelled) {
        navigation.replace('DriverRegistration');
      }
    };

    resolveRoute().finally(() => {
      if (!cancelled) {
        setChecking(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [navigation]);

  return (
    <SafeAreaView style={[globalStyles.container, styles.center]}>
      {checking ? (
        <>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.text}>{STRINGS.driver.kycGateChecking}</Text>
        </>
      ) : null}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  center: {justifyContent: 'center', alignItems: 'center'},
  text: {marginTop: 12, color: COLORS.textSecondary},
});
