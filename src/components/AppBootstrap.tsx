/**
 * Skrini ya kuanzia (splash) — nembo na tagline kabla ya UI kuu.
 */
import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {APP_DEMO_LABEL, APP_STATUS_LABEL, APP_TAGLINE} from '../constants/appInfo';
import {STRINGS} from '../constants/strings';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

const SPLASH_MS = 1400;

interface AppBootstrapProps {
  children: React.ReactNode;
}

export const AppBootstrap: React.FC<AppBootstrapProps> = ({children}) => {
  const [ready, setReady] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 7,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }).start(() => setReady(true));
    }, SPLASH_MS);
    return () => clearTimeout(timer);
  }, [fade, scale]);

  if (ready) {
    return <>{children}</>;
  }

  return (
    <Animated.View style={[styles.splash, {opacity: fade}]}>
      <Animated.View style={[styles.center, {transform: [{scale}]}]}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoLetter}>N</Text>
        </View>
        <Text style={styles.appName}>{STRINGS.appName}</Text>
        <Text style={styles.tagline}>{APP_TAGLINE}</Text>
        <View style={styles.demoPill}>
          <Text style={styles.demoPillText}>{APP_STATUS_LABEL}</Text>
        </View>
        <Text style={styles.demoSub}>{APP_DEMO_LABEL}</Text>
        <ActivityIndicator
          size="small"
          color={COLORS.secondary}
          style={styles.spinner}
        />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  splash: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.primary,
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {alignItems: 'center', paddingHorizontal: theme.spacing.xl},
  logoCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  logoLetter: {
    fontSize: 42,
    fontWeight: '900',
    color: COLORS.white,
  },
  appName: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  tagline: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: theme.fontSize.sm,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  demoPill: {
    marginTop: theme.spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.45)',
  },
  demoPillText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  demoSub: {
    marginTop: 6,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 10,
    fontWeight: '600',
  },
  spinner: {marginTop: theme.spacing.lg},
});
