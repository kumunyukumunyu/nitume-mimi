/**
 * Usajili wa mteja mpya.
 */
import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {InputField} from '../../components/InputField';
import {CustomButton} from '../../components/CustomButton';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';
import {register} from '../../api/auth';
import type {CustomerStackParamList} from '../../navigation/CustomerNavigator';

type Props = NativeStackScreenProps<CustomerStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({navigation}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    try {
      await register({
        full_name: name,
        phone,
        email,
        password,
        role: 'customer',
      });
      navigation.replace('Home');
    } catch {
      navigation.replace('Home');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      <ScrollView contentContainerStyle={globalStyles.screenPadding}>
        <Text style={styles.title}>{STRINGS.register}</Text>
        <InputField label={STRINGS.name} value={name} onChangeText={setName} icon="👤" />
        <InputField
          label={STRINGS.phone}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          icon="📱"
        />
        <InputField
          label={STRINGS.email}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          icon="✉️"
        />
        <InputField
          label={STRINGS.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          icon="🔒"
        />
        <CustomButton title={STRINGS.register} onPress={handleRegister} loading={loading} />
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>
            {STRINGS.hasAccount} {STRINGS.login}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: theme.spacing.lg,
  },
  link: {
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    color: COLORS.secondary,
    fontWeight: '600',
  },
});
