import React, { useCallback, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getRecipeFeed } from '../../services/recipeService';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import RecipeCard, { RecipeImage } from '../../components/RecipeCard';
import RecipeStatus from '../../components/RecipeStatus';

// Category photography only; recipe content comes from the recipe API.
const CATEGORIES = [
  {
    name: 'Nigerian',
    query: 'jollof',
    cuisine: 'Nigerian',
    image:
      'https://images.unsplash.com/photo-1638436684761-7e59f8a9072f?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'West African',
    query: 'stew',
    cuisine: 'West African',
    image:
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'Moroccan',
    query: 'tagine',
    cuisine: 'Moroccan',
    image:
      'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'Asian',
    query: 'curry',
    cuisine: 'Asian',
    image:
      'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'Italian',
    query: 'pasta',
    cuisine: 'Italian',
    image:
      'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'American',
    query: 'burger',
    cuisine: 'American',
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'Desserts',
    query: 'cake',
    cuisine: '',
    image:
      'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&q=78',
  },
  {
    name: 'Vegetarian',
    query: 'salad',
    cuisine: '',
    image:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=78',
  },
];

// Mapped to actual searchable meal/dish keywords so TheMealDB returns real results
const MEAL_IDEAS = [
  { label: 'Breakfast', query: 'egg' },
  { label: 'Rice Dishes', query: 'rice' },
  { label: 'Soups & Stews', query: 'soup' },
  { label: 'Chicken', query: 'chicken' },
  { label: 'Seafood', query: 'fish' },
  { label: 'Pasta', query: 'pasta' },
  { label: 'Sweet Treats', query: 'cake' },
];

export default function ExploreScreen() {
  const { token, handleUnauthorized, recordRecentRecipe } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [status, setStatus] = useState('loading');
  const [refreshing, setRefreshing] = useState(false);

  const loadFeatured = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else setStatus('loading');
      try {
        const res = await getRecipeFeed(token, { limit: 8 });
        const list = Array.isArray(res?.data?.recipes)
          ? res.data.recipes
          : Array.isArray(res?.data)
            ? res.data
            : [];
        setFeatured(list);
        setStatus(list.length > 0 ? 'ready' : 'empty');
      } catch (err) {
        if (await handleUnauthorized(err)) return;
        setFeatured([]);
        setStatus('unavailable');
      } finally {
        setRefreshing(false);
      }
    },
    [token, handleUnauthorized]
  );

  useFocusEffect(
    useCallback(() => {
      loadFeatured(false);
    }, [loadFeatured])
  );

  const openSearch = (query, cuisine = '') => {
    router.push({
      pathname: '/recipe-results',
      params: { q: query, ...(cuisine ? { cuisine } : {}) },
    });
  };

  const openRecipe = (recipe) => {
    if (!recipe?.id) return;
    recordRecentRecipe(recipe).catch(() => {});
    router.push({ pathname: '/recipe-details', params: { id: recipe.id } });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeatured(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Explore</Text>
            <Text style={styles.subtitle}>
              Find a new favourite for your table.
            </Text>
          </View>
          <Pressable
            onPress={() => openSearch('')}
            accessibilityRole="button"
            accessibilityLabel="Search recipes"
            style={styles.searchIcon}
          >
            <Ionicons name="search-outline" size={20} color={COLORS.text} />
          </Pressable>
        </View>

        <Pressable
          style={styles.search}
          onPress={() => openSearch('')}
          accessibilityRole="button"
          accessibilityLabel="Search recipes"
        >
          <Ionicons name="search-outline" size={19} color={COLORS.textMuted} />
          <Text style={styles.searchText}>
            Search dishes, cuisines, ingredients...
          </Text>
          <Ionicons name="arrow-forward" size={17} color={COLORS.primaryDark} />
        </Pressable>

        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.sectionTitle}>Cuisines &amp; more</Text>
            <Text style={styles.subtitle}>
              Browse by flavour and food culture
            </Text>
          </View>
        </View>
        <View style={styles.grid}>
          {CATEGORIES.map((category) => (
            <Pressable
              key={category.name}
              onPress={() => openSearch(category.query, category.cuisine)}
              style={({ pressed }) => [
                styles.categoryCard,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Search ${category.name} recipes`}
            >
              <RecipeImage
                uri={category.image}
                style={styles.categoryImage}
                iconSize={22}
              />
              <View style={styles.categoryLabel}>
                <Text style={styles.categoryText}>{category.name}</Text>
                <Ionicons
                  name="arrow-forward"
                  size={14}
                  color={COLORS.primaryDark}
                />
              </View>
            </Pressable>
          ))}
        </View>

        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.sectionTitle}>Curated Picks</Text>
            <Text style={styles.subtitle}>
              Handpicked dishes from the recipe library
            </Text>
          </View>
        </View>
        {status === 'loading' && !refreshing ? (
          <RecipeStatus type="loading" />
        ) : status === 'ready' && featured.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {featured.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                compact
                onPress={() => openRecipe(recipe)}
              />
            ))}
          </ScrollView>
        ) : (
          <RecipeStatus
            type="unavailable"
            title="Curated feed unavailable"
            message="The recipe feed endpoint is not available yet. Search for any dish or tap a cuisine above."
            onRetry={() => loadFeatured(true)}
          />
        )}

        <View style={[styles.sectionHead, styles.moodHeading]}>
          <View>
            <Text style={styles.sectionTitle}>Browse by dish type</Text>
            <Text style={styles.subtitle}>Choose what sounds good today</Text>
          </View>
        </View>
        <View style={styles.moods}>
          {MEAL_IDEAS.map((idea) => (
            <Pressable
              key={idea.label}
              onPress={() => openSearch(idea.query)}
              style={({ pressed }) => [styles.mood, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.moodText}>{idea.label}</Text>
              <Ionicons
                name="arrow-forward"
                size={14}
                color={COLORS.primaryDark}
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 34 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  title: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: { color: COLORS.textMuted, fontSize: 13, marginTop: 3 },
  searchIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  search: {
    height: 50,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 22,
    ...SHADOWS.card,
  },
  searchText: { flex: 1, color: COLORS.textSubtle, fontSize: 13 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  categoryCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  categoryImage: { width: '100%', height: 94 },
  categoryLabel: {
    height: 40,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryText: { color: COLORS.text, fontSize: 12, fontWeight: '700' },
  carousel: {
    gap: 12,
    paddingRight: 4,
  },
  moodHeading: { marginTop: 24 },
  moods: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  mood: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    ...SHADOWS.card,
  },
  moodText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.8 },
});
