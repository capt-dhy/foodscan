import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import RecipeStatus from '../components/RecipeStatus';
import { RecipeImage } from '../components/RecipeCard';
import IngredientList from '../components/IngredientList';
import CookingInstructions from '../components/CookingInstructions';
import { getRecipeById } from '../services/recipeService';
import {
  getSavedRecipes,
  removeSavedRecipe,
  saveRecipe,
} from '../services/savedRecipeService';

function getSavedRecipeItems(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.savedRecipes)) return data.savedRecipes;
  if (Array.isArray(data?.recipes)) return data.recipes;
  return [];
}

function getSavedRecipeId(item) {
  return item?.recipeId || item?.recipe?.id || item?.recipe?.recipeId || item?.id;
}

export default function RecipeDetailsScreen() {
  const { id } = useLocalSearchParams();
  const recipeId = Array.isArray(id) ? id[0] : id;
  const { token, handleUnauthorized } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [recipe, setRecipe] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [isCheckingSaved, setIsCheckingSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadRecipe = useCallback(async () => {
    if (!recipeId) {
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
      const response = await getRecipeById(token, recipeId);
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
  }, [handleUnauthorized, recipeId, token]);

  useEffect(() => {
    loadRecipe();
  }, [loadRecipe]);

  const savedRecipeId = recipe?.id || recipe?.recipeId;

  useEffect(() => {
    if (!token || !savedRecipeId) return undefined;

    let active = true;
    setIsCheckingSaved(true);
    getSavedRecipes(token)
      .then((response) => {
        if (!active) return;
        const saved = getSavedRecipeItems(response).some(
          (item) => String(getSavedRecipeId(item)) === String(savedRecipeId)
        );
        setIsSaved(saved);
      })
      .catch(async (error) => {
        if (await handleUnauthorized(error)) return;
        if (active) {
          Alert.alert(
            'Saved recipes unavailable',
            error?.message || 'We could not check whether this recipe is saved.'
          );
        }
      })
      .finally(() => {
        if (active) setIsCheckingSaved(false);
      });

    return () => {
      active = false;
    };
  }, [handleUnauthorized, savedRecipeId, token]);

  const toggleSaved = async () => {
    if (!recipe || !token || !savedRecipeId || isSaving || isCheckingSaved) return;
    setIsSaving(true);
    try {
      if (isSaved) {
        await removeSavedRecipe(token, savedRecipeId);
        setIsSaved(false);
      } else {
        await saveRecipe(token, recipe);
        setIsSaved(true);
      }
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      Alert.alert(
        isSaved ? 'Could not remove recipe' : 'Could not save recipe',
        error?.message || 'Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const openOriginalSource = async () => {
    const sourceUrl = recipe?.source?.url;
    if (!sourceUrl) return;
    try {
      await Linking.openURL(sourceUrl);
    } catch {
      Alert.alert(
        'Could not open source',
        'The original recipe link could not be opened on this device.'
      );
    }
  };

  const instructions = Array.isArray(recipe?.instructions)
    ? recipe.instructions
    : [];
  const ingredients = Array.isArray(recipe?.ingredients)
    ? recipe.ingredients
    : [];
  const sourceUrl = recipe?.source?.url;
  const saveButtonLabel = isCheckingSaved
    ? 'Checking…'
    : isSaving
      ? 'Saving…'
      : isSaved
        ? 'Saved'
        : 'Save recipe';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={21} color={COLORS.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Recipe details</Text>
        <View style={styles.back} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {status === 'loading' ? (
          <RecipeStatus type="loading" />
        ) : status === 'empty' ? (
          <RecipeStatus type="empty" title="Recipe unavailable" message={message} />
        ) : status === 'error' || status === 'unavailable' ? (
          <RecipeStatus
            type={status}
            title="Recipe details unavailable"
            message={message}
            onRetry={loadRecipe}
          />
        ) : recipe ? (
          <>
            <RecipeImage uri={recipe.imageUrl} style={styles.heroImage} iconSize={44} />
            <View style={styles.hero}>
              <Text style={styles.category}>
                {[recipe.cuisine, recipe.category].filter(Boolean).join(' · ')}
              </Text>
              <Text style={styles.title}>{recipe.title}</Text>
              {recipe.description ? (
                <Text style={styles.description}>{recipe.description}</Text>
              ) : null}
              <View style={styles.times}>
                {[
                  ['Prep', recipe.preparationTime],
                  ['Cook', recipe.cookingTime],
                  ['Total', recipe.totalTime],
                  ['Serves', recipe.servings],
                ]
                  .filter(([, value]) => value !== null && value !== undefined && value !== '')
                  .map(([label, value]) => (
                    <View key={label} style={styles.timeItem}>
                      <Text style={styles.timeValue}>
                        {label === 'Serves' ? value : `${value} min`}
                      </Text>
                      <Text style={styles.timeLabel}>{label}</Text>
                    </View>
                  ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Ingredients</Text>
              <IngredientList ingredients={ingredients} servings={recipe.servings} />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Method</Text>
              <CookingInstructions instructions={instructions} />
            </View>

            {recipe.source ? (
              <View style={styles.sourceSection}>
                <Text style={styles.sectionTitle}>Recipe source</Text>
                <Text style={styles.sourceName}>{recipe.source.name || 'Original recipe'}</Text>
                {sourceUrl ? (
                  <Pressable
                    onPress={openOriginalSource}
                    accessibilityRole="link"
                    accessibilityLabel="Open original recipe source"
                    style={styles.sourceLink}
                  >
                    <Text numberOfLines={2} style={styles.sourceUrl}>{sourceUrl}</Text>
                    <Ionicons name="open-outline" size={17} color={COLORS.primaryDark} />
                  </Pressable>
                ) : (
                  <Text style={styles.sourceUnavailable}>No source link is available.</Text>
                )}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>

      {status === 'ready' && recipe ? (
        <View style={styles.actionBar}>
          <Pressable
            onPress={toggleSaved}
            disabled={isCheckingSaved || isSaving}
            accessibilityRole="button"
            accessibilityState={{ disabled: isCheckingSaved || isSaving, selected: isSaved }}
            style={[styles.actionButton, styles.saveAction, (isCheckingSaved || isSaving) && styles.disabledAction]}
          >
            {isCheckingSaved || isSaving ? (
              <ActivityIndicator size="small" color={COLORS.primaryDark} />
            ) : (
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={18}
                color={COLORS.primaryDark}
              />
            )}
            <Text style={styles.saveActionText}>{saveButtonLabel}</Text>
          </Pressable>
          <Pressable
            onPress={openOriginalSource}
            disabled={!sourceUrl}
            accessibilityRole="link"
            accessibilityState={{ disabled: !sourceUrl }}
            style={[styles.actionButton, styles.sourceAction, !sourceUrl && styles.disabledAction]}
          >
            <Text style={styles.sourceActionText}>Open Original Source</Text>
            <Ionicons
              name="open-outline"
              size={17}
              color={sourceUrl ? COLORS.white : COLORS.textSubtle}
            />
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 8 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  scroll: { flex: 1 },
  content: { padding: 18, paddingBottom: 26, gap: 14 },
  heroImage: { width: '100%', height: 230, borderRadius: RADIUS.lg, backgroundColor: COLORS.surfaceMuted },
  hero: { padding: 18, borderRadius: RADIUS.lg, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.card },
  category: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '700' },
  title: { color: COLORS.text, fontSize: 25, fontWeight: '800', marginTop: 7 },
  description: { color: COLORS.textMuted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 16 },
  timeItem: { minWidth: 55 },
  timeValue: { color: COLORS.text, fontSize: 13, fontWeight: '800' },
  timeLabel: { color: COLORS.textMuted, fontSize: 10, marginTop: 3 },
  section: { gap: 10 },
  sectionTitle: { color: COLORS.text, fontSize: 18, fontWeight: '800' },
  sourceSection: { padding: 16, borderRadius: RADIUS.lg, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.card },
  sourceName: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700', marginTop: 9 },
  sourceLink: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  sourceUrl: { color: COLORS.primaryDark, fontSize: 12, flex: 1 },
  sourceUnavailable: { color: COLORS.textMuted, fontSize: 12, marginTop: 6 },
  actionBar: { flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  actionButton: { minHeight: 48, borderRadius: RADIUS.md, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveAction: { flex: 0.9, backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primaryBorder },
  saveActionText: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '800' },
  sourceAction: { flex: 1.4, backgroundColor: COLORS.primary },
  sourceActionText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  disabledAction: { opacity: 0.6 },
});
