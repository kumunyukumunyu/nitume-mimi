import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';

interface AdminScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
}

export const AdminScreenHeader: React.FC<AdminScreenHeaderProps> = ({
  title,
  subtitle,
  showBack = true,
}) => {
  const navigation = useNavigation();

  return (
    <View style={styles.wrap}>
      {showBack && navigation.canGoBack() ? (
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Rudi</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.brandRow}>
          <Text style={styles.brand}>NITUME MIMI</Text>
          <Text style={styles.badge}>ADMIN</Text>
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  backBtn: {marginBottom: 8},
  backText: {color: 'rgba(255,255,255,0.9)', fontWeight: '700', fontSize: 14},
  brandRow: {flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6},
  brand: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1,
  },
  badge: {
    backgroundColor: COLORS.secondary,
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  title: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
    fontSize: theme.fontSize.sm,
  },
});
