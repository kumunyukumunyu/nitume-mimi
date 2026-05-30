import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

export type TimelineStage =
  | 'driver_on_way'
  | 'arrived'
  | 'in_progress'
  | 'completed';

const STEPS: {id: TimelineStage; label: string}[] = [
  {id: 'driver_on_way', label: 'Anakuja'},
  {id: 'arrived', label: 'Amefika'},
  {id: 'in_progress', label: 'Safarini'},
  {id: 'completed', label: 'Imekwisha'},
];

function stageIndex(stage: TimelineStage): number {
  return STEPS.findIndex(s => s.id === stage);
}

interface TripStatusTimelineProps {
  activeStage: TimelineStage;
}

export const TripStatusTimeline: React.FC<TripStatusTimelineProps> = ({
  activeStage,
}) => {
  const activeIndex = stageIndex(activeStage);
  const lineProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = activeIndex <= 0 ? 0 : activeIndex / (STEPS.length - 1);
    Animated.timing(lineProgress, {
      toValue: target,
      duration: 450,
      useNativeDriver: false,
    }).start();
  }, [activeIndex, lineProgress]);

  const lineWidth = lineProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <View style={styles.trackBg} />
        <Animated.View style={[styles.trackFill, {width: lineWidth}]} />
      </View>
      <View style={styles.stepsRow}>
        {STEPS.map((step, index) => {
          const done = index < activeIndex;
          const active = index === activeIndex;
          return (
            <TimelineDot
              key={step.id}
              label={step.label}
              done={done}
              active={active}
            />
          );
        })}
      </View>
    </View>
  );
};

function TimelineDot({
  label,
  done,
  active,
}: {
  label: string;
  done: boolean;
  active: boolean;
}) {
  const scale = useRef(new Animated.Value(active ? 1.12 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: active ? 1.12 : 1,
      friction: 6,
      useNativeDriver: true,
    }).start();
  }, [active, scale]);

  return (
    <View style={styles.step}>
      <Animated.View
        style={[
          styles.dot,
          done && styles.dotDone,
          active && styles.dotActive,
          {transform: [{scale}]},
        ]}>
        {done ? <Text style={styles.dotCheck}>✓</Text> : null}
      </Animated.View>
      <Text
        style={[
          styles.stepLabel,
          (done || active) && styles.stepLabelActive,
        ]}
        numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing.sm,
    marginBottom: 4,
  },
  track: {
    height: 4,
    borderRadius: 99,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  trackBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.border,
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: COLORS.secondary,
    borderRadius: 99,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  step: {
    flex: 1,
    alignItems: 'center',
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondary,
  },
  dotActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.mapOverlay,
    borderWidth: 2.5,
  },
  dotCheck: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  stepLabel: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
});
