import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../constants/theme';
import RecipeStatus from '../components/RecipeStatus';
import { getRecipeById } from '../services/recipeService';

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams();
  const { token, handleUnauthorized } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [recipe, setRecipe] = useState(null);
  const canStartCooking = Array.isArray(recipe?.instructions) && recipe.instructions.length > 0;

  const loadRecipe = useCallback(async () => {
    if (!id) {
      setStatus('empty');
      setMessage('A recipe identifier was not provided. Return to search and choose a recipe.');
      return;
    }
    if (!token) {
      setStatus('error');
      setMessage('Sign in to view recipe details.');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const response = await getRecipeById(token, id);
      if (response?.data == null) {
        setStatus('empty');
        setMessage('This recipe was not found. Return to search to choose another recipe.');
      } else {
        setRecipe(response.data);
        setStatus('ready');
      }
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      setStatus('error');
      setMessage(error?.message || 'We could not load this recipe. Please try again.');
    }
  }, [handleUnauthorized, id, token]);

  useEffect(() => { loadRecipe(); }, [loadRecipe]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}><Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}><Ionicons name="arrow-back" size={21} color={COLORS.text} /></Pressable><Text style={styles.headerTitle}>Recipe details</Text><View style={styles.back} /></View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {status === 'loading' ? <RecipeStatus type="loading" /> : status === 'empty' ? <RecipeStatus type="empty" title="Recipe unavailable" message={message} /> : status === 'error' || status === 'unavailable' ? <RecipeStatus type={status} title="Recipe details unavailable" message={message} onRetry={loadRecipe} /> : recipe ? <>
          <View style={styles.hero}><Text style={styles.category}>{[recipe.cuisine, recipe.category].filter(Boolean).join(' · ')}</Text><Text style={styles.title}>{recipe.title}</Text>{recipe.description ? <Text style={styles.description}>{recipe.description}</Text> : null}<View style={styles.times}>{[['Prep', recipe.preparationTime], ['Cook', recipe.cookingTime], ['Total', recipe.totalTime], ['Serves', recipe.servings]].filter(([, value]) => value != null).map(([label, value]) => <View key={label} style={styles.timeItem}><Text style={styles.timeValue}>{label === 'Serves' ? value : `${value} min`}</Text><Text style={styles.timeLabel}>{label}</Text></View>)}</View></View>
          {Array.isArray(recipe.ingredients) && recipe.ingredients.length ? <View style={styles.section}><Text style={styles.sectionTitle}>Ingredients</Text>{recipe.ingredients.map((ingredient, index) => <View key={`${ingredient.name}-${index}`} style={styles.ingredient}><Ionicons name="ellipse" size={7} color={COLORS.primary} /><Text style={styles.ingredientText}>{ingredient.name}{ingredient.quantity ? ` · ${ingredient.quantity}` : ''}</Text></View>)}</View> : null}
          {Array.isArray(recipe.instructions) && recipe.instructions.length ? <View style={styles.section}><Text style={styles.sectionTitle}>Method</Text>{recipe.instructions.map((step, index) => <View key={`${index}-${step}`} style={styles.step}><View style={styles.stepNumber}><Text style={styles.stepNumberText}>{index + 1}</Text></View><Text style={styles.stepText}>{step}</Text></View>)}</View> : null}
          {recipe.source ? <View style={styles.section}><Text style={styles.sectionTitle}>Recipe source</Text><Text style={styles.sourceName}>{recipe.source.name}</Text>{recipe.source.url ? <Text style={styles.sourceUrl}>{recipe.source.url}</Text> : null}</View> : null}
          {!recipe.ingredients?.length && !recipe.instructions?.length ? <Text style={styles.note}>The provider did not return ingredient or instruction details for this recipe.</Text> : null}
        </> : null}
      </ScrollView>
      {status === 'ready' ? <View style={styles.bottom}><Pressable disabled={!canStartCooking} onPress={() => router.push({ pathname: '/cooking', params: { id: recipe.id } })} style={[styles.startButton, !canStartCooking && styles.startButtonDisabled]} accessibilityRole="button" accessibilityState={{ disabled: !canStartCooking }}><Ionicons name="restaurant-outline" size={18} color={COLORS.white} /><Text style={styles.startText}>{canStartCooking ? 'Start Cooking' : 'Instructions unavailable'}</Text></Pressable></View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: COLORS.background }, header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 8 }, back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, headerTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' }, content: { flexGrow: 1, padding: 18, paddingBottom: 28, gap: 14 }, hero: { padding: 18, borderRadius: 18, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight }, category: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '700' }, title: { color: COLORS.text, fontSize: 25, fontWeight: '800', marginTop: 7 }, description: { color: COLORS.textMuted, fontSize: 13, lineHeight: 19, marginTop: 8 }, times: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 16 }, timeItem: { minWidth: 55 }, timeValue: { color: COLORS.text, fontSize: 13, fontWeight: '800' }, timeLabel: { color: COLORS.textMuted, fontSize: 10, marginTop: 3 }, section: { padding: 16, borderRadius: 16, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight }, sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800', marginBottom: 12 }, ingredient: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 7 }, ingredientText: { color: COLORS.textSecondary, fontSize: 13, flex: 1 }, step: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 13 }, stepNumber: { width: 25, height: 25, borderRadius: 13, backgroundColor: COLORS.primarySoft, alignItems: 'center', justifyContent: 'center' }, stepNumberText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800' }, stepText: { color: COLORS.textSecondary, flex: 1, fontSize: 13, lineHeight: 19, paddingTop: 3 }, sourceName: { color: COLORS.text, fontWeight: '700', fontSize: 13 }, sourceUrl: { color: COLORS.primaryDark, fontSize: 12, marginTop: 5 }, note: { color: COLORS.textMuted, fontSize: 12, lineHeight: 18 }, bottom: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.borderLight }, startButton: { height: 52, borderRadius: 14, backgroundColor: COLORS.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }, startButtonDisabled: { backgroundColor: COLORS.textSubtle }, startText: { color: COLORS.white, fontSize: 15, fontWeight: '800' } });
