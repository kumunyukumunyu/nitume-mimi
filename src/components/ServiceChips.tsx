/**
 * CHAGUA HUDUMA — 2-column card grid (responsive, no nested VirtualizedList).
 *
 * Left column:  Usafiri Binafsi, Usafiri wa Kikundi
 * Right column: Usafiri wa Familia, Kusafirisha Mzigo
 */
import React, {useRef, useEffect} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  useWindowDimensions,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import {SERVICE_OPTIONS, SERVICE_ICONS, ServiceType} from '../constants/config';

interface ServiceChipsProps {
  selectedId: ServiceType;
  onSelect: (id: ServiceType) => void;
}

/** Grid order: left column top→bottom, then right column */
const GRID_LAYOUT: ServiceType[][] = [
  ['personal_ride', 'group_ride'],
  ['family_ride', 'delivery'],
];

export const ServiceChips: React.FC<ServiceChipsProps> = ({
  selectedId,
  onSelect,
}) => {
  const {width} = useWindowDimensions();
  const cardMinHeight = width < 360 ? 96 : 108;

  const enabledById = Object.fromEntries(
    SERVICE_OPTIONS.filter(s => s.enabled).map(s => [s.id, s]),
  ) as Partial<Record<ServiceType, (typeof SERVICE_OPTIONS)[number]>>;

  const columns = GRID_LAYOUT.map(colIds =>
    colIds.map(id => enabledById[id]).filter(Boolean),
  );

  return (
    <View style={styles.wrapper}>
      <Text style={styles.sectionLabel}>{STRINGS.chooseService}</Text>
      <View style={styles.grid}>
        {columns.map((column, columnIndex) => (
          <View key={`col-${columnIndex}`} style={styles.column}>
            {column.map(item => (
              <ServiceCard
                key={item!.id}
                label={STRINGS.services[item!.labelKey]}
                icon={SERVICE_ICONS[item!.id]}
                active={item!.id === selectedId}
                minHeight={cardMinHeight}
                onPress={() => onSelect(item!.id)}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
};

const ServiceCard: React.FC<{
  label: string;
  icon: string;
  active: boolean;
  minHeight: number;
  onPress: () => void;
}> = ({label, icon, active, minHeight, onPress}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: active ? 1.02 : 1,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();
  }, [active, scale, opacity]);

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={() => {
        Animated.sequence([
          Animated.parallel([
            Animated.timing(scale, {
              toValue: 0.95,
              duration: 75,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0.88,
              duration: 75,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.spring(scale, {
              toValue: active ? 1.02 : 1,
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
      }}>
      <Animated.View
        style={[
          styles.card,
          {minHeight, transform: [{scale}], opacity},
          active && styles.cardActive,
        ]}>
        {active && <View style={styles.activeStripe} />}
        <Text style={styles.cardIcon}>{icon}</Text>
        <Text
          style={[styles.cardText, active && styles.cardTextActive]}
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.85}>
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
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  column: {
    flex: 1,
    gap: 10,
  },
  card: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: 8,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  cardActive: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.mapOverlay,
    shadowColor: COLORS.secondary,
    shadowOpacity: 0.2,
    elevation: 6,
  },
  activeStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: COLORS.secondary,
  },
  cardIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  cardText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 2,
  },
  cardTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
});
