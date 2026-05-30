/**
 * Document upload — preview, loading, validation (KYC).
 */
import React, {useState} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {STRINGS} from '../constants/strings';
import type {UploadedFile} from '../api/driverOnboarding';
import {validateUploadedFile} from '../utils/kycValidation';

interface DocumentUploadFieldProps {
  label: string;
  hint?: string;
  required?: boolean;
  file: UploadedFile | null;
  onSelect: (file: UploadedFile) => void;
  onClear?: () => void;
  onError?: (message: string | null) => void;
}

async function pickImage(source: 'camera' | 'gallery'): Promise<UploadedFile | null> {
  const ImagePicker = require('react-native-image-picker');
  const options = {
    mediaType: 'photo' as const,
    quality: 0.85 as const,
    maxWidth: 1600,
    maxHeight: 1600,
    saveToPhotos: false,
  };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCamera(options)
      : await ImagePicker.launchImageLibrary(options);

  if (result.didCancel || !result.assets?.[0]?.uri) {
    return null;
  }
  const asset = result.assets[0];
  return {
    uri: asset.uri!,
    type: asset.type ?? 'image/jpeg',
    name: asset.fileName ?? `kyc_${Date.now()}.jpg`,
  };
}

export const DocumentUploadField: React.FC<DocumentUploadFieldProps> = ({
  label,
  hint,
  required = true,
  file,
  onSelect,
  onClear,
  onError,
}) => {
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const setError = (msg: string | null) => {
    setLocalError(msg);
    onError?.(msg);
  };

  const handlePick = async (source: 'camera' | 'gallery') => {
    setLoading(true);
    setError(null);
    try {
      const selected = await pickImage(source);
      if (!selected) {
        return;
      }
      const validationError = validateUploadedFile(selected);
      if (validationError) {
        setError(validationError);
        return;
      }
      onSelect(selected);
    } catch {
      setError(STRINGS.driver.kycUploadFailed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.wrapper, file && styles.wrapperDone]}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>
          {label}
          {required ? ' *' : ''}
        </Text>
        {file ? <Text style={styles.doneBadge}>✓</Text> : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {localError ? <Text style={styles.error}>{localError}</Text> : null}

      {loading ? (
        <View style={styles.loadingBarTrack}>
          <View style={styles.loadingBarFill} />
          <Text style={styles.loadingText}>{STRINGS.driver.kycUploading}</Text>
        </View>
      ) : null}

      {file ? (
        <View style={styles.previewBox}>
          <Image source={{uri: file.uri}} style={styles.preview} resizeMode="cover" />
          <View style={styles.previewActions}>
            <TouchableOpacity
              style={styles.smallBtn}
              disabled={loading}
              onPress={() => handlePick('camera')}>
              <Text style={styles.smallBtnText}>{STRINGS.driver.kycReplace}</Text>
            </TouchableOpacity>
            {onClear ? (
              <TouchableOpacity
                style={styles.clearBtn}
                disabled={loading}
                onPress={() => {
                  onClear();
                  setError(null);
                }}>
                <Text style={styles.clearBtnText}>{STRINGS.driver.kycRemove}</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionBtn}
            disabled={loading}
            onPress={() => handlePick('camera')}>
            {loading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <>
                <Text style={styles.actionIcon}>📷</Text>
                <Text style={styles.actionText}>{STRINGS.driver.kycCamera}</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            disabled={loading}
            onPress={() => handlePick('gallery')}>
            {loading ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <>
                <Text style={styles.actionIcon}>🖼️</Text>
                <Text style={styles.actionText}>{STRINGS.driver.kycGallery}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: theme.spacing.md,
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  wrapperDone: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.mapOverlay,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: theme.fontSize.sm,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 4,
  },
  doneBadge: {
    color: COLORS.secondary,
    fontWeight: '800',
    fontSize: 16,
  },
  hint: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  error: {
    color: COLORS.error,
    fontSize: theme.fontSize.xs,
    marginBottom: 6,
    fontWeight: '600',
  },
  actions: {flexDirection: 'row', gap: 10},
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 72,
    paddingVertical: 14,
    backgroundColor: COLORS.mapOverlay,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  actionIcon: {fontSize: 22, marginBottom: 4},
  actionText: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: COLORS.primary,
  },
  previewBox: {
    borderRadius: theme.borderRadius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: COLORS.secondary,
  },
  preview: {
    width: '100%',
    height: 160,
    backgroundColor: COLORS.background,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
    backgroundColor: COLORS.white,
  },
  smallBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.mapOverlay,
    borderRadius: theme.borderRadius.sm,
  },
  smallBtnText: {color: COLORS.primary, fontWeight: '700', fontSize: 12},
  clearBtn: {paddingHorizontal: 12, paddingVertical: 6},
  clearBtnText: {color: COLORS.error, fontWeight: '600', fontSize: 12},
  loadingBarTrack: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  loadingBarFill: {
    height: 4,
    width: '70%',
    backgroundColor: COLORS.secondary,
    borderRadius: 2,
  },
  loadingText: {
    fontSize: theme.fontSize.xs,
    color: COLORS.primary,
    fontWeight: '600',
    marginBottom: 6,
  },
});
