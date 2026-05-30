import React from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Inapakia...',
  fullScreen = false,
}) => (
  <View style={[styles.wrap, fullScreen && styles.full]}>
    <ActivityIndicator size="large" color={COLORS.secondary} />
    <Text style={styles.text}>{message}</Text>
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  full: {flex: 1},
  text: {
    color: COLORS.textSecondary,
    fontWeight: '600',
    fontSize: theme.fontSize.sm,
  },
});
