/**
 * Malipo — M-Pesa STK Push (simulated) + fedha taslimu + risiti.
 */
import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Alert,
  ScrollView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {InputField} from '../../components/InputField';
import {CustomButton} from '../../components/CustomButton';
import {Header} from '../../components/Header';
import {DemoModeBanner} from '../../components/DemoModeBanner';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {
  confirmPayment,
  initiateMpesaStkPush,
  payWithCash,
  type PaymentReceipt,
  type StkPushResponse,
} from '../../api/payments';
import {getTrip} from '../../api/trips';
import {checkBackendHealth, getApiErrorMessage, isNetworkError} from '../../api/apiClient';
import {getServiceLabel, getVehicleLabel} from '../../utils/serviceLabels';
import type {CustomerStackParamList} from '../../navigation/CustomerNavigator';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Payment'>;

type PaymentStep = 'summary' | 'stk_pending' | 'success' | 'error';

const DEMO_RECEIPT: PaymentReceipt = {
  payment_id: 0,
  trip_id: 'demo',
  method: 'mpesa',
  amount: 8200,
  status: 'completed',
  reference: 'QJK9A2B4C1',
  mpesa_receipt: 'QJK9A2B4C1',
  phone: '255700000000',
  completed_at: new Date().toISOString(),
  trip_is_paid: true,
};

function formatPhoneInput(value: string): string {
  return value.replace(/[^\d+]/g, '');
}

function StkPendingView({message}: {message: string}) {
  const pulse = useRef(new Animated.Value(0.4)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const p = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {toValue: 1, duration: 700, useNativeDriver: true}),
        Animated.timing(pulse, {toValue: 0.4, duration: 700, useNativeDriver: true}),
      ]),
    );
    const s = Animated.loop(
      Animated.timing(spin, {toValue: 1, duration: 2000, useNativeDriver: true}),
    );
    p.start();
    s.start();
    return () => {
      p.stop();
      s.stop();
    };
  }, [pulse, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.stkCard}>
      <Animated.View style={[styles.mpesaIconWrap, {opacity: pulse}]}>
        <Animated.Text style={[styles.mpesaIcon, {transform: [{rotate}]}]}>
          📲
        </Animated.Text>
      </Animated.View>
      <Text style={styles.stkTitle}>{STRINGS.stkPushTitle}</Text>
      <Text style={styles.stkHint}>{STRINGS.stkPushHint}</Text>
      <Text style={styles.stkSub}>{STRINGS.stkPushWaiting}</Text>
      <ActivityIndicator
        size="large"
        color={COLORS.secondary}
        style={styles.stkSpinner}
      />
      <Text style={styles.stkMessage}>{message}</Text>
    </View>
  );
}

function ReceiptView({
  receipt,
  onContinue,
}: {
  receipt: PaymentReceipt;
  onContinue: () => void;
}) {
  return (
    <View style={styles.receiptCard}>
      <View style={styles.successBadge}>
        <Text style={styles.successIcon}>✓</Text>
      </View>
      <Text style={styles.successTitle}>{STRINGS.paymentSuccess}</Text>
      <Text style={styles.receiptHeading}>{STRINGS.receiptTitle}</Text>

      <View style={styles.receiptRow}>
        <Text style={styles.receiptLabel}>{STRINGS.receiptReference}</Text>
        <Text style={styles.receiptValue}>
          {receipt.mpesa_receipt || receipt.reference}
        </Text>
      </View>
      <View style={styles.receiptRow}>
        <Text style={styles.receiptLabel}>Njia</Text>
        <Text style={styles.receiptValue}>
          {receipt.method === 'mpesa' ? STRINGS.mpesa : STRINGS.cash}
        </Text>
      </View>
      {receipt.phone ? (
        <View style={styles.receiptRow}>
          <Text style={styles.receiptLabel}>Simu</Text>
          <Text style={styles.receiptValue}>{receipt.phone}</Text>
        </View>
      ) : null}
      <View style={[styles.receiptRow, styles.receiptTotal]}>
        <Text style={styles.receiptTotalLabel}>{STRINGS.totalFare}</Text>
        <Text style={styles.receiptTotalValue}>
          TZS {receipt.amount.toLocaleString('sw-TZ')}
        </Text>
      </View>

      <CustomButton
        title={STRINGS.continueToRating}
        onPress={onContinue}
        style={styles.continueBtn}
      />
    </View>
  );
}

export const PaymentScreen: React.FC<Props> = ({navigation, route}) => {
  const {tripId, amount: routeAmount} = route.params;
  const isDemoTrip = tripId.startsWith('demo');

  const [step, setStep] = useState<PaymentStep>('summary');
  const [method, setMethod] = useState<'mpesa' | 'cash'>('mpesa');
  const [phone, setPhone] = useState('255');
  const [amount, setAmount] = useState(routeAmount);
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [serviceLabel, setServiceLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [stkInfo, setStkInfo] = useState<StkPushResponse | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      const online = await checkBackendHealth();
      if (mounted) {
        setBackendOnline(online);
      }
      if (isDemoTrip || !online) {
        setPickup('Kinondoni, Dar es Salaam');
        setDropoff('Posta, Dar es Salaam');
        setServiceLabel(getServiceLabel('personal_ride'));
        return;
      }
      try {
        const trip = await getTrip(tripId);
        if (!mounted) {
          return;
        }
        setPickup(trip.pickup_address);
        setDropoff(trip.dropoff_address);
        setServiceLabel(
          `${getServiceLabel(trip.service_type)} • ${getVehicleLabel(trip.vehicle_type)}`,
        );
        setAmount(trip.final_fare ?? trip.estimated_fare ?? routeAmount);
        if (trip.is_paid) {
          setReceipt({
            ...DEMO_RECEIPT,
            trip_id: tripId,
            amount: trip.final_fare ?? trip.estimated_fare,
          });
          setStep('success');
        }
      } catch {
        // tumia thamani za njia
      }
    })();
    return () => {
      mounted = false;
    };
  }, [tripId, isDemoTrip, routeAmount]);

  const runDemoStkFlow = async () => {
    setStep('stk_pending');
    setStkInfo({
      ...({} as StkPushResponse),
      customer_message: STRINGS.stkPushHint,
      simulated_delay_seconds: 4,
    });
    await new Promise(r => setTimeout(r, 4000));
    setReceipt({...DEMO_RECEIPT, trip_id: tripId, amount});
    setStep('success');
  };

  const handleMpesaPay = async () => {
    const trimmed = formatPhoneInput(phone);
    if (trimmed.length < 9) {
      Alert.alert(STRINGS.appName, 'Weka nambari sahihi ya M-Pesa (07... au 255...).');
      return;
    }

    if (isDemoTrip || backendOnline === false) {
      setLoading(true);
      try {
        await runDemoStkFlow();
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const stk = await initiateMpesaStkPush({
        trip_id: tripId,
        phone: trimmed,
        amount,
      });
      setStkInfo(stk);
      setStep('stk_pending');

      const delayMs = (stk.simulated_delay_seconds ?? 4) * 1000;
      await new Promise(r => setTimeout(r, delayMs));

      const confirmed = await confirmPayment({
        payment_id: stk.payment_id,
        checkout_request_id: stk.checkout_request_id,
        simulate_success: true,
      });
      setReceipt(confirmed);
      setStep('success');
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, STRINGS.paymentFailed));
      setStep('error');
      if (isNetworkError(err)) {
        Alert.alert(
          STRINGS.appName,
          'Hakuna mtandao. Tumia mode ya majaribio au jaribu tena.',
          [
            {text: 'Ghairi', style: 'cancel'},
            {text: 'Jaribu Demo', onPress: () => void runDemoStkFlow()},
          ],
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCashPay = async () => {
    if (isDemoTrip || backendOnline === false) {
      setReceipt({...DEMO_RECEIPT, trip_id: tripId, amount, method: 'cash'});
      setStep('success');
      return;
    }

    setLoading(true);
    try {
      const result = await payWithCash({trip_id: tripId, amount});
      setReceipt(result);
      setStep('success');
    } catch (err) {
      if (isNetworkError(err)) {
        setReceipt({...DEMO_RECEIPT, trip_id: tripId, amount, method: 'cash'});
        setStep('success');
      } else {
        Alert.alert(STRINGS.appName, getApiErrorMessage(err, STRINGS.paymentFailed));
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePay = () => {
    if (method === 'mpesa') {
      void handleMpesaPay();
    } else {
      void handleCashPay();
    }
  };

  const connectionMode =
    backendOnline === null ? 'checking' : backendOnline && !isDemoTrip ? 'live' : 'demo';

  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <Header title={STRINGS.payment} showLogo={false} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <DemoModeBanner mode={connectionMode} />

        <View style={styles.secureBanner}>
          <Text style={styles.secureIcon}>🔒</Text>
          <Text style={styles.secureText}>{STRINGS.paymentSecure}</Text>
        </View>

        {step === 'summary' && (
          <>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>{STRINGS.paymentSummary}</Text>
              <Text style={styles.tripId}>Safari #{tripId.slice(0, 12)}</Text>
              <View style={styles.routeRow}>
                <Text style={styles.dotGreen}>●</Text>
                <Text style={styles.routeText}>{pickup || '—'}</Text>
              </View>
              <View style={styles.routeRow}>
                <Text style={styles.dotRed}>●</Text>
                <Text style={styles.routeText}>{dropoff || '—'}</Text>
              </View>
              {serviceLabel ? (
                <Text style={styles.serviceText}>{serviceLabel}</Text>
              ) : null}
              <View style={styles.amountBox}>
                <Text style={styles.amountLabel}>{STRINGS.totalFare}</Text>
                <Text style={styles.amountValue}>
                  TZS {amount.toLocaleString('sw-TZ')}
                </Text>
              </View>
            </View>

            <View style={styles.methods}>
              <TouchableOpacity
                style={[styles.method, method === 'mpesa' && styles.methodActive]}
                onPress={() => setMethod('mpesa')}
                activeOpacity={0.85}>
                <Text style={styles.methodEmoji}>📲</Text>
                <Text
                  style={[
                    styles.methodText,
                    method === 'mpesa' && styles.methodTextActive,
                  ]}>
                  {STRINGS.mpesa}
                </Text>
                <Text style={styles.methodHint}>STK Push — haraka & salama</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.method, method === 'cash' && styles.methodActive]}
                onPress={() => setMethod('cash')}
                activeOpacity={0.85}>
                <Text style={styles.methodEmoji}>💵</Text>
                <Text
                  style={[
                    styles.methodText,
                    method === 'cash' && styles.methodTextActive,
                  ]}>
                  {STRINGS.cash}
                </Text>
                <Text style={styles.methodHint}>Lipa dereva moja kwa moja</Text>
              </TouchableOpacity>
            </View>

            {method === 'mpesa' && (
              <InputField
                label="Nambari ya M-Pesa"
                value={phone}
                onChangeText={t => setPhone(formatPhoneInput(t))}
                placeholder="2557XXXXXXXX"
                keyboardType="phone-pad"
              />
            )}

            <CustomButton
              title={method === 'mpesa' ? STRINGS.payWithMpesa : STRINGS.payNow}
              onPress={handlePay}
              loading={loading}
              disabled={loading}
              style={styles.payBtn}
            />
          </>
        )}

        {step === 'stk_pending' && (
          <StkPendingView
            message={stkInfo?.customer_message ?? STRINGS.stkPushHint}
          />
        )}

        {step === 'success' && receipt && (
          <ReceiptView
            receipt={receipt}
            onContinue={() => navigation.replace('Rating', {tripId})}
          />
        )}

        {step === 'error' && (
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>{STRINGS.paymentFailed}</Text>
            <Text style={styles.errorMsg}>{errorMsg}</Text>
            <CustomButton
              title="Jaribu Tena"
              onPress={() => setStep('summary')}
              style={styles.payBtn}
            />
            <CustomButton
              title={STRINGS.cash}
              variant="outline"
              onPress={() => {
                setMethod('cash');
                void handleCashPay();
              }}
              style={styles.cashFallback}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scroll: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  secureBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 10,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  secureIcon: {fontSize: 16},
  secureText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderTopWidth: 4,
    borderTopColor: COLORS.primary,
    ...theme.shadow.card,
  },
  summaryTitle: {
    fontSize: theme.fontSize.xs,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  tripId: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: theme.spacing.sm,
  },
  routeRow: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6},
  dotGreen: {color: COLORS.secondary, marginRight: 8, fontSize: 12},
  dotRed: {color: COLORS.error, marginRight: 8, fontSize: 12},
  routeText: {flex: 1, fontWeight: '600', color: COLORS.text, lineHeight: 20},
  serviceText: {
    marginTop: 8,
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: theme.fontSize.sm,
  },
  amountBox: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  amountValue: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.secondary,
    marginTop: 4,
  },
  methods: {flexDirection: 'row', gap: 12, marginBottom: theme.spacing.md},
  method: {
    flex: 1,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  methodActive: {
    borderColor: COLORS.secondary,
    backgroundColor: 'rgba(16,185,129,0.08)',
  },
  methodEmoji: {fontSize: 28, marginBottom: 6},
  methodText: {
    fontWeight: '800',
    color: COLORS.text,
    fontSize: theme.fontSize.sm,
  },
  methodTextActive: {color: COLORS.primary},
  methodHint: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
  },
  payBtn: {
    marginTop: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 18,
  },
  cashFallback: {marginTop: theme.spacing.sm},
  stkCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  mpesaIconWrap: {marginBottom: theme.spacing.md},
  mpesaIcon: {fontSize: 56},
  stkTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
  stkHint: {
    fontSize: theme.fontSize.md,
    fontWeight: '700',
    color: COLORS.secondary,
    marginTop: theme.spacing.sm,
    textAlign: 'center',
  },
  stkSub: {
    fontSize: theme.fontSize.sm,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  stkSpinner: {marginTop: theme.spacing.lg},
  stkMessage: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  receiptCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  successBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  successIcon: {color: COLORS.white, fontSize: 36, fontWeight: '800'},
  successTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  receiptHeading: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    fontWeight: '700',
    color: COLORS.textSecondary,
    alignSelf: 'flex-start',
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  receiptLabel: {color: COLORS.textSecondary, fontWeight: '600'},
  receiptValue: {color: COLORS.text, fontWeight: '800'},
  receiptTotal: {borderBottomWidth: 0, marginTop: 8},
  receiptTotalLabel: {fontWeight: '800', color: COLORS.primary, fontSize: 16},
  receiptTotalValue: {fontWeight: '800', color: COLORS.secondary, fontSize: 18},
  continueBtn: {
    marginTop: theme.spacing.lg,
    width: '100%',
    borderRadius: theme.borderRadius.lg,
  },
  errorCard: {
    backgroundColor: COLORS.white,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error,
    ...theme.shadow.card,
  },
  errorTitle: {
    fontWeight: '800',
    color: COLORS.error,
    fontSize: theme.fontSize.lg,
  },
  errorMsg: {
    marginTop: 8,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
});
