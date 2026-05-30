/** Wasifu wa dereva — taarifa, gari, hati, ukadiriaji (data ya demo). */
import React from 'react';
import {View, Text, StyleSheet, ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Header} from '../../components/Header';
import {STRINGS} from '../../constants/strings';
import {globalStyles} from '../../styles/globalStyles';
import {COLORS} from '../../styles/colors';
import {theme} from '../../styles/theme';

const INFO_ROWS = [
  {label: 'Jina', value: 'Juma Mwinyi'},
  {label: 'Simu', value: '0712 999 888'},
  {label: 'Aina ya Gari', value: 'Bodaboda'},
  {label: 'Nambari ya Gari', value: 'T 123 ABC'},
  {label: 'Leseni', value: 'DL-2024-88901'},
  {label: 'Ukadiriaji', value: '⭐ 4.8 (324 safari)'},
];

export const DriverProfileScreen: React.FC = () => {
  return (
    <SafeAreaView style={globalStyles.container} edges={['top']}>
      <Header title={STRINGS.driver.profile} showLogo={false} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>JM</Text>
          </View>
          <Text style={styles.name}>Juma Mwinyi</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>✓ Dereva Aliyethibitishwa</Text>
          </View>
        </View>

        {INFO_ROWS.map(row => (
          <View key={row.label} style={styles.row}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={styles.rowValue}>{row.value}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  body: {padding: theme.spacing.md, paddingBottom: theme.spacing.xl},
  avatarSection: {alignItems: 'center', marginBottom: theme.spacing.lg},
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  avatarText: {color: COLORS.white, fontSize: 28, fontWeight: '800'},
  name: {fontSize: 22, fontWeight: '800', color: COLORS.text},
  badge: {
    marginTop: theme.spacing.sm,
    backgroundColor: COLORS.mapOverlay,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  badgeText: {color: COLORS.secondary, fontWeight: '700', fontSize: 12},
  row: {
    backgroundColor: COLORS.white,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  rowLabel: {color: COLORS.textSecondary, fontWeight: '600'},
  rowValue: {fontWeight: '700', color: COLORS.text, maxWidth: '55%', textAlign: 'right'},
});
