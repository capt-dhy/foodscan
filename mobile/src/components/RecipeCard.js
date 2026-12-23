import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

export function RecipeImage({ uri, style, iconSize = 30 }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  return (
    <View style={[styles.imageFallback, style]}>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.imageFill}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Ionicons name="restaurant-outline" size={iconSize} color={COLORS.primary} />
      )}
    </View>
  );
}

export default function RecipeCard({
  recipe,
  onPress,
  compact = false,
  isSaved = false,
  isSaving = false,
  onToggleSave,
}) {
  const image = recipe.imageUrl || recipe.image;
  const calculatedTime = [recipe.preparationTime, recipe.cookingTime]
    .filter((value) => Number.isFinite(value) && value > 0)
    .reduce((sum, value) => sum + value, 0);
  const timeCandidate = recipe.totalTime ?? calculatedTime;
  const time =
    typeof timeCandidate === 'number' &&
    Number.isFinite(timeCandidate) &&
    timeCandidate > 0
      ? timeCandidate
      : null;

  return (
    <View style={[styles.card, compact && styles.compact]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`View ${recipe.title}`}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        <RecipeImage uri={image} style={styles.image} />
        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={2}>{recipe.title}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.meta} numberOfLines={1}>
              {recipe.cuisine || recipe.category || 'Recipe'}
            </Text>
            {time !== null ? (
              <>
                <Text style={styles.dot}>·</Text>
                <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
                <Text style={styles.meta}>{time} min</Text>
              </>
            ) : null}
          </View>
          {!compact && recipe.description ? (
            <Text numberOfLines={2} style={styles.description}>{recipe.description}</Text>
          ) : null}
        </View>
      </Pressable>
      {onToggleSave ? (
        <Pressable
          onPress={() => onToggleSave(recipe)}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Remove saved recipe' : 'Save recipe'}
          accessibilityState={{ disabled: isSaving, selected: isSaved }}
          hitSlop={8}
          style={({ pressed }) => [
            styles.saveButton,
            isSaving && styles.savingButton,
            pressed && styles.saveButtonPressed,
          ]}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={COLORS.primaryDark} />
          ) : (
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isSaved ? COLORS.primaryDark : COLORS.text}
            />
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { position: 'relative', backgroundColor: COLORS.white, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden', ...SHADOWS.card },
  compact: { width: 190 },
  content: { overflow: 'hidden' },
  image: { width: '100%', height: 140, backgroundColor: COLORS.surfaceMuted },
  imageFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  imageFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft, overflow: 'hidden' },
  saveButton: { position: 'absolute', right: 9, top: 9, width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', ...SHADOWS.card },
  savingButton: { opacity: 0.8 },
  saveButtonPressed: { opacity: 0.76, transform: [{ scale: 0.96 }] },
  copy: { padding: 12 },
  title: { color: COLORS.text, fontSize: 15, lineHeight: 20, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7 },
  meta: { color: COLORS.textMuted, fontSize: 11 },
  dot: { color: COLORS.textSubtle },
  description: { marginTop: 8, color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
});
