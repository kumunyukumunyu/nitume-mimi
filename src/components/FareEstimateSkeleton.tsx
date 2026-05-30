import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

function SkeletonBar({width}: {width: `${number}%` | number}) {
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.75,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.bar,
        typeof width === 'string' ? {width} : {width},
        {opacity},
      ]}
    />
  );
}

export const FareEstimateSkeleton: React.FC = () => (
  <View style={styles.row}>
    <View style={styles.pill}>
      <SkeletonBar width="60%" />
      <SkeletonBar width="80%" />
    </View>
    <View style={styles.pill}>
      <SkeletonBar width="55%" />
      <SkeletonBar width="70%" />
    </View>
    <View style={styles.pill}>
      <SkeletonBar width="50%" />
      <SkeletonBar width="90%" />
    </View>
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: COLORS.background,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    alignItems: 'center',
  },
  bar: {
    height: 10,
    borderRadius: 6,
    backgroundColor: COLORS.border,
  },
});
