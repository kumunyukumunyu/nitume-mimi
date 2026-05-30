/**
 * Mitindo ya jumla inayotumika katika skrini nyingi.
 */
import {StyleSheet} from 'react-native';
import {COLORS} from './colors';
import {theme} from './theme';

export const globalStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  screenPadding: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    ...theme.shadow.card,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: theme.fontSize.md,
    color: COLORS.textSecondary,
    marginTop: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
