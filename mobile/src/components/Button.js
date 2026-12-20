import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  style,
  textStyle,
  fullWidth = true,
}) {
  const isDisabled = disabled || loading;

  const variantStyle = styles[`variant_${variant}`] || styles.variant_primary;
  const labelStyle = styles[`label_${variant}`] || styles.label_primary;
  const sizeStyle = styles[`size_${size}`] || styles.size_lg;
  const iconColor =
    variant === 'primary' || variant === 'danger'
      ? COLORS.white
      : variant === 'dangerOutline'
        ? COLORS.error
        : COLORS.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        sizeStyle,
        variantStyle,
        fullWidth && styles.fullWidth,
        variant === 'primary' && !isDisabled && SHADOWS.card,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={iconColor} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons
              name={icon}
              size={size === 'sm' ? 16 : 19}
              color={iconColor}
              style={styles.iconLeft}
            />
          ) : null}
          <Text
            style={[
              styles.labelBase,
              size === 'sm' && styles.labelSm,
              labelStyle,
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconRight ? (
            <Ionicons
              name={iconRight}
              size={size === 'sm' ? 16 : 18}
              color={iconColor}
              style={styles.iconRight}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  size_sm: {
    height: 38,
    paddingHorizontal: 14,
  },
  size_md: {
    height: 46,
    paddingHorizontal: 18,
  },
  size_lg: {
    height: 52,
    paddingHorizontal: 24,
  },
  variant_primary: {
    backgroundColor: COLORS.primary,
  },
  variant_outline: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.primaryBorder,
  },
  variant_secondary: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  variant_ghost: {
    backgroundColor: 'transparent',
  },
  variant_danger: {
    backgroundColor: COLORS.error,
  },
  variant_dangerOutline: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.errorBorder,
  },
  labelBase: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  labelSm: {
    fontSize: 13,
    fontWeight: '600',
  },
  label_primary: {
    color: COLORS.white,
  },
  label_outline: {
    color: COLORS.primaryDark,
  },
  label_secondary: {
    color: COLORS.primaryDark,
  },
  label_ghost: {
    color: COLORS.primaryDark,
  },
  label_danger: {
    color: COLORS.white,
  },
  label_dangerOutline: {
    color: COLORS.error,
  },
  iconLeft: {
    marginRight: 7,
  },
  iconRight: {
    marginLeft: 7,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
