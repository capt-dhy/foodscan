import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS } from '../constants/theme';
import RecipeStatus from '../components/RecipeStatus';
import { getLatestDiscoveryResponse, searchRecipes } from '../services/recipeService';
import RecipeCard from '../components/RecipeCard';

export default function RecipeResultsScreen() {
  const params = useLocalSearchParams();
  const { token, handleUnauthorized } = useAuth();
  const [query, setQuery] = useState(String(params.q || ''));
  const [submittedQuery, setSubmittedQuery] = useState(String(params.q || ''));
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [identification, setIdentification] = useState(null);
  const [selectedCuisine, setSelectedCuisine] = useState(String(params.cuisine || ''));
  const isDiscovery = String(params.source || '') === 'discover';
  const cuisines = ['', 'Nigerian', 'West African', 'Asian'];

  const loadResults = useCallback(async () => {
    if (isDiscovery) {
      const response = getLatestDiscoveryResponse();
      if (!response) {
        setStatus('unavailable');
        setMessage('The dish discovery response is no longer available. Snap the dish again to retry.');
      } else if (response.data == null || (Array.isArray(response.data) && response.data.length === 0)) {
        setStatus('empty');
        setMessage('No matching recipes were returned for this dish. Try another photo or search by name.');
      } else {
        const foundRecipes = Array.isArray(response.data?.recipes) ? response.data.recipes : [];
        setRecipes(foundRecipes);
        setIdentification(response.data?.identification || null);
        setStatus(foundRecipes.length ? 'ready' : 'empty');
        if (!foundRecipes.length) setMessage('No matching recipes were returned for this dish. Try another photo or search by name.');
      }
      return;
    }

    if (!submittedQuery.trim() && !selectedCuisine.trim()) {
      setStatus('empty');
      setMessage('Enter a dish or ingredient, or choose a cuisine to browse.');
      return;
    }
    if (!token) {
      setStatus('error');
      setMessage('Sign in to search recipes.');
      return;
    }

    setStatus('loading');
    setMessage('');
    try {
      const response = await searchRecipes(token, submittedQuery, selectedCuisine);
      const foundRecipes = Array.isArray(response?.data?.recipes) ? response.data.recipes : [];
      setRecipes(foundRecipes);
      setIdentification(null);
      if (!foundRecipes.length) {
        setStatus('empty');
        setMessage(`No recipes matched “${submittedQuery}”. Try another search.`);
      } else {
        setStatus('ready');
      }
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      setStatus('error');
      setMessage(error?.message || 'We could not load recipe results. Please try again.');
    }
  }, [handleUnauthorized, isDiscovery, selectedCuisine, submittedQuery, token]);

  useEffect(() => { loadResults(); }, [loadResults]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}><Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}><Ionicons name="arrow-back" size={21} color={COLORS.text} /></Pressable><Text style={styles.headerTitle}>{isDiscovery ? 'Dish discovery' : 'Recipe results'}</Text><View style={styles.back} /></View>
      {!isDiscovery ? <View style={styles.search}><Ionicons name="search-outline" size={18} color={COLORS.textMuted} /><TextInput value={query} onChangeText={setQuery} onSubmitEditing={() => setSubmittedQuery(query.trim())} placeholder="Search dishes or ingredients" placeholderTextColor={COLORS.textSubtle} returnKeyType="search" style={styles.input} accessibilityLabel="Search dishes or ingredients" /><Pressable onPress={() => setSubmittedQuery(query.trim())} accessibilityRole="button" accessibilityLabel="Submit recipe search"><Ionicons name="arrow-forward-circle" size={24} color={COLORS.primary} /></Pressable></View> : null}
      {!isDiscovery ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>{cuisines.map((item) => <Pressable key={item || 'all'} onPress={() => setSelectedCuisine(item)} style={[styles.chip, selectedCuisine === item && styles.chipActive]}><Text style={[styles.chipText, selectedCuisine === item && styles.chipTextActive]}>{item || 'All cuisines'}</Text></Pressable>)}</ScrollView> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {identification?.dishName ? <View style={styles.identified}><Text style={styles.identLabel}>IDENTIFIED DISH</Text><Text style={styles.identName}>{identification.dishName}</Text>{identification.cuisine ? <Text style={styles.identCuisine}>{identification.cuisine}</Text> : null}</View> : null}
        {status === 'loading' ? <RecipeStatus type="loading" /> : status === 'empty' ? <RecipeStatus type="empty" title="No recipes found" message={message} /> : status === 'error' || status === 'unavailable' ? <RecipeStatus type={status} title={status === 'unavailable' ? 'Recipe results unavailable' : 'Search failed'} message={message} onRetry={loadResults} /> : recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} onPress={() => router.push({ pathname: '/recipe-details', params: { id: recipe.id } })} />)}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: COLORS.background }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 8 }, back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, headerTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' }, search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, marginHorizontal: 18, marginTop: 8, paddingHorizontal: 13, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.md }, input: { flex: 1, color: COLORS.text, fontSize: 13 }, filters: { paddingHorizontal: 18, paddingVertical: 10, gap: 8 }, chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: RADIUS.pill, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight }, chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary }, chipText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' }, chipTextActive: { color: COLORS.white }, content: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 28, gap: 12 }, identified: { padding: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primaryBorder }, identLabel: { color: COLORS.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 }, identName: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginTop: 4 }, identCuisine: { color: COLORS.textSecondary, fontSize: 12, marginTop: 3 } });
