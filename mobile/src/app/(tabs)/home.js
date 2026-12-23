import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { COLORS, RADIUS } from '../../constants/theme';
import { getFirstName } from '../../utils/format';
import FeaturedRecipeFeed from '../../components/FeaturedRecipeFeed';

const browseCategories = [
  { name: 'Nigerian', cuisine: 'Nigerian' },
  { name: 'West African', cuisine: 'West African' },
  { name: 'Asian', cuisine: 'Asian' },
  { name: 'European', cuisine: 'European' },
  { name: 'Breakfast' },
  { name: 'Desserts' },
];

export default function HomeScreen() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const firstName = getFirstName(user?.name || user?.email?.split('@')[0]);
  const submitSearch = () => router.push({ pathname: '/recipe-results', params: { q: query.trim() } });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.brandRow}><View style={styles.brandMark}><Ionicons name="restaurant-outline" size={19} color={COLORS.primaryDark} /></View><Text style={styles.brandName}>FoodScan</Text></View>
          <Pressable onPress={() => router.push('/(tabs)/profile')} accessibilityRole="button" accessibilityLabel="Open profile" style={styles.profile}><Ionicons name="person-outline" size={20} color={COLORS.text} /></Pressable>
        </View>
        <Text style={styles.greeting}>What sounds good, {firstName}?</Text>
        <Text style={styles.tagline}>See a dish. Discover how to make it.</Text>

        <View style={styles.searchBox}><Ionicons name="search-outline" size={19} color={COLORS.textMuted} /><TextInput value={query} onChangeText={setQuery} onSubmitEditing={submitSearch} returnKeyType="search" placeholder="Search recipes or dishes" placeholderTextColor={COLORS.textSubtle} accessibilityLabel="Search recipes or dishes" style={styles.searchInput} /><Pressable onPress={submitSearch} accessibilityRole="button" accessibilityLabel="Search"><Ionicons name="arrow-forward-circle" size={25} color={COLORS.primary} /></Pressable></View>

        <Pressable onPress={() => router.push('/scan')} accessibilityRole="button" accessibilityLabel="Snap a dish to discover it" style={({ pressed }) => [styles.snapCard, pressed && styles.pressed]}>
          <View style={styles.snapCopy}><Text style={styles.eyebrow}>CURIOUS ABOUT A DISH?</Text><Text style={styles.snapTitle}>Snap it. Find the recipe.</Text><Text style={styles.snapBody}>Start with a photo of something delicious.</Text></View>
          <View style={styles.snapIcon}><Ionicons name="camera-outline" size={23} color={COLORS.white} /></View>
        </Pressable>

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Featured recipe</Text><Text style={styles.sectionNote}>A fresh pick to inspire your next meal</Text></View></View>
        <FeaturedRecipeFeed />

        <View style={styles.sectionHead}><View><Text style={styles.sectionTitle}>Explore flavours</Text><Text style={styles.sectionNote}>Choose a cuisine or meal category</Text></View><Pressable onPress={() => router.navigate('/(tabs)/explore')} accessibilityRole="button"><Text style={styles.seeAll}>Explore</Text></Pressable></View>
        <View style={styles.categoryGrid}>{browseCategories.map((category) => <Pressable key={category.name} onPress={() => router.push({ pathname: '/recipe-results', params: category.cuisine ? { cuisine: category.cuisine } : { q: category.name } })} style={({ pressed }) => [styles.category, pressed && styles.pressed]} accessibilityRole="button"><Text style={styles.categoryText}>{category.name}</Text><Ionicons name="arrow-forward" size={15} color={COLORS.primaryDark} /></Pressable>)}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: COLORS.background }, content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 36 }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }, brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 }, brandMark: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft }, brandName: { color: COLORS.text, fontSize: 19, fontWeight: '800', letterSpacing: -0.5 }, profile: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, alignItems: 'center', justifyContent: 'center' }, greeting: { color: COLORS.text, fontSize: 25, fontWeight: '800', letterSpacing: -0.8 }, tagline: { color: COLORS.textMuted, fontSize: 14, marginTop: 5, marginBottom: 18 },
  searchBox: { height: 50, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, backgroundColor: COLORS.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.borderLight }, searchInput: { flex: 1, height: '100%', color: COLORS.text, fontSize: 14 }, snapCard: { marginTop: 16, padding: 16, borderRadius: RADIUS.lg, backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primaryBorder, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, snapCopy: { flex: 1, paddingRight: 12 }, eyebrow: { color: COLORS.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }, snapTitle: { marginTop: 5, color: COLORS.text, fontSize: 16, fontWeight: '800' }, snapBody: { marginTop: 3, color: COLORS.textSecondary, fontSize: 12 }, snapIcon: { width: 46, height: 46, borderRadius: 16, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 26, marginBottom: 10 }, sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800' }, sectionNote: { color: COLORS.textMuted, fontSize: 12, marginTop: 3 }, seeAll: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '700' }, categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 2 }, category: { width: '48%', minHeight: 44, paddingHorizontal: 12, borderRadius: RADIUS.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, categoryText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' }, pressed: { opacity: 0.82 },
});
