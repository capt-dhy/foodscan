import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import {
  getSavedRecipes,
  removeSavedRecipe,
} from '../../services/savedRecipeService';
import RecipeCard from '../../components/RecipeCard';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';
import ConfirmModal from '../../components/ConfirmModal';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';

export default function SavedRecipesScreen() {
  const { token, handleUnauthorized, recordRecentRecipe, recipesRefreshKey } =
    useAuth();
  const [recipes, setRecipes] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  const loadSaved = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await getSavedRecipes(token);
        const list = Array.isArray(res?.data) ? res.data : [];
        setRecipes(list);
      } catch (err) {
        if (await handleUnauthorized(err)) return;
        setError(
          err?.status === 404
            ? 'Saved recipes are not live on the server yet. Once the backend update deploys, your saved dishes will appear here.'
            : err?.message || 'Unable to load saved recipes.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, handleUnauthorized]
  );

  useFocusEffect(
    useCallback(() => {
      loadSaved(false);
    }, [loadSaved, recipesRefreshKey])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.cuisine?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q)
    );
  }, [recipes, query]);

  const handleOpenRecipe = (item) => {
    const id = item.recipeId || item.id;
    if (!id) return;
    recordRecentRecipe({
      id,
      title: item.title,
      imageUrl: item.imageUrl || item.image || null,
      cuisine: item.cuisine || null,
      category: item.category || null,
    }).catch(() => {});
    router.push({ pathname: '/recipe-details', params: { id } });
  };

  const handleRemove = async () => {
    if (!removeTarget || !token) return;
    const targetId = removeTarget.recipeId || removeTarget.id || removeTarget._id;
    setRemoving(true);
    try {
      await removeSavedRecipe(token, targetId);
      setRecipes((prev) =>
        prev.filter((r) => (r.recipeId || r.id || r._id) !== targetId)
      );
      setRemoveTarget(null);
    } catch (err) {
      setRemoveTarget(null);
      if (await handleUnauthorized(err)) return;
      Alert.alert('Error', err?.message || 'Unable to remove saved recipe.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Recipes</Text>
        <Text style={styles.countBadge}>{recipes.length} saved</Text>
      </View>

      {recipes.length > 0 ? (
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search saved recipes or cuisines..."
            placeholderTextColor={COLORS.textSubtle}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={18}
                color={COLORS.textSubtle}
              />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {loading && !refreshing ? (
        <LoadingState message="Loading saved recipes..." fullscreen />
      ) : error && recipes.length === 0 ? (
        <View style={styles.pad}>
          <ErrorState
            title="Saved recipes unavailable"
            message={error}
            onRetry={() => loadSaved(false)}
          />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.recipeId || item._id || item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadSaved(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          renderItem={({ item }) => (
            <RecipeCard
              recipe={{
                id: item.recipeId || item.id,
                title: item.title,
                imageUrl: item.imageUrl || item.image,
                cuisine: item.cuisine,
                category: item.category,
                description: item.category || null,
              }}
              isSaved
              isSaving={
                removing &&
                (removeTarget?.recipeId || removeTarget?.id || removeTarget?._id) ===
                  (item.recipeId || item.id || item._id)
              }
              onToggleSave={() => setRemoveTarget(item)}
              onPress={() => handleOpenRecipe(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="bookmark-outline"
              title={query ? 'No matching recipes' : 'No saved recipes yet'}
              message={
                query
                  ? 'Try another search term or clear the filter.'
                  : 'Explore dishes or snap a photo and save recipes you want to cook later.'
              }
              actionLabel={query ? 'Clear Search' : 'Explore Recipes'}
              onAction={() =>
                query ? setQuery('') : router.navigate('/(tabs)/explore')
              }
            />
          }
        />
      )}

      <ConfirmModal
        visible={Boolean(removeTarget)}
        title="Remove saved recipe?"
        message={`Remove "${removeTarget?.title || 'this recipe'}" from your saved collection?`}
        confirmLabel="Remove"
        destructive
        icon="bookmark-outline"
        loading={removing}
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    marginLeft: 8,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  pad: {
    padding: 20,
  },
});
