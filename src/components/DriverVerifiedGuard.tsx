/**
 * Blocks Driver Interface until KYC is verified by admin.
 */
import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {fetchDriverProfile} from '../api/drivers';
import {getSessionPhone} from '../api/authToken';
import {DEMO_DRIVER_PHONE} from '../api/config';
import {fetchDriverApplicationStatus} from '../api/driverOnboarding';
import {
  getDriverOnboardingSession,
  updateDriverOnboardingStatus,
} from '../utils/driverOnboardingSession';
import {COLORS} from '../styles/colors';
import {STRINGS} from '../constants/strings';
import type {DriverStackParamList} from '../navigation/DriverNavigator';

interface DriverVerifiedGuardProps {
  children: React.ReactNode;
}

export const DriverVerifiedGuard: React.FC<DriverVerifiedGuardProps> = ({
  children,
}) => {
  const navigation =
    useNavigation<NativeStackNavigationProp<DriverStackParamList>>();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const redirectUnverified = (phone: string) => {
      fetchDriverApplicationStatus(phone)
        .then(appStatus => {
          if (cancelled) {
            return;
          }
          updateDriverOnboardingStatus(appStatus.status as never);
          if (appStatus.status === 'approved' || appStatus.is_verified) {
            setAllowed(true);
            return;
          }
          navigation.replace('DriverApplicationStatus', {phone});
        })
        .catch(() => {
          if (!cancelled) {
            navigation.replace('DriverRegistration');
          }
        })
        .finally(() => {
          if (!cancelled) {
            setChecking(false);
          }
        });
    };

    const verify = async () => {
      try {
        const profile = await fetchDriverProfile();
        if (cancelled) {
          return;
        }
        if (profile.is_verified) {
          setAllowed(true);
          setChecking(false);
          return;
        }

        const phone =
          getDriverOnboardingSession()?.phone ??
          getSessionPhone() ??
          DEMO_DRIVER_PHONE;
        redirectUnverified(phone);
      } catch {
        if (cancelled) {
          return;
        }
        const sessionPhone = getDriverOnboardingSession()?.phone;
        if (sessionPhone) {
          redirectUnverified(sessionPhone);
        } else {
          navigation.replace('DriverRegistration');
          setChecking(false);
        }
      }
    };

    verify();
    return () => {
      cancelled = true;
    };
  }, [navigation]);

  if (checking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.text}>{STRINGS.driver.kycChecking}</Text>
      </View>
    );
  }

  if (!allowed) {
    return null;
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  text: {marginTop: 12, color: COLORS.textSecondary},
});
