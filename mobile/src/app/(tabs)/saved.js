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
import { getSavedFoods, removeSavedFood } from '../../services/savedFoodService';
import { createMeal } from '../../services/mealService';
import FoodListItem from '../../components/FoodListItem';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';
import ConfirmModal from '../../components/ConfirmModal';
import AddToMealModal from '../../components/AddToMealModal';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import {
  formatCalories,
  getSourceMeta,
  hasKnownNutrition,
} from '../../utils/format';

export default function SavedFoodsScreen() {
  const { token, logout, triggerDashboardRefresh } = useAuth();
  const [foods, setFoods] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [mealTarget, setMealTarget] = useState(null);
  const [addingMeal, setAddingMeal] = useState(false);

  const loadFoods = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await getSavedFoods(token);
        setFoods(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        if (err?.status === 401) {
          await logout();
          router.replace('/(auth)/login');
          return;
        }
        setError(err?.message || 'Unable to load saved foods.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, logout]
  );

  useFocusEffect(
    useCallback(() => {
      loadFoods(false);
    }, [loadFoods])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return foods;
    return foods.filter(
      (f) =>
        f.name?.toLowerCase().includes(q) ||
        f.brand?.toLowerCase().includes(q) ||
        f.barcode?.toLowerCase().includes(q)
    );
  }, [foods, query]);

  const handleOpenDetails = (food) => {
    const nutritionKnown = hasKnownNutrition(food.nutrition, food.source);
    const payload = {
      kind: 'saved',
      id: food._id,
      name: food.name,
      brand: food.brand || null,
      image: food.image || null,
      barcode: food.barcode || null,
      source: food.source || 'manual',
      nutritionKnown,
      nutrition: nutritionKnown ? food.nutrition : null,
      nutritionBasis:
        food.source === 'open_food_facts' ? 'per_100g' : 'per_serving',
      createdAt: food.createdAt,
    };

    router.push({
      pathname: '/nutrition-details',
      params: { payload: JSON.stringify(payload) },
    });
  };

  const handleRemove = async () => {
    if (!removeTarget || !token) return;
    setRemoving(true);
    try {
      await removeSavedFood(token, removeTarget._id);
      setFoods((prev) => prev.filter((f) => f._id !== removeTarget._id));
      setRemoveTarget(null);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to remove saved food.');
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  const handleAddToMeal = async (payload) => {
    setAddingMeal(true);
    try {
      await createMeal(token, payload);
      triggerDashboardRefresh();
      setMealTarget(null);
      Alert.alert('Meal Logged', `"${payload.name}" has been added to your meals.`);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to log meal.');
    } finally {
      setAddingMeal(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Saved Foods</Text>
        <Text style={styles.countBadge}>{foods.length} saved</Text>
      </View>

      <View style={styles.recipeNotice}>
        <Ionicons name="information-circle-outline" size={17} color={COLORS.primaryDark} />
        <Text style={styles.recipeNoticeText}>This list contains saved food and nutrition items. Recipe saving is not available yet.</Text>
      </View>

      {foods.length > 0 ? (
        <View style={styles.searchWrap}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search saved foods..."
            placeholderTextColor={COLORS.textSubtle}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={COLORS.textSubtle} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {loading && !refreshing ? (
        <LoadingState message="Loading saved foods..." fullscreen />
      ) : error && foods.length === 0 ? (
        <View style={styles.pad}>
          <ErrorState message={error} onRetry={() => loadFoods(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFoods(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          renderItem={({ item }) => {
            const sourceMeta = getSourceMeta(item.source);
            const nutritionKnown = hasKnownNutrition(item.nutrition, item.source);
            const calLabel = nutritionKnown
              ? formatCalories(item.nutrition?.calories)
              : 'Nutrition unavailable';
            const subtitle = `${calLabel}${item.brand ? ` · ${item.brand}` : ''}`;

            return (
              <FoodListItem
                title={item.name}
                subtitle={subtitle}
                meta={sourceMeta.shortLabel}
                image={item.image}
                icon={item.barcode ? 'barcode-outline' : 'bookmark-outline'}
                onPress={() => handleOpenDetails(item)}
                rightContent={
                  <View style={styles.rowActions}>
                    <Pressable
                      onPress={() => setMealTarget(item)}
                      hitSlop={8}
                      accessibilityLabel="Add to meal"
                      style={styles.iconActionBtn}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={21}
                        color={COLORS.primary}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => setRemoveTarget(item)}
                      hitSlop={8}
                      accessibilityLabel="Remove saved food"
                      style={styles.iconActionBtn}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={COLORS.textMuted}
                      />
                    </Pressable>
                  </View>
                }
              />
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="bookmark-outline"
              title={query ? 'No matching foods' : 'No saved foods yet'}
              message={
                query
                  ? 'Try a different keyword or clear the search.'
                  : 'Scan a product or meal and tap "Save Food" to keep it handy here.'
              }
              actionLabel={query ? 'Clear Search' : 'Scan Food'}
              onAction={() => (query ? setQuery('') : router.push('/scan'))}
            />
          }
        />
      )}

      <ConfirmModal
        visible={Boolean(removeTarget)}
        title="Remove saved food?"
        message={`Remove "${removeTarget?.name || 'this item'}" from your saved foods?`}
        confirmLabel="Remove"
        destructive
        icon="bookmark-outline"
        loading={removing}
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />

      <AddToMealModal
        visible={Boolean(mealTarget)}
        onClose={() => setMealTarget(null)}
        onSubmit={handleAddToMeal}
        initialName={mealTarget?.name || 'My Meal'}
        initialNutrition={
          mealTarget && hasKnownNutrition(mealTarget.nutrition, mealTarget.source)
            ? mealTarget.nutrition
            : null
        }
        nutritionKnown={
          mealTarget
            ? hasKnownNutrition(mealTarget.nutrition, mealTarget.source)
            : true
        }
        recognitionMethod={mealTarget?.source === 'ai' ? 'ai' : 'manual'}
        image={mealTarget?.image || null}
        loading={addingMeal}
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
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  countBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  recipeNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 12,
    padding: 11,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
  },
  recipeNoticeText: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 11,
    lineHeight: 16,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 18,
    marginBottom: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44,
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
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  pad: {
    padding: 18,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
