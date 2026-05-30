/**
 * Kitufe cha kawaida — primary (kijani) au secondary (bluu).
 * Press feedback: scale + opacity.
 */
import React, {useRef} from 'react';
import {
  Animated,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  Pressable,
} from 'react-native';
import {COLORS} from '../styles/colors';
import {theme} from '../styles/theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline';

interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export const CustomButton: React.FC<CustomButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}) => {
  const isDisabled = disabled || loading;
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animateTo = (pressed: boolean) => {
    if (isDisabled) {
      return;
    }
    Animated.parallel([
      Animated.spring(scale, {
        toValue: pressed ? 0.96 : 1,
        friction: pressed ? 8 : 5,
        tension: pressed ? 120 : 80,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: pressed ? 0.9 : 1,
        duration: pressed ? 80 : 140,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => animateTo(true)}
      onPressOut={() => animateTo(false)}
      disabled={isDisabled}
      accessibilityRole="button">
      <Animated.View
        style={[
          styles.base,
          styles[variant],
          isDisabled && styles.disabled,
          variant === 'primary' && !isDisabled && theme.shadow.button,
          style,
          {transform: [{scale}], opacity},
        ]}>
        {loading ? (
          <ActivityIndicator color={COLORS.white} />
        ) : (
          <Text style={[styles.text, variant === 'outline' && styles.textOutline]}>
            {title}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: theme.borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {backgroundColor: COLORS.secondary},
  secondary: {backgroundColor: COLORS.primary},
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  disabled: {opacity: 0.55},
  text: {
    color: COLORS.white,
    fontSize: theme.fontSize.md,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  textOutline: {color: COLORS.primary},
});
