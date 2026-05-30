import React, {useEffect, useRef} from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Modal from 'react-native-modal';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {CustomButton} from './CustomButton';

export type TripConfirmationState =
  | 'waiting_driver'
  | 'driver_found'
  | 'trip_confirmed';

export interface DriverCardInfo {
  name: string;
  vehicleLabel: string;
  plateNumber: string;
  rating: number;
  etaMinutes: number;
}

interface TripConfirmationSheetProps {
  isVisible: boolean;
  state: TripConfirmationState;
  driver: DriverCardInfo;
  /** Inaonyesha kuwa ombi linaendeshwa na Django backend */
  usingBackend?: boolean;
  /** Bado tunapiga seva kupata dereva */
  isPollingDriver?: boolean;
  /** Kuthibitisha safari kwenye backend */
  isConfirming?: boolean;
  onCancelRequest: () => void;
  onConfirmTrip: () => void;
  onRejectDriver: () => void;
}

const STATE_ORDER: TripConfirmationState[] = [
  'waiting_driver',
  'driver_found',
  'trip_confirmed',
];

function stateIndex(s: TripConfirmationState): number {
  return STATE_ORDER.indexOf(s);
}

function renderStars(rating: number) {
  const rounded = Math.max(0, Math.min(5, Math.round(rating)));
  return `${'★'.repeat(rounded)}${'☆'.repeat(5 - rounded)}`;
}

function StepIndicator({activeIndex}: {activeIndex: number}) {
  return (
    <View style={styles.steps}>
      {STATE_ORDER.map((_, i) => (
        <View
          key={i}
          style={[
            styles.stepDot,
            i <= activeIndex && styles.stepDotActive,
            i === activeIndex && styles.stepDotCurrent,
          ]}
        />
      ))}
    </View>
  );
}

function PulsingSpinner() {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.08,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    spinLoop.start();
    pulseLoop.start();
    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [spin, pulse]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View style={[styles.waitingSpinnerWrap, {transform: [{scale: pulse}]}]}>
      <Animated.View
        style={[styles.waitingSpinnerRing, {transform: [{rotate}]}]}
      />
      <ActivityIndicator size="large" color={COLORS.secondary} />
    </Animated.View>
  );
}

function SuccessCheck() {
  const scale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [scale]);

  return (
    <Animated.View style={[styles.successIcon, {transform: [{scale}]}]}>
      <Text style={styles.successIconText}>✓</Text>
    </Animated.View>
  );
}

export const TripConfirmationSheet: React.FC<TripConfirmationSheetProps> = ({
  isVisible,
  state,
  driver,
  usingBackend = false,
  isPollingDriver = false,
  isConfirming = false,
  onCancelRequest,
  onConfirmTrip,
  onRejectDriver,
}) => {
  const waitingDriver = state === 'waiting_driver';
  const tripConfirmed = state === 'trip_confirmed';
  const driverFound = state === 'driver_found';
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(16)).current;

  const activeStep = stateIndex(state);

  useEffect(() => {
    contentOpacity.setValue(0);
    contentTranslateY.setValue(16);
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.spring(contentTranslateY, {
        toValue: 0,
        friction: 9,
        tension: 65,
        useNativeDriver: true,
      }),
    ]).start();
  }, [state, contentOpacity, contentTranslateY]);

  return (
    <Modal
      isVisible={isVisible}
      onBackdropPress={
        tripConfirmed ? undefined : waitingDriver ? onCancelRequest : onRejectDriver
      }
      swipeDirection={tripConfirmed ? [] : ['down']}
      onSwipeComplete={
        tripConfirmed ? undefined : waitingDriver ? onCancelRequest : onRejectDriver
      }
      useNativeDriverForBackdrop
      style={styles.modal}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      animationInTiming={400}
      animationOutTiming={300}
      backdropTransitionOutTiming={0}>
      <Animated.View
        style={[
          styles.sheet,
          {
            opacity: contentOpacity,
            transform: [{translateY: contentTranslateY}],
          },
        ]}>
        <View style={styles.grabber} />
        <StepIndicator activeIndex={activeStep} />
        {usingBackend && (
          <Text style={styles.backendHint}>
            Ombi limeshughulikiwa na seva — dereva atapatikana kiotomatiki
          </Text>
        )}

        {waitingDriver ? (
          <>
            <Text style={styles.title}>Ombi limepelekwa</Text>
            <Text style={styles.subtitle}>
              Subiri kidogo, madereva walio karibu wanaangalia ombi lako...
            </Text>
            <View style={styles.waitingCard}>
              <PulsingSpinner />
              <Text style={styles.waitingTitle}>Tunatafuta dereva wa karibu</Text>
              <Text style={styles.waitingMeta}>
                {isPollingDriver
                  ? 'Tunapiga seva — dereva atajitokeza hapa moja kwa moja'
                  : 'Inachukua sekunde chache tu'}
              </Text>
            </View>
            <DangerButton
              label="Ghairi Ombi"
              onPress={onCancelRequest}
              disabled={isPollingDriver && usingBackend}
            />
          </>
        ) : driverFound ? (
          <>
            <Text style={styles.title}>Dereva Amepatikana!</Text>
            <Text style={styles.subtitle}>
              Chagua kuthibitisha au kukataa ndani ya sekunde chache.
            </Text>
            <View style={styles.driverCard}>
              <View style={styles.avatarWrap}>
                <Image
                  source={{
                    uri: `https://ui-avatars.com/api/?name=${encodeURIComponent(driver.name)}&background=1E3A8A&color=fff&size=128`,
                  }}
                  style={styles.avatar}
                />
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>✓</Text>
                </View>
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{driver.name}</Text>
                <View style={styles.vehicleRow}>
                  <Text style={styles.vehicleTag}>{driver.vehicleLabel}</Text>
                  <Text style={styles.plateTag}>{driver.plateNumber}</Text>
                </View>
                <Text style={styles.metaText}>
                  {renderStars(driver.rating)} ({driver.rating.toFixed(1)})
                </Text>
                <Text style={styles.etaText}>
                  Anafika ndani ya dakika {driver.etaMinutes}
                </Text>
              </View>
            </View>

            <CustomButton
              title="Thibitisha Safari"
              onPress={onConfirmTrip}
              variant="primary"
              loading={isConfirming}
              disabled={isConfirming}
              style={styles.primaryBtn}
            />
            <DangerButton label="Kataa Dereva" onPress={onRejectDriver} />
          </>
        ) : (
          <>
            <SuccessCheck />
            <Text style={styles.title}>Safari inaendelea...</Text>
            <Text style={styles.subtitle}>
              Ombi limethibitishwa. Tunaunganisha na ufuatiliaji wa safari sasa hivi.
            </Text>
            <View style={styles.successBadge}>
              <Text style={styles.successBadgeText}>Safari imethibitishwa</Text>
            </View>
          </>
        )}
      </Animated.View>
    </Modal>
  );
};

function DangerButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <TouchableOpacity
      activeOpacity={1}
      disabled={disabled}
      onPressIn={() => {
        Animated.spring(scale, {
          toValue: 0.97,
          friction: 8,
          useNativeDriver: true,
        }).start();
      }}
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: 1,
          friction: 5,
          useNativeDriver: true,
        }).start();
      }}
      onPress={onPress}>
      <Animated.View
        style={[
          styles.dangerButton,
          disabled && styles.dangerButtonDisabled,
          {transform: [{scale}]},
        ]}>
        <Text style={styles.dangerButtonText}>{label}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: theme.borderRadius.lg + 8,
    borderTopRightRadius: theme.borderRadius.lg + 8,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    ...theme.shadow.card,
  },
  grabber: {
    alignSelf: 'center',
    width: 52,
    height: 5,
    borderRadius: 99,
    backgroundColor: COLORS.border,
    marginBottom: 12,
  },
  steps: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  stepDotActive: {
    backgroundColor: 'rgba(16,185,129,0.45)',
  },
  stepDotCurrent: {
    width: 24,
    backgroundColor: COLORS.secondary,
  },
  backendHint: {
    fontSize: 11,
    color: '#047857',
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 8,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: theme.fontSize.sm,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 4,
  },
  waitingCard: {
    marginTop: 18,
    marginBottom: 16,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    paddingVertical: 20,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  waitingSpinnerWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  waitingSpinnerRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 3,
    borderColor: COLORS.secondary,
    borderTopColor: 'transparent',
    opacity: 0.55,
  },
  waitingTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  waitingMeta: {
    fontSize: 12,
    marginTop: 4,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  driverCard: {
    marginTop: 16,
    marginBottom: 18,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    ...theme.shadow.card,
  },
  avatarWrap: {
    position: 'relative',
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#dfe7f5',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  verifiedBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  verifiedText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  driverInfo: {
    flex: 1,
    marginLeft: 14,
  },
  driverName: {
    fontSize: 18,
    color: COLORS.text,
    fontWeight: '800',
  },
  vehicleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  vehicleTag: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.mapOverlay,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
  },
  plateTag: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    backgroundColor: COLORS.white,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaText: {
    marginTop: 6,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  etaText: {
    marginTop: 8,
    fontSize: 13,
    color: COLORS.secondary,
    fontWeight: '800',
  },
  primaryBtn: {
    width: '100%',
    marginBottom: 10,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 16,
  },
  dangerButton: {
    width: '100%',
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.error,
  },
  dangerButtonDisabled: {
    opacity: 0.45,
  },
  dangerButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  successIcon: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  successIconText: {
    color: COLORS.white,
    fontSize: 32,
    fontWeight: '800',
  },
  successBadge: {
    marginTop: 16,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 1,
    borderColor: COLORS.secondary,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  successBadgeText: {
    color: '#047857',
    fontWeight: '800',
    fontSize: 15,
  },
});
