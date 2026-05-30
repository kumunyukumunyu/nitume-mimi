/**
 * Kuingia kwa mteja — simu + OTP (majaribio) au nywila.
 */
import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {InputField} from '../../components/InputField';
import {CustomButton} from '../../components/CustomButton';
import {STRINGS} from '../../constants/strings';
import {API_CONFIG} from '../../api/config';
import {DEMO_ACCOUNTS} from '../../constants/appInfo';
import {Header} from '../../components/Header';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {login, loginWithDemoOtp, isNetworkError} from '../../api/auth';
import type {CustomerStackParamList} from '../../navigation/CustomerNavigator';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Login'>;

export const LoginScreen: React.FC<Props> = ({navigation}) => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState<string>(API_CONFIG.DEMO_OTP);
  const [password, setPassword] = useState('');
  const [useOtp, setUseOtp] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!phone.trim()) {
      Alert.alert(STRINGS.appName, 'Weka nambari ya simu.');
      return;
    }
    setLoading(true);
    try {
      if (useOtp) {
        await loginWithDemoOtp(phone.trim());
      } else {
        await login({phone: phone.trim(), password});
      }
      navigation.replace('Home');
    } catch (error) {
      if (isNetworkError(error)) {
        Alert.alert(
          STRINGS.appName,
          'Seva haipatikani. Endelea bila kuingia (mode ya majaribio).',
          [{text: 'Endelea', onPress: () => navigation.replace('Home')}],
        );
      } else {
        Alert.alert(STRINGS.appName, 'Imeshindikana kuingia. Jaribu OTP 123456.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container} edges={['bottom']}>
      <Header title={STRINGS.login} showLogo />
      <View style={[globalStyles.screenPadding, styles.body]}>
        <View style={styles.demoBox}>
          <Text style={styles.demoTitle}>Akaunti za majaribio</Text>
          <Text style={styles.demoLine}>Mteja: {DEMO_ACCOUNTS.customer}</Text>
          <Text style={styles.demoLine}>OTP: {DEMO_ACCOUNTS.otp}</Text>
        </View>
        <InputField
          label={STRINGS.phone}
          value={phone}
          onChangeText={setPhone}
          placeholder="2557XXXXXXXX"
          keyboardType="phone-pad"
          icon="📱"
        />
        {useOtp ? (
          <InputField
            label="OTP"
            value={otp}
            onChangeText={setOtp}
            placeholder={API_CONFIG.DEMO_OTP}
            keyboardType="phone-pad"
            icon="🔢"
          />
        ) : (
          <InputField
            label={STRINGS.password}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            icon="🔒"
          />
        )}
        <TouchableOpacity onPress={() => setUseOtp(!useOtp)}>
          <Text style={styles.toggleMode}>
            {useOtp ? 'Tumia nywila badala ya OTP' : 'Tumia OTP badala ya nywila'}
          </Text>
        </TouchableOpacity>
        <CustomButton title={STRINGS.login} onPress={handleLogin} loading={loading} />
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.link}>
            {STRINGS.noAccount} {STRINGS.register}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  body: {flex: 1, justifyContent: 'center'},
  demoBox: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.secondary,
    ...theme.shadow.card,
  },
  demoTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  demoLine: {
    fontSize: theme.fontSize.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  toggleMode: {
    textAlign: 'center',
    color: COLORS.primary,
    fontWeight: '600',
    marginBottom: theme.spacing.md,
    fontSize: theme.fontSize.sm,
  },
  link: {
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    color: COLORS.secondary,
    fontWeight: '600',
  },
});
