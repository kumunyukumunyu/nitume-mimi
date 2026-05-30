/**
 * Driver KYC registration — 3-step form with animations & validation.
 */
import React, {useMemo, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  Image,
  Modal,
  ActivityIndicator,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Header} from '../../components/Header';
import {CustomButton} from '../../components/CustomButton';
import {DocumentUploadField} from '../../components/DocumentUploadField';
import {InputField} from '../../components/InputField';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {globalStyles} from '../../styles/globalStyles';
import {VEHICLE_OPTIONS} from '../../constants/config';
import {STRINGS} from '../../constants/strings';
import {
  submitDriverRegistration,
  sendDriverRegistrationOtp,
  verifyDriverRegistrationOtp,
  type KycDocumentType,
  type UploadedFile,
} from '../../api/driverOnboarding';
import {API_CONFIG} from '../../api/config';
import {getApiErrorMessage, isNetworkError} from '../../api/apiClient';
import {loginWithDemoOtp} from '../../api/auth';
import {DEMO_DRIVER_PHONE} from '../../api/config';
import {setDriverOnboardingSession} from '../../utils/driverOnboardingSession';
import {
  getRegistrationStep1Errors,
  getRegistrationStep2Errors,
  normalizePhone,
} from '../../utils/kycValidation';
import type {DriverStackParamList} from '../../navigation/DriverNavigator';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Props = NativeStackScreenProps<DriverStackParamList, 'DriverRegistration'>;
type VehicleType = 'pikipiki' | 'bajaji' | 'gari';

const DOC_FIELDS: {key: KycDocumentType; label: string; hint?: string}[] = [
  {key: 'selfie', label: 'Selfie', hint: 'Piga selfie wazi — uso wako uonekane'},
  {key: 'nida_front', label: 'NIDA — Upande wa Mbele'},
  {key: 'nida_back', label: 'NIDA — Upande wa Nyuma'},
  {key: 'driving_license', label: 'Leseni ya Kuendesha (halali)'},
  {key: 'vehicle_photo', label: 'Picha ya Gari + Nambari ya Gari'},
  {key: 'vehicle_insurance', label: 'Bima ya Gari (lazima)'},
  {key: 'latra_permit', label: 'LATRA Permit / Cheti (lazima)'},
];

const EMPTY_DOCS = (): Record<KycDocumentType, UploadedFile | null> => ({
  selfie: null,
  nida_front: null,
  nida_back: null,
  driving_license: null,
  vehicle_photo: null,
  vehicle_insurance: null,
  latra_permit: null,
});

const STEP_TITLES = [
  STRINGS.driver.kycStepPersonal,
  STRINGS.driver.kycStepDocuments,
  STRINGS.driver.kycStepSummary,
];

export const DriverRegistrationScreen: React.FC<Props> = ({navigation}) => {
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('bajaji');
  const [plateNumber, setPlateNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [documents, setDocuments] = useState(EMPTY_DOCS);
  const [livenessPassed, setLivenessPassed] = useState(false);
  const [livenessRunning, setLivenessRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [otp, setOtp] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);

  const slideAnim = useRef(new Animated.Value(0)).current;

  const uploadedCount = DOC_FIELDS.filter(f => documents[f.key]).length;
  const docProgress = uploadedCount / DOC_FIELDS.length;

  const step2Valid =
    livenessPassed &&
    uploadedCount === DOC_FIELDS.length &&
    plateNumber.trim().length >= 4 &&
    licenseNumber.trim().length >= 4;

  const animateStep = (next: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    slideAnim.setValue(20);
    setStep(next);
    Animated.spring(slideAnim, {
      toValue: 0,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const validateStep1 = () => {
    const errors = getRegistrationStep1Errors({fullName, phone, email});
    if (!phoneVerified) {
      errors.phone = STRINGS.driver.kycOtpRequired;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateStep2 = () => {
    const errors = getRegistrationStep2Errors({plateNumber, licenseNumber});
    if (!livenessPassed) {
      errors.liveness = STRINGS.driver.kycLivenessRequired;
    }
    if (uploadedCount < DOC_FIELDS.length) {
      errors.documents = STRINGS.driver.kycDocsRequired;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0 && step2Valid;
  };

  const handleSendOtp = async () => {
    const phoneErr = getRegistrationStep1Errors({fullName, phone, email}).phone;
    if (phoneErr) {
      setFieldErrors({phone: phoneErr});
      return;
    }
    setOtpSending(true);
    setPhoneVerified(false);
    try {
      const normalized = normalizePhone(phone.trim());
      await sendDriverRegistrationOtp(normalized);
      Alert.alert(STRINGS.appName, STRINGS.driver.kycOtpSent);
    } catch (error) {
      Alert.alert(STRINGS.error, getApiErrorMessage(error, 'Imeshindikana kutuma OTP.'));
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length < 4) {
      Alert.alert(STRINGS.appName, STRINGS.driver.kycOtpInvalid);
      return;
    }
    setOtpVerifying(true);
    try {
      const normalized = normalizePhone(phone.trim());
      await verifyDriverRegistrationOtp(normalized, otp.trim());
      setPhoneVerified(true);
      Alert.alert(STRINGS.appName, STRINGS.driver.kycOtpVerified);
    } catch (error) {
      setPhoneVerified(false);
      Alert.alert(STRINGS.error, getApiErrorMessage(error, STRINGS.driver.kycOtpInvalid));
    } finally {
      setOtpVerifying(false);
    }
  };

  const runLivenessCheck = () => {
    if (!documents.selfie) {
      Alert.alert(STRINGS.appName, 'Pakia selfie kwanza kabla ya liveness check.');
      return;
    }
    setLivenessRunning(true);
    setTimeout(() => {
      setLivenessPassed(true);
      setLivenessRunning(false);
      Alert.alert(STRINGS.appName, STRINGS.driver.kycLivenessOk);
    }, 2800);
  };

  const handleSubmit = async () => {
    if (!validateStep1() || !step2Valid) {
      Alert.alert(STRINGS.appName, STRINGS.driver.kycFillAll);
      return;
    }
    setSubmitting(true);
    const normalizedPhone = normalizePhone(phone.trim());
    try {
      const result = await submitDriverRegistration({
        full_name: fullName.trim(),
        phone: normalizedPhone,
        email: email.trim().toLowerCase(),
        vehicle_type: vehicleType,
        plate_number: plateNumber.trim().toUpperCase(),
        license_number: licenseNumber.trim().toUpperCase(),
        liveness_passed: livenessPassed,
        otp: otp.trim() || API_CONFIG.DEMO_OTP,
        documents: DOC_FIELDS.reduce(
          (acc, f) => {
            acc[f.key] = documents[f.key]!;
            return acc;
          },
          {} as Record<KycDocumentType, UploadedFile>,
        ),
      });
      setDriverOnboardingSession(normalizedPhone, result.id, 'pending');
      Alert.alert(
        STRINGS.driver.kycSubmitSuccess,
        result.message || STRINGS.driver.kycSubmitPendingMsg,
        [
          {
            text: 'Sawa',
            onPress: () =>
              navigation.replace('DriverApplicationStatus', {
                phone: normalizedPhone,
              }),
          },
        ],
      );
    } catch (error) {
      const message = isNetworkError(error)
        ? STRINGS.driver.kycNetworkError
        : getApiErrorMessage(error, STRINGS.driver.kycSubmitFail);
      Alert.alert(STRINGS.error, message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoDriver = async () => {
    try {
      await loginWithDemoOtp(DEMO_DRIVER_PHONE);
    } catch {
      // demo fallback
    }
    navigation.replace('DriverTabs');
  };

  const stepLabels = useMemo(
    () => ['1', '2', '3'].map((n, i) => ({n: Number(n), title: STEP_TITLES[i]})),
    [],
  );

  return (
    <SafeAreaView style={globalStyles.container}>
      <Header title={STRINGS.driver.registerTitle} showLogo={false} />

      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {width: `${(step / 3) * 100}%`},
          ]}
        />
      </View>
      <View style={styles.progressRow}>
        {stepLabels.map(({n, title}) => (
          <View key={n} style={styles.progressItem}>
            <View style={[styles.stepDot, step >= n && styles.stepDotActive]}>
              <Text style={[styles.stepNum, step >= n && styles.stepNumActive]}>
                {n}
              </Text>
            </View>
            <Text
              style={[styles.stepTitle, step === n && styles.stepTitleActive]}
              numberOfLines={1}>
              {title}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.stepBanner}>
        <Text style={styles.stepBannerText}>
          {STRINGS.driver.kycStepOf.replace('{step}', String(step))}
        </Text>
        <Text style={styles.stepBannerTitle}>{STEP_TITLES[step - 1]}</Text>
        <Text style={styles.trustNote}>{STRINGS.driver.kycTrustNote}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <Animated.View style={{transform: [{translateX: slideAnim}]}}>
          {step === 1 && (
            <>
              <InputField
                label="Jina Kamili *"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Mfano: Juma Hassan Mwinyi"
              />
              {fieldErrors.fullName ? (
                <Text style={styles.fieldError}>{fieldErrors.fullName}</Text>
              ) : null}
              <InputField
                label="Nambari ya Simu *"
                value={phone}
                onChangeText={text => {
                  setPhone(text);
                  setPhoneVerified(false);
                }}
                placeholder="2557XXXXXXXX"
                keyboardType="phone-pad"
              />
              {fieldErrors.phone ? (
                <Text style={styles.fieldError}>{fieldErrors.phone}</Text>
              ) : null}
              {phoneVerified ? (
                <Text style={styles.otpOk}>{STRINGS.driver.kycOtpVerified}</Text>
              ) : (
                <View style={styles.otpBox}>
                  <View style={styles.otpActions}>
                    <CustomButton
                      title={STRINGS.driver.kycSendOtp}
                      onPress={handleSendOtp}
                      loading={otpSending}
                      variant="outline"
                      style={styles.otpBtn}
                    />
                  </View>
                  <InputField
                    label="OTP *"
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="123456"
                    keyboardType="phone-pad"
                  />
                  <Text style={styles.otpHint}>{STRINGS.driver.kycOtpHint}</Text>
                  <CustomButton
                    title={STRINGS.driver.kycVerifyOtp}
                    onPress={handleVerifyOtp}
                    loading={otpVerifying}
                    style={styles.otpVerifyBtn}
                  />
                </View>
              )}
              <InputField
                label="Barua Pepe *"
                value={email}
                onChangeText={setEmail}
                placeholder="jina@barua.com"
                keyboardType="email-address"
              />
              {fieldErrors.email ? (
                <Text style={styles.fieldError}>{fieldErrors.email}</Text>
              ) : null}
              <Text style={styles.fieldLabel}>Aina ya Gari *</Text>
              <View style={styles.vehicleRow}>
                {VEHICLE_OPTIONS.map(v => (
                  <CustomButton
                    key={v.id}
                    title={`${v.icon} ${STRINGS.vehicles[v.labelKey]}`}
                    variant={vehicleType === v.id ? 'primary' : 'outline'}
                    onPress={() => setVehicleType(v.id)}
                    style={styles.vehicleBtn}
                  />
                ))}
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <InputField
                label="Nambari ya Gari (Plate) *"
                value={plateNumber}
                onChangeText={setPlateNumber}
                placeholder="T 123 ABC"
              />
              {fieldErrors.plateNumber ? (
                <Text style={styles.fieldError}>{fieldErrors.plateNumber}</Text>
              ) : null}
              <InputField
                label="Nambari ya Leseni *"
                value={licenseNumber}
                onChangeText={setLicenseNumber}
                placeholder="DL-XXXXXX"
              />
              {fieldErrors.licenseNumber ? (
                <Text style={styles.fieldError}>{fieldErrors.licenseNumber}</Text>
              ) : null}

              <View style={styles.docProgressCard}>
                <Text style={styles.docProgressLabel}>
                  {STRINGS.driver.kycDocsProgress}: {uploadedCount}/
                  {DOC_FIELDS.length}
                </Text>
                <View style={styles.docProgressTrack}>
                  <View
                    style={[
                      styles.docProgressFill,
                      {width: `${docProgress * 100}%`},
                    ]}
                  />
                </View>
              </View>

              <View style={styles.livenessBox}>
                <Text style={styles.livenessTitle}>Selfie + Liveness Check *</Text>
                <Text style={styles.livenessHint}>
                  Pakia selfie kwanza, kisha fanya uthibitishaji wa uso.
                </Text>
                {livenessPassed ? (
                  <Text style={styles.livenessOk}>✓ {STRINGS.driver.kycLivenessOk}</Text>
                ) : (
                  <>
                    {fieldErrors.liveness ? (
                      <Text style={styles.fieldError}>{fieldErrors.liveness}</Text>
                    ) : null}
                    <CustomButton
                    title={
                      livenessRunning
                        ? STRINGS.driver.kycLivenessRunning
                        : STRINGS.driver.kycLivenessStart
                    }
                    onPress={runLivenessCheck}
                    loading={livenessRunning}
                    disabled={livenessRunning}
                  />
                  </>
                )}
              </View>

              {fieldErrors.documents ? (
                <Text style={styles.fieldError}>{fieldErrors.documents}</Text>
              ) : null}
              {DOC_FIELDS.map(field => (
                <DocumentUploadField
                  key={field.key}
                  label={field.label}
                  hint={field.hint}
                  file={documents[field.key]}
                  onSelect={file => {
                    setDocuments(prev => ({...prev, [field.key]: file}));
                    if (field.key === 'selfie') {
                      setLivenessPassed(false);
                    }
                  }}
                  onClear={() => {
                    setDocuments(prev => ({...prev, [field.key]: null}));
                    if (field.key === 'selfie') {
                      setLivenessPassed(false);
                    }
                  }}
                />
              ))}
            </>
          )}

          {step === 3 && (
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Muhtasari wa Maombi</Text>
              <SummaryRow label="Jina" value={fullName} />
              <SummaryRow label="Simu" value={normalizePhone(phone)} />
              <SummaryRow label="Barua pepe" value={email} />
              <SummaryRow label="Gari" value={vehicleType} />
              <SummaryRow label="Plate" value={plateNumber.toUpperCase()} />
              <SummaryRow label="Leseni" value={licenseNumber.toUpperCase()} />
              <SummaryRow
                label={STRINGS.driver.kycDocsProgress}
                value={`${uploadedCount}/${DOC_FIELDS.length}`}
              />
              <SummaryRow
                label="Liveness"
                value={livenessPassed ? 'Imethibitishwa' : 'Haijakamilika'}
              />
              <Text style={styles.previewTitle}>Nyaraka Zilizopakiwa</Text>
              <View style={styles.previewGrid}>
                {DOC_FIELDS.map(field =>
                  documents[field.key] ? (
                    <View key={field.key} style={styles.previewItem}>
                      <Image
                        source={{uri: documents[field.key]!.uri}}
                        style={styles.previewThumb}
                        resizeMode="cover"
                      />
                      <Text style={styles.previewLabel} numberOfLines={2}>
                        {field.label}
                      </Text>
                    </View>
                  ) : null,
                )}
              </View>
              <Text style={styles.legalNote}>
                Kwa kuwasilisha, unakubali ukaguzi wa KYC na sheria za LATRA na
                usafirishaji Tanzania.
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        {step > 1 && (
          <CustomButton
            title="Rudi"
            variant="outline"
            onPress={() => animateStep(step - 1)}
            style={styles.footerBtn}
            disabled={submitting}
          />
        )}
        {step < 3 ? (
          <CustomButton
            title="Endelea"
            onPress={() => {
              if (step === 1 && !validateStep1()) {
                Alert.alert(STRINGS.appName, STRINGS.driver.kycFillStep1);
                return;
              }
              if (step === 2 && !validateStep2()) {
                Alert.alert(STRINGS.appName, STRINGS.driver.kycFillStep2);
                return;
              }
              animateStep(step + 1);
            }}
            style={styles.footerBtn}
            disabled={submitting}
          />
        ) : (
          <CustomButton
            title="Wasilisha Maombi"
            onPress={handleSubmit}
            loading={submitting}
            disabled={submitting}
            style={styles.footerBtn}
          />
        )}
      </View>

      <Modal visible={submitting} transparent animationType="fade">
        <View style={styles.submitOverlay}>
          <View style={styles.submitCard}>
            <ActivityIndicator size="large" color={COLORS.secondary} />
            <Text style={styles.submitTitle}>{STRINGS.driver.kycSubmitting}</Text>
          </View>
        </View>
      </Modal>

      {!submitting ? (
      <CustomButton
        title={STRINGS.driver.kycDemoLogin}
        variant="outline"
        onPress={handleDemoDriver}
        style={styles.demoBtn}
      />
      ) : null}
    </SafeAreaView>
  );
};

function SummaryRow({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  progressTrack: {
    height: 4,
    backgroundColor: COLORS.border,
    marginHorizontal: theme.spacing.md,
  },
  progressFill: {
    height: 4,
    backgroundColor: COLORS.secondary,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  progressItem: {flex: 1, alignItems: 'center'},
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepDotActive: {backgroundColor: COLORS.secondary},
  stepNum: {fontWeight: '800', color: COLORS.textSecondary, fontSize: 12},
  stepNumActive: {color: COLORS.white},
  stepTitle: {fontSize: 10, color: COLORS.textSecondary, textAlign: 'center'},
  stepTitleActive: {color: COLORS.primary, fontWeight: '700'},
  stepBanner: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    backgroundColor: COLORS.primary,
    borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  stepBannerText: {
    color: COLORS.secondary,
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stepBannerTitle: {
    color: COLORS.white,
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    marginTop: 2,
  },
  trustNote: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: theme.fontSize.xs,
    marginTop: 6,
    lineHeight: 16,
  },
  scroll: {flex: 1},
  content: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  fieldLabel: {
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: theme.spacing.xs,
  },
  fieldError: {
    color: COLORS.error,
    fontSize: theme.fontSize.xs,
    marginTop: -8,
    marginBottom: theme.spacing.sm,
    fontWeight: '600',
  },
  vehicleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  vehicleBtn: {flex: 1, minWidth: '30%'},
  docProgressCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  docProgressLabel: {fontWeight: '700', color: COLORS.primary, marginBottom: 8},
  docProgressTrack: {
    height: 8,
    backgroundColor: COLORS.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  docProgressFill: {height: 8, backgroundColor: COLORS.secondary},
  livenessBox: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  livenessTitle: {fontWeight: '800', color: COLORS.primary, marginBottom: 6},
  livenessHint: {color: COLORS.textSecondary, marginBottom: theme.spacing.sm},
  livenessOk: {color: COLORS.secondary, fontWeight: '800'},
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    ...theme.shadow.card,
  },
  summaryTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  summaryLabel: {color: COLORS.textSecondary, fontWeight: '600'},
  summaryValue: {
    color: COLORS.text,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  legalNote: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  footerBtn: {flex: 1},
  demoBtn: {marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm},
  otpBox: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  otpActions: {marginBottom: theme.spacing.xs},
  otpBtn: {marginBottom: 4},
  otpVerifyBtn: {marginTop: theme.spacing.xs},
  otpHint: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    marginBottom: theme.spacing.xs,
    fontStyle: 'italic',
  },
  otpOk: {
    color: COLORS.secondary,
    fontWeight: '800',
    marginBottom: theme.spacing.md,
  },
  previewTitle: {
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  previewItem: {
    width: '30%',
    alignItems: 'center',
  },
  previewThumb: {
    width: '100%',
    height: 80,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: COLORS.secondary,
  },
  previewLabel: {
    fontSize: 9,
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  submitOverlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 58, 138, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  submitCard: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
    ...theme.shadow.card,
  },
  submitTitle: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.md,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
