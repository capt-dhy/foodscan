import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { formatCalories, isValidRemoteImage } from '../utils/format';

export default function FoodListItem({
  title,
  subtitle,
  meta,
  calories,
  unavailableText,
  image,
  icon = 'nutrition-outline',
  badgeText,
  onPress,
  onDelete,
  rightContent,
  style,
}) {
  const showImage = isValidRemoteImage(image);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && onPress && styles.pressed,
        style,
      ]}
    >
      <View style={styles.thumbWrap}>
        {showImage ? (
          <Image source={{ uri: image }} style={styles.thumb} />
        ) : (
          <View style={styles.thumbFallback}>
            <Ionicons name={icon} size={22} color={COLORS.primary} />
          </View>
        )}
      </View>

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={styles.title}>
            {title || 'Untitled item'}
          </Text>
          {badgeText ? (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{badgeText}</Text>
            </View>
          ) : null}
        </View>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : calories !== undefined && calories !== null ? (
          <Text style={styles.calories}>{formatCalories(calories)}</Text>
        ) : unavailableText ? (
          <Text style={styles.unavailable}>{unavailableText}</Text>
        ) : null}
        {meta ? (
          <Text numberOfLines={1} style={styles.meta}>
            {meta}
          </Text>
        ) : null}
      </View>

      {rightContent ? (
        <View style={styles.right}>{rightContent}</View>
      ) : onDelete ? (
        <Pressable
          onPress={onDelete}
          hitSlop={10}
          accessibilityLabel="Delete item"
          style={styles.deleteBtn}
        >
          <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
        </Pressable>
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={18} color={COLORS.textSubtle} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  pressed: {
    opacity: 0.9,
    backgroundColor: COLORS.primarySoft,
  },
  thumbWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    marginRight: 12,
    backgroundColor: COLORS.primarySoft,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primarySoft,
  },
  info: {
    flex: 1,
    paddingRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    flexShrink: 1,
  },
  pill: {
    marginLeft: 6,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  calories: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  unavailable: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  meta: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  right: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
});
