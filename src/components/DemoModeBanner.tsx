import React from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

export type AppConnectionMode = 'checking' | 'live' | 'demo';

interface DemoModeBannerProps {
  mode: AppConnectionMode;
}

export const DemoModeBanner: React.FC<DemoModeBannerProps> = ({mode}) => {
  if (mode === 'checking') {
    return (
      <View style={[styles.banner, styles.checking]}>
        <ActivityIndicator size="small" color={COLORS.primary} />
        <Text style={styles.checkingText}>Inaunganisha na seva...</Text>
      </View>
    );
  }

  if (mode === 'live') {
    return (
      <View style={[styles.banner, styles.live]}>
        <View style={styles.liveDot} />
        <Text style={styles.liveText}>Imeunganishwa na Seva</Text>
      </View>
    );
  }

  return (
    <View style={[styles.banner, styles.demo]}>
      <Text style={styles.demoText}>
        Mode ya Majaribio — hakuna seva (washa backend :8000)
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: theme.borderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: theme.spacing.sm,
  },
  checking: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkingText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  live: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderWidth: 1,
    borderColor: COLORS.secondary,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.secondary,
  },
  liveText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '800',
    color: '#047857',
    letterSpacing: 0.3,
  },
  demo: {
    backgroundColor: 'rgba(245,158,11,0.14)',
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  demoText: {
    fontSize: theme.fontSize.xs,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
