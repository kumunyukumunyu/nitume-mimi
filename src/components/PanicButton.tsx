/**
 * Kitufe cha dharura — kawaida au kinachoelea (floating) kwa skrini kuu.
 */
import React, {useState} from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ViewStyle,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import {sendEmergencyAlert} from '../api/emergency';

interface PanicButtonProps {
  tripId?: string;
  /** Kinachoelea upande wa kulia chini */
  floating?: boolean;
  style?: ViewStyle;
}

export const PanicButton: React.FC<PanicButtonProps> = ({
  tripId,
  floating = false,
  style,
}) => {
  const [sending, setSending] = useState(false);

  const handlePanic = () => {
    Alert.alert(
      STRINGS.emergency,
      'Una uhakika unataka kutuma taarifa ya dharura?',
      [
        {text: STRINGS.cancel, style: 'cancel'},
        {
          text: STRINGS.confirm,
          style: 'destructive',
          onPress: async () => {
            setSending(true);
            try {
              await sendEmergencyAlert({trip_id: tripId});
              Alert.alert(STRINGS.appName, STRINGS.panicSent);
            } catch {
              Alert.alert(STRINGS.error);
            } finally {
              setSending(false);
            }
          },
        },
      ],
    );
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        floating && styles.floating,
        sending && styles.disabled,
        style,
      ]}
      onPress={handlePanic}
      disabled={sending}
      activeOpacity={0.9}>
      <Text style={[styles.icon, floating && styles.iconFloating]}>🆘</Text>
      {!floating && <Text style={styles.text}>{STRINGS.emergency}</Text>}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.error,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: theme.borderRadius.full,
    ...theme.shadow.card,
  },
  floating: {
    width: 56,
    height: 56,
    paddingHorizontal: 0,
    borderRadius: 28,
    elevation: 8,
    shadowColor: COLORS.error,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.45,
    shadowRadius: 8,
  },
  disabled: {opacity: 0.6},
  icon: {fontSize: 18},
  iconFloating: {fontSize: 22},
  text: {color: COLORS.white, fontWeight: '700', fontSize: 14, marginLeft: 8},
});
