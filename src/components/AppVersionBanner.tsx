import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {APP_BUILD, APP_DEMO_LABEL, APP_STATUS_LABEL, APP_VERSION} from '../constants/appInfo';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

interface AppVersionBannerProps {
  role?: 'customer' | 'driver' | 'admin';
}

const ROLE_LABEL: Record<string, string> = {
  customer: 'Mteja',
  driver: 'Dereva',
  admin: 'Msimamizi',
};

export const AppVersionBanner: React.FC<AppVersionBannerProps> = ({role}) => {
  return (
    <View style={styles.wrap} accessibilityRole="text">
      <Text style={styles.demo}>{APP_STATUS_LABEL}</Text>
      <Text style={styles.dot}>•</Text>
      <Text style={styles.demoSub}>{APP_DEMO_LABEL}</Text>
      <Text style={styles.dot}>•</Text>
      <Text style={styles.meta}>
        v{APP_VERSION}
        {role ? ` · ${ROLE_LABEL[role] ?? role}` : ''}
      </Text>
      <Text style={styles.dot}>•</Text>
      <Text style={styles.build}>{APP_BUILD}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(16,185,129,0.35)',
  },
  demo: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  demoSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 9,
    fontWeight: '700',
  },
  meta: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 10,
    fontWeight: '600',
  },
  build: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 9,
    fontWeight: '600',
  },
  dot: {color: 'rgba(255,255,255,0.4)', fontSize: 8},
});
