import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS } from '../constants/theme';
import RecipeStatus from '../components/RecipeStatus';
import RecipeCard from '../components/RecipeCard';
import {
  getLatestDiscoveryResponse,
  searchRecipes,
} from '../services/recipeService';
import {
  getSavedRecipes,
  removeSavedRecipe,
  saveRecipe,
} from '../services/savedRecipeService';

function readRouteParam(value) {
  return String(Array.isArray(value) ? value[0] || '' : value || '');
}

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

export default function RecipeResultsScreen() {
  const params = useLocalSearchParams();
  const routeQuery = readRouteParam(params.q);
  const routeCuisine = readRouteParam(params.cuisine);
  const { token, handleUnauthorized } = useAuth();
  const [query, setQuery] = useState(routeQuery);
  const [submittedQuery, setSubmittedQuery] = useState(routeQuery);
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [recipes, setRecipes] = useState([]);
  const [identification, setIdentification] = useState(null);
  const [selectedCuisine, setSelectedCuisine] = useState(routeCuisine);
  const [savedRecipeIds, setSavedRecipeIds] = useState(() => new Set());
  const [savingRecipeIds, setSavingRecipeIds] = useState(() => new Set());
  const [isLoadingSavedRecipes, setIsLoadingSavedRecipes] = useState(false);
  const isDiscovery = readRouteParam(params.source) === 'discover';
  const cuisines = ['', 'Nigerian', 'West African', 'Asian', 'European', 'American'];

  useEffect(() => {
    setQuery(routeQuery);
    setSubmittedQuery(routeQuery);
    setSelectedCuisine(routeCuisine);
  }, [routeCuisine, routeQuery]);

  useEffect(() => {
    if (!token) {
      setSavedRecipeIds(new Set());
      setIsLoadingSavedRecipes(false);
      return undefined;
    }

    let active = true;
    setIsLoadingSavedRecipes(true);
    setSavedRecipeIds(new Set());
    getSavedRecipes(token)
      .then((response) => {
        if (!active) return;
        const ids = getSavedRecipeItems(response)
          .map(getSavedRecipeId)
          .filter((id) => id !== null && id !== undefined)
          .map(String);
        setSavedRecipeIds(new Set(ids));
      })
      .catch(async (error) => {
        if (await handleUnauthorized(error)) return;
        if (active) {
          Alert.alert(
            'Saved recipes unavailable',
            error?.message || 'We could not load your saved recipe status.'
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingSavedRecipes(false);
      });

    return () => {
      active = false;
    };
  }, [handleUnauthorized, token]);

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
        if (!foundRecipes.length) {
          setMessage('No matching recipes were returned for this dish. Try another photo or search by name.');
        }
      }
      return;
    }

    if (!submittedQuery.trim() && !selectedCuisine.trim()) {
      setStatus('empty');
      setMessage('Enter a dish or ingredient, or choose a cuisine to browse.');
      setRecipes([]);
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
        setMessage(
          submittedQuery.trim()
            ? `No recipes matched “${submittedQuery}”. Try another search.`
            : `No recipes found for ${selectedCuisine}. Try another cuisine.`
        );
      } else {
        setStatus('ready');
      }
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      setStatus('error');
      setMessage(error?.message || 'We could not load recipe results. Please try again.');
    }
  }, [handleUnauthorized, isDiscovery, selectedCuisine, submittedQuery, token]);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const toggleSavedRecipe = async (recipe) => {
    const recipeId = recipe?.id || recipe?.recipeId;
    if (!token || !recipeId) {
      Alert.alert('Could not save recipe', 'A signed-in account and recipe identifier are required.');
      return;
    }

    const id = String(recipeId);
    if (savingRecipeIds.has(id)) return;
    const wasSaved = savedRecipeIds.has(id);
    setSavingRecipeIds((current) => new Set(current).add(id));

    try {
      if (wasSaved) {
        await removeSavedRecipe(token, recipeId);
        setSavedRecipeIds((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
      } else {
        await saveRecipe(token, recipe);
        setSavedRecipeIds((current) => new Set(current).add(id));
      }
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      Alert.alert(
        wasSaved ? 'Could not remove recipe' : 'Could not save recipe',
        error?.message || 'Please try again.'
      );
    } finally {
      setSavingRecipeIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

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
        <Text style={styles.headerTitle}>{isDiscovery ? 'Dish discovery' : 'Recipe results'}</Text>
        <View style={styles.back} />
      </View>

      {!isDiscovery ? (
        <View style={styles.search}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => setSubmittedQuery(query.trim())}
            placeholder="Search dishes or ingredients"
            placeholderTextColor={COLORS.textSubtle}
            returnKeyType="search"
            style={styles.input}
            accessibilityLabel="Search dishes or ingredients"
          />
          <Pressable
            onPress={() => setSubmittedQuery(query.trim())}
            accessibilityRole="button"
            accessibilityLabel="Submit recipe search"
          >
            <Ionicons name="arrow-forward-circle" size={24} color={COLORS.primary} />
          </Pressable>
        </View>
      ) : null}

      {!isDiscovery ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersScroll}
          contentContainerStyle={styles.filters}
          accessibilityLabel="Filter by cuisine"
        >
          {cuisines.map((item) => (
            <Pressable
              key={item || 'all'}
              onPress={() => setSelectedCuisine(item)}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedCuisine === item }}
              style={[styles.chip, selectedCuisine === item && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedCuisine === item && styles.chipTextActive]}>
                {item || 'All cuisines'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <ScrollView
        style={styles.results}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {identification?.dishName ? (
          <View style={styles.identified}>
            <Text style={styles.identLabel}>IDENTIFIED DISH</Text>
            <Text style={styles.identName}>{identification.dishName}</Text>
            {identification.cuisine ? (
              <Text style={styles.identCuisine}>{identification.cuisine}</Text>
            ) : null}
          </View>
        ) : null}
        {status === 'loading' ? (
          <RecipeStatus type="loading" />
        ) : status === 'empty' ? (
          <RecipeStatus type="empty" title="No recipes found" message={message} />
        ) : status === 'error' || status === 'unavailable' ? (
          <RecipeStatus
            type={status}
            title={status === 'unavailable' ? 'Recipe results unavailable' : 'Search failed'}
            message={message}
            onRetry={loadResults}
          />
        ) : (
          recipes.map((recipe, index) => {
            const recipeId = String(recipe.id || recipe.recipeId || index);
            return (
              <RecipeCard
                key={recipeId}
                recipe={recipe}
                isSaved={savedRecipeIds.has(recipeId)}
                isSaving={isLoadingSavedRecipes || savingRecipeIds.has(recipeId)}
                onToggleSave={toggleSavedRecipe}
                onPress={() =>
                  router.push({
                    pathname: '/recipe-details',
                    params: { id: recipe.id || recipe.recipeId },
                  })
                }
              />
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 8 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 9, marginHorizontal: 18, marginTop: 8, paddingHorizontal: 13, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.md },
  input: { flex: 1, color: COLORS.text, fontSize: 13 },
  filtersScroll: { flexGrow: 0, flexShrink: 0 },
  filters: { paddingHorizontal: 18, paddingVertical: 10, gap: 8, alignItems: 'center' },
  chip: { alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 14, borderRadius: RADIUS.pill, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { color: COLORS.textSecondary, fontSize: 11, fontWeight: '600' },
  chipTextActive: { color: COLORS.white },
  results: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 28, gap: 12 },
  identified: { padding: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primaryBorder },
  identLabel: { color: COLORS.primaryDark, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  identName: { color: COLORS.text, fontSize: 17, fontWeight: '800', marginTop: 4 },
  identCuisine: { color: COLORS.textSecondary, fontSize: 12, marginTop: 3 },
});
