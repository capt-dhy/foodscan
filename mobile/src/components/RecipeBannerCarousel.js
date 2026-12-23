import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { RecipeImage } from './RecipeCard';

export default function RecipeBannerCarousel({
  recipes = [],
  onPressRecipe,
}) {
  const { width: screenWidth } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);

  if (!recipes.length) return null;

  const renderBanner = ({ item: recipe }) => {
    const categories = [recipe.cuisine, recipe.category].filter(Boolean);
    const description =
      recipe.description || 'A delicious idea for your next meal.';

    return (
      <View style={[styles.page, { width: screenWidth }]}>
        <Pressable
          onPress={() => onPressRecipe?.(recipe)}
          accessibilityRole="button"
          accessibilityLabel={`Explore recipe: ${recipe.title}`}
          style={({ pressed }) => [
            styles.banner,
            { width: screenWidth - 36 },
            pressed && styles.pressed,
          ]}
        >
          <RecipeImage uri={recipe.imageUrl} style={styles.image} iconSize={44} />
          <LinearGradient
            colors={['rgba(15, 23, 42, 0.06)', 'rgba(15, 23, 42, 0.9)']}
            start={{ x: 0.5, y: 0.12 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.copy}>
            {categories.length ? (
              <View style={styles.categoryPill}>
                <Text numberOfLines={1} style={styles.categoryText}>
                  {categories.join(' · ')}
                </Text>
              </View>
            ) : null}
            <Text numberOfLines={2} style={styles.title}>{recipe.title}</Text>
            <Text numberOfLines={2} style={styles.description}>{description}</Text>
            <View style={styles.cta}>
              <Text style={styles.ctaText}>Explore Recipe</Text>
              <Ionicons name="arrow-forward" size={15} color={COLORS.primaryDark} />
            </View>
          </View>
        </Pressable>
      </View>
    );
  };

  const handleMomentumScrollEnd = (event) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
    setActiveIndex(Math.max(0, Math.min(recipes.length - 1, index)));
  };

  return (
    <View>
      <FlatList
        data={recipes}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(recipe, index) => String(recipe.id || recipe.recipeId || index)}
        renderItem={renderBanner}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={3}
      />
      {recipes.length > 1 ? (
        <View style={styles.pagination} accessibilityRole="text" accessibilityLabel={`Recipe ${activeIndex + 1} of ${recipes.length}`}>
          {recipes.map((recipe, index) => (
            <View
              key={String(recipe.id || recipe.recipeId || index)}
              style={[styles.dot, index === activeIndex && styles.activeDot]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 18 },
  banner: { height: 245, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: COLORS.text, ...SHADOWS.card },
  image: { ...StyleSheet.absoluteFillObject },
  copy: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', alignItems: 'flex-start', padding: 18 },
  categoryPill: { maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 8 },
  categoryText: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
  title: { color: COLORS.white, fontSize: 21, lineHeight: 26, fontWeight: '800' },
  description: { color: 'rgba(255,255,255,0.88)', fontSize: 12, lineHeight: 17, marginTop: 4 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 8, borderRadius: RADIUS.pill, backgroundColor: COLORS.white, marginTop: 11 },
  ctaText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 11 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.border },
  activeDot: { width: 18, backgroundColor: COLORS.primary },
  pressed: { opacity: 0.9 },
});
