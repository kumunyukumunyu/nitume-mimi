/**
 * CHAGUA USAFIRI — Piki piki, Bajaji, Gari (Tax).
 */
import React, {useEffect, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import {VEHICLE_OPTIONS, VehicleType} from '../constants/config';

interface VehicleChipsProps {
  selectedId: VehicleType;
  onSelect: (id: VehicleType) => void;
}

export const VehicleChips: React.FC<VehicleChipsProps> = ({
  selectedId,
  onSelect,
}) => (
  <View style={styles.wrapper}>
    <Text style={styles.sectionLabel}>{STRINGS.chooseVehicle}</Text>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {VEHICLE_OPTIONS.map(item => (
        <ChipItem
          key={item.id}
          label={STRINGS.vehicles[item.labelKey]}
          icon={item.icon}
          active={item.id === selectedId}
          onPress={() => onSelect(item.id)}
        />
      ))}
    </ScrollView>
  </View>
);

const ChipItem: React.FC<{
  label: string;
  icon: string;
  active: boolean;
  onPress: () => void;
}> = ({label, icon, active, onPress}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: active ? 1.04 : 1,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [active, scale, opacity]);

  const handlePress = () => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 0.94,
          duration: 70,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.85,
          duration: 70,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.spring(scale, {
          toValue: active ? 1.04 : 1,
          friction: 5,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity activeOpacity={1} onPress={handlePress}>
      <Animated.View
        style={[
          styles.chip,
          active && styles.chipActive,
          {transform: [{scale}], opacity},
        ]}>
        {active && <View style={styles.activeDot} />}
        <Text style={styles.chipIcon}>{icon}</Text>
        <Text style={[styles.chipText, active && styles.chipTextActive]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrapper: {marginBottom: theme.spacing.md},
  sectionLabel: {
    fontSize: theme.fontSize.sm,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.6,
    marginBottom: theme.spacing.sm,
  },
  row: {gap: 10, paddingRight: theme.spacing.md},
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: theme.borderRadius.full,
    paddingVertical: 12,
    paddingHorizontal: 16,
    ...theme.shadow.card,
  },
  chipActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.mapOverlay,
    shadowColor: COLORS.secondary,
    shadowOpacity: 0.18,
    elevation: 5,
  },
  activeDot: {
    position: 'absolute',
    top: 6,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.secondary,
  },
  chipIcon: {fontSize: 18, marginRight: 8},
  chipText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {color: COLORS.primary, fontWeight: '800'},
});
