import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../../constants/theme';
import { RecipeImage } from '../../components/RecipeCard';
import FeaturedRecipeFeed from '../../components/FeaturedRecipeFeed';

// Category photography only; recipe content comes from the recipe API.
const CATEGORIES = [
  { name: 'Nigerian', cuisine: true, image: 'https://images.unsplash.com/photo-1638436684761-7e59f8a9072f?auto=format&fit=crop&w=600&q=78' },
  { name: 'West African', cuisine: true, image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=78' },
  { name: 'African', cuisine: true, image: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=78' },
  { name: 'Asian', cuisine: true, image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=600&q=78' },
  { name: 'European', cuisine: true, image: 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=78' },
  { name: 'American', cuisine: true, image: 'https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=600&q=78' },
  { name: 'Desserts', image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=600&q=78' },
  { name: 'Vegetarian', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=78' },
];
const MOODS = ['Quick meals', 'Traditional favourites', 'Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Desserts'];

export default function ExploreScreen() {
  const openResults = (query, isCuisine = false) => router.push({
    pathname: '/recipe-results',
    params: isCuisine ? { cuisine: query } : { q: query },
  });
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}><View><Text style={styles.title}>Explore</Text><Text style={styles.subtitle}>Find a new favourite for your table.</Text></View><Pressable onPress={() => openResults('')} accessibilityRole="button" accessibilityLabel="Search recipes" style={styles.searchIcon}><Ionicons name="search-outline" size={20} color={COLORS.text} /></Pressable></View>
        <Pressable style={styles.search} onPress={() => openResults('')} accessibilityRole="button" accessibilityLabel="Search recipes"><Ionicons name="search-outline" size={19} color={COLORS.textMuted} /><Text style={styles.searchText}>Search dishes, ingredients...</Text><Ionicons name="arrow-forward" size={17} color={COLORS.primaryDark} /></Pressable>

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Cuisines & more</Text><Text style={styles.subtitle}>Browse by flavour and food culture</Text></View></View>
        <View style={styles.grid}>{CATEGORIES.map((category) => <Pressable key={category.name} onPress={() => openResults(category.name, category.cuisine)} style={({ pressed }) => [styles.categoryCard, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`Search ${category.name} recipes`}><RecipeImage uri={category.image} style={styles.categoryImage} iconSize={22} /><View style={styles.categoryLabel}><Text style={styles.categoryText}>{category.name}</Text><Ionicons name="arrow-forward" size={14} color={COLORS.primaryDark} /></View></Pressable>)}</View>

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>A fresh pick</Text><Text style={styles.subtitle}>Try a random recipe from TheMealDB</Text></View></View>
        <FeaturedRecipeFeed />

        <View style={[styles.sectionHead, styles.moodHeading]}><View><Text style={styles.sectionTitle}>Discover by mood</Text><Text style={styles.subtitle}>Choose what sounds good today</Text></View></View>
        <View style={styles.moods}>{MOODS.map((mood) => <Pressable key={mood} onPress={() => openResults(mood)} style={({ pressed }) => [styles.mood, pressed && styles.pressed]} accessibilityRole="button"><Text style={styles.moodText}>{mood}</Text><Ionicons name="arrow-forward" size={14} color={COLORS.primaryDark} /></Pressable>)}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: COLORS.background }, content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 34 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }, title: { color: COLORS.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 }, subtitle: { color: COLORS.textMuted, fontSize: 13, marginTop: 4 }, searchIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight }, search: { height: 50, borderRadius: RADIUS.md, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, marginBottom: 24 }, searchText: { flex: 1, color: COLORS.textSubtle, fontSize: 13 }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 }, sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 25 }, categoryCard: { width: '48%', backgroundColor: COLORS.white, borderRadius: RADIUS.md, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.borderLight }, categoryImage: { width: '100%', height: 94 }, categoryLabel: { height: 39, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, categoryText: { color: COLORS.text, fontSize: 12, fontWeight: '700' }, moodHeading: { marginTop: 25 }, moods: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, mood: { backgroundColor: COLORS.white, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.borderLight, paddingVertical: 10, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', gap: 7 }, moodText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' }, pressed: { opacity: 0.8 },
});
