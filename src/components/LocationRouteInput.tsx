/**
 * Ingizo la njia — mahali pa kuchukua na kupeleka kwa muundo wa ramani ya safari.
 */
import React from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

interface LocationRouteInputProps {
  pickupLabel: string;
  dropoffLabel: string;
  pickup: string;
  dropoff: string;
  onPickupChange: (text: string) => void;
  onDropoffChange: (text: string) => void;
  pickupPlaceholder?: string;
  dropoffPlaceholder?: string;
}

export const LocationRouteInput: React.FC<LocationRouteInputProps> = ({
  pickupLabel,
  dropoffLabel,
  pickup,
  dropoff,
  onPickupChange,
  onDropoffChange,
  pickupPlaceholder,
  dropoffPlaceholder,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.routeColumn}>
        <View style={[styles.dot, styles.dotPickup]} />
        <View style={styles.line} />
        <View style={[styles.dot, styles.dotDropoff]} />
      </View>
      <View style={styles.inputsColumn}>
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>{pickupLabel}</Text>
          <TextInput
            style={styles.input}
            value={pickup}
            onChangeText={onPickupChange}
            placeholder={pickupPlaceholder}
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>
        <View style={styles.divider} />
        <View style={styles.fieldBlock}>
          <Text style={styles.label}>{dropoffLabel}</Text>
          <TextInput
            style={styles.input}
            value={dropoff}
            onChangeText={onDropoffChange}
            placeholder={dropoffPlaceholder}
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...theme.shadow.card,
  },
  routeColumn: {
    alignItems: 'center',
    paddingTop: 28,
    width: 24,
    marginRight: theme.spacing.sm,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  dotPickup: {backgroundColor: COLORS.secondary},
  dotDropoff: {backgroundColor: COLORS.primary},
  line: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.border,
    marginVertical: 6,
    minHeight: 36,
  },
  inputsColumn: {flex: 1},
  fieldBlock: {paddingVertical: 4},
  label: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  input: {
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: COLORS.text,
    paddingVertical: 6,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: theme.spacing.xs,
  },
});
