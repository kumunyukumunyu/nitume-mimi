import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {CustomButton} from './CustomButton';

interface EmptyStateProps {
  emoji?: string;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  emoji = '📭',
  title,
  message,
  actionLabel,
  onAction,
}) => (
  <View style={styles.wrap}>
    <Text style={styles.emoji}>{emoji}</Text>
    <Text style={styles.title}>{title}</Text>
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {actionLabel && onAction ? (
      <CustomButton
        title={actionLabel}
        onPress={onAction}
        variant="outline"
        style={styles.btn}
      />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    padding: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {fontSize: 40, marginBottom: 12},
  title: {
    fontSize: theme.fontSize.md,
    fontWeight: '800',
    color: COLORS.primary,
    textAlign: 'center',
  },
  message: {
    marginTop: 8,
    fontSize: theme.fontSize.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  btn: {marginTop: theme.spacing.md, minWidth: 160},
});
