/**
 * Kichwa cha skrini — jina la programu na vitendo vya juu.
 */
import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';

interface HeaderProps {
  title?: string;
  showLogo?: boolean;
  onMenuPress?: () => void;
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showLogo = true,
  onMenuPress,
  rightAction,
}) => {
  return (
    <View style={styles.container}>
      {onMenuPress ? (
        <TouchableOpacity onPress={onMenuPress} style={styles.menuBtn}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.spacer} />
      )}
      <View style={styles.center}>
        {showLogo && (
          <Text style={styles.logo}>{STRINGS.appName}</Text>
        )}
        {title ? <Text style={styles.title}>{title}</Text> : null}
      </View>
      <View style={styles.right}>{rightAction ?? <View style={styles.spacer} />}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: COLORS.primary,
  },
  center: {flex: 1, alignItems: 'center'},
  logo: {
    color: COLORS.white,
    fontSize: theme.fontSize.lg,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: COLORS.white,
    fontSize: theme.fontSize.md,
    marginTop: 2,
  },
  menuBtn: {padding: theme.spacing.sm},
  menuIcon: {color: COLORS.white, fontSize: 22},
  spacer: {width: 40},
  right: {minWidth: 40, alignItems: 'flex-end'},
});
