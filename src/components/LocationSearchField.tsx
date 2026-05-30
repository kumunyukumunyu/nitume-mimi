/**
 * Location input with OpenStreetMap Nominatim autocomplete (Dar es Salaam bias).
 * Uses View + map for suggestions (avoids FlatList inside parent ScrollView).
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';
import {searchPlaces} from '../api/nominatim';
import type {GeoPlace, LatLng} from '../types/location';
import {STRINGS} from '../constants/strings';

interface LocationSearchFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  coordinate: LatLng | null;
  onPlaceSelected: (place: GeoPlace | null) => void;
  placeholder?: string;
  icon?: string;
  embedded?: boolean;
}

export const LocationSearchField: React.FC<LocationSearchFieldProps> = ({
  label,
  value,
  onChangeText,
  coordinate,
  onPlaceSelected,
  placeholder,
  icon,
  embedded = false,
}) => {
  const [suggestions, setSuggestions] = useState<GeoPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  const runSearch = useCallback(async (text: string) => {
    const q = text.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    const id = ++requestIdRef.current;
    setSearching(true);
    try {
      const results = await searchPlaces(q);
      if (id === requestIdRef.current) {
        setSuggestions(results);
        setOpen(results.length > 0);
      }
    } catch {
      if (id === requestIdRef.current) {
        setSuggestions([]);
      }
    } finally {
      if (id === requestIdRef.current) {
        setSearching(false);
      }
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => runSearch(value), 450);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [value, runSearch]);

  const handleChange = (text: string) => {
    onChangeText(text);
    onPlaceSelected(null);
    if (text.trim().length >= 3) {
      setOpen(true);
    } else {
      setSuggestions([]);
      setOpen(false);
    }
  };

  const handleSelect = (place: GeoPlace) => {
    onChangeText(place.label);
    onPlaceSelected(place);
    setSuggestions([]);
    setOpen(false);
    Keyboard.dismiss();
  };

  return (
    <View style={[styles.wrapper, embedded && styles.wrapperEmbedded]}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputRow, embedded && styles.inputRowEmbedded]}>
        {icon ? <Text style={styles.icon}>{icon}</Text> : null}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={handleChange}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          onFocus={() => {
            if (suggestions.length > 0) {
              setOpen(true);
            }
          }}
        />
        {searching ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : coordinate ? (
          <Text style={styles.pinOk}>✓</Text>
        ) : null}
      </View>
      {open && suggestions.length > 0 && (
        <View style={styles.dropdown}>
          {suggestions.map(item => (
            <TouchableOpacity
              key={`${item.placeId ?? item.label}-${item.latitude}`}
              style={styles.suggestionRow}
              onPress={() => handleSelect(item)}>
              <Text style={styles.suggestionIcon}>📍</Text>
              <Text style={styles.suggestionText} numberOfLines={2}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {open && !searching && value.trim().length >= 3 && suggestions.length === 0 && (
        <Text style={styles.noResults}>{STRINGS.searchNoResults}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {marginBottom: theme.spacing.md, zIndex: 10},
  wrapperEmbedded: {marginBottom: 0, zIndex: 20},
  label: {
    fontSize: theme.fontSize.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: theme.spacing.xs,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: theme.spacing.md,
    ...theme.shadow.card,
  },
  inputRowEmbedded: {
    backgroundColor: COLORS.background,
    shadowOpacity: 0,
    elevation: 0,
  },
  icon: {fontSize: 18, marginRight: theme.spacing.sm},
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: theme.fontSize.md,
    color: COLORS.text,
  },
  pinOk: {
    fontSize: 16,
    color: COLORS.secondary,
    fontWeight: '800',
  },
  dropdown: {
    marginTop: 4,
    backgroundColor: COLORS.white,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxHeight: 160,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  suggestionIcon: {fontSize: 14, marginRight: 8},
  suggestionText: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    color: COLORS.text,
  },
  noResults: {
    fontSize: theme.fontSize.xs,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontStyle: 'italic',
  },
});
