import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';

export function RecipeImage({ uri, style, iconSize = 30 }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.imageFallback, style]}>
      {uri && !failed ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setFailed(true)} />
      ) : (
        <Ionicons name="restaurant-outline" size={iconSize} color={COLORS.primary} />
      )}
    </View>
  );
}

export default function RecipeCard({ recipe, onPress, compact = false }) {
  const image = recipe.imageUrl || recipe.image;
  const time = recipe.totalTime ?? ([recipe.preparationTime, recipe.cookingTime].filter((value) => Number.isFinite(value)).reduce((sum, value) => sum + value, 0) || null);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`View ${recipe.title}`}
      style={({ pressed }) => [styles.card, compact && styles.compact, pressed && styles.pressed]}
    >
      <RecipeImage uri={image} style={styles.image} />
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={2}>{recipe.title}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta} numberOfLines={1}>{recipe.cuisine}</Text>
          <Text style={styles.dot}>·</Text>
          <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
          {time ? <Text style={styles.meta}>{time} min</Text> : null}
        </View>
        {!compact && recipe.description ? <Text numberOfLines={2} style={styles.description}>{recipe.description}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden' },
  compact: { width: 190 },
  imageWrap: { position: 'relative' },
  image: { width: '100%', height: 140, backgroundColor: COLORS.surfaceMuted },
  imageFallback: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft, overflow: 'hidden' },
  saveButton: { position: 'absolute', right: 9, top: 9, width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center' },
  copy: { padding: 12 },
  title: { color: COLORS.text, fontSize: 15, lineHeight: 20, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7 },
  meta: { color: COLORS.textMuted, fontSize: 11 },
  dot: { color: COLORS.textSubtle },
  description: { marginTop: 8, color: COLORS.textSecondary, fontSize: 12, lineHeight: 17 },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
});
