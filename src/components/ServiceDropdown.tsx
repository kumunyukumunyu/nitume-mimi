/**
 * Chaguo la aina ya huduma — safari, usafirishaji, nk.
 */
import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  Pressable,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import {SERVICE_OPTIONS, SERVICE_ICONS, ServiceType} from '../constants/config';

interface ServiceDropdownProps {
  selectedId: ServiceType;
  onSelect: (id: ServiceType) => void;
}

export const ServiceDropdown: React.FC<ServiceDropdownProps> = ({
  selectedId,
  onSelect,
}) => {
  const [open, setOpen] = useState(false);
  const selected = SERVICE_OPTIONS.find(s => s.id === selectedId);
  const label = selected
    ? STRINGS.services[selected.labelKey]
    : STRINGS.services.personalRide;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{STRINGS.chooseService}</Text>
      <TouchableOpacity
        style={styles.trigger}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}>
        <Text style={styles.triggerIcon}>
          {selected ? SERVICE_ICONS[selected.id] : '🛵'}
        </Text>
        <Text style={styles.triggerText}>{label}</Text>
        <Text style={styles.chevron}>▼</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Chagua aina ya huduma</Text>
            <FlatList
              data={SERVICE_OPTIONS}
              keyExtractor={item => item.id}
              renderItem={({item}) => (
                <TouchableOpacity
                  style={[
                    styles.option,
                    item.id === selectedId && styles.optionSelected,
                  ]}
                  onPress={() => {
                    onSelect(item.id);
                    setOpen(false);
                  }}>
                  <Text style={styles.optionIcon}>{SERVICE_ICONS[item.id]}</Text>
                  <Text style={styles.optionText}>
                    {STRINGS.services[item.labelKey]}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {marginBottom: theme.spacing.md},
  label: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: theme.spacing.xs,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...theme.shadow.card,
  },
  triggerIcon: {fontSize: 22, marginRight: theme.spacing.sm},
  triggerText: {
    flex: 1,
    fontSize: theme.fontSize.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  chevron: {color: COLORS.primary, fontSize: 12},
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  modal: {
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    maxHeight: 360,
  },
  modalTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.xs,
  },
  optionSelected: {backgroundColor: COLORS.mapOverlay},
  optionIcon: {fontSize: 20, marginRight: theme.spacing.sm},
  optionText: {fontSize: theme.fontSize.md, color: COLORS.text, flex: 1},
});
