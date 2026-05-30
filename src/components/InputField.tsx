/**
 * Sehemu ya ingizo — lebo, placeholder, na ikoni ya hiari.
 */
import React from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  icon?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'phone-pad' | 'email-address';
  multiline?: boolean;
  /** Bila kadi ya nje — kwa matumizi ndani ya kadi kubwa */
  embedded?: boolean;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secureTextEntry,
  keyboardType = 'default',
  multiline = false,
  embedded = false,
}) => {
  return (
    <View style={[styles.wrapper, embedded && styles.wrapperEmbedded]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, embedded && styles.inputRowEmbedded]}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <TextInput
          style={[styles.input, multiline && styles.multiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          multiline={multiline}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {marginBottom: theme.spacing.md},
  wrapperEmbedded: {marginBottom: 0},
  label: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: theme.spacing.xs,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: theme.spacing.md,
    ...theme.shadow.card,
  },
  inputRowEmbedded: {
    backgroundColor: COLORS.background,
    shadowOpacity: 0,
    elevation: 0,
    borderColor: COLORS.border,
  },
  icon: {fontSize: 18, marginRight: theme.spacing.sm},
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: theme.fontSize.md,
    color: COLORS.text,
  },
  multiline: {minHeight: 80, textAlignVertical: 'top'},
});
