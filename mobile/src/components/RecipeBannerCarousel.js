import React, { useEffect, useRef, useState } from 'react';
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

const BANNER_HEIGHT = 245;
const AUTO_SCROLL_INTERVAL_MS = 4500;

export default function RecipeBannerCarousel({
  recipes = [],
  onPressRecipe,
  autoScroll = true,
}) {
  const { width: screenWidth } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef(null);
  const isDraggingRef = useRef(false);

  const bannerWidth = Math.max(0, screenWidth - 36);

  useEffect(() => {
    if (activeIndex >= recipes.length && recipes.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, recipes.length]);

  useEffect(() => {
    if (!autoScroll || recipes.length <= 1 || screenWidth <= 0) {
      return undefined;
    }

    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      setActiveIndex((prev) => {
        const nextIndex = (prev + 1) % recipes.length;
        flatListRef.current?.scrollToIndex({
          index: nextIndex,
          animated: true,
        });
        return nextIndex;
      });
    }, AUTO_SCROLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [autoScroll, recipes.length, screenWidth]);

  if (!recipes.length) return null;

  const renderBanner = ({ item: recipe }) => {
    const categories = [recipe.cuisine, recipe.category].filter(Boolean);
    const description =
      recipe.description || 'A delicious idea for your next meal.';
    const imageUri = recipe.imageUrl || recipe.image || null;

    return (
      <View style={[styles.page, { width: screenWidth }]}>
        <Pressable
          onPress={() => onPressRecipe?.(recipe)}
          accessibilityRole="button"
          accessibilityLabel={`Explore recipe: ${recipe.title}`}
          style={({ pressed }) => [
            styles.banner,
            { width: bannerWidth },
            pressed && styles.pressed,
          ]}
        >
          <RecipeImage
            uri={imageUri}
            style={{ width: bannerWidth, height: BANNER_HEIGHT }}
            iconSize={44}
          />
          <LinearGradient
            colors={['rgba(15, 23, 42, 0.08)', 'rgba(15, 23, 42, 0.88)']}
            start={{ x: 0.5, y: 0.12 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.gradient}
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
    isDraggingRef.current = false;
    if (screenWidth <= 0) return;
    const index = Math.round(event.nativeEvent.contentOffset.x / screenWidth);
    setActiveIndex(Math.max(0, Math.min(recipes.length - 1, index)));
  };

  const getItemLayout = (_, index) => ({
    length: screenWidth,
    offset: screenWidth * index,
    index,
  });

  return (
    <View>
      <FlatList
        ref={flatListRef}
        data={recipes}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(recipe, index) => String(recipe.id || recipe.recipeId || index)}
        renderItem={renderBanner}
        getItemLayout={getItemLayout}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onScrollEndDrag={() => {
          isDraggingRef.current = false;
        }}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        onScrollToIndexFailed={({ index }) => {
          flatListRef.current?.scrollToOffset({
            offset: screenWidth * index,
            animated: true,
          });
        }}
        initialNumToRender={2}
        maxToRenderPerBatch={3}
        windowSize={3}
      />
      {recipes.length > 1 ? (
        <View
          style={styles.pagination}
          accessibilityRole="text"
          accessibilityLabel={`Recipe ${activeIndex + 1} of ${recipes.length}`}
        >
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
  banner: {
    height: BANNER_HEIGHT,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.text,
    ...SHADOWS.card,
  },
  gradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  copy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    padding: 18,
  },
  categoryPill: {
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: 8,
  },
  categoryText: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
  title: { color: COLORS.white, fontSize: 21, lineHeight: 26, fontWeight: '800' },
  description: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    marginTop: 11,
  },
  ctaText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800' },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 11,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.border },
  activeDot: { width: 18, backgroundColor: COLORS.primary },
  pressed: { opacity: 0.9 },
});
