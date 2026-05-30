/**
 * Home screen header — NITUME MIMI brand (left) and profile action (right).
 */
import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';

interface HomeHeaderProps {
  onProfilePress?: () => void;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({onProfilePress}) => {
  return (
    <View style={styles.container}>
      <View style={styles.brandBlock}>
        <View style={styles.logoMark}>
          <Text style={styles.logoLetter}>N</Text>
        </View>
        <View>
          <Text style={styles.logo}>{STRINGS.appName}</Text>
          <Text style={styles.tagline}>Tanzania 🇹🇿</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.profileBtn}
        onPress={onProfilePress}
        activeOpacity={0.75}
        accessibilityLabel={STRINGS.profile}
        accessibilityRole="button">
        <Text style={styles.profileIcon}>👤</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 14,
    backgroundColor: COLORS.primary,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.secondary,
  },
  brandBlock: {flexDirection: 'row', alignItems: 'center'},
  logoMark: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.sm,
  },
  logoLetter: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
  },
  logo: {
    color: COLORS.white,
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  tagline: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: theme.fontSize.xs,
    fontWeight: '600',
  },
  profileBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileIcon: {fontSize: 22},
});
