import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useAuth } from '../context/AuthContext';
import {
  createMeal,
  deleteMeal,
  getUserMeals,
  updateMeal,
} from '../services/mealService';
import ScreenHeader from '../components/ScreenHeader';
import FoodListItem from '../components/FoodListItem';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import LoadingState from '../components/LoadingState';
import ConfirmModal from '../components/ConfirmModal';
import Button from '../components/Button';
import InputField from '../components/InputField';
import { COLORS, MEAL_TYPES, RADIUS, SHADOWS } from '../constants/theme';
import {
  formatCalories,
  formatGrams,
  formatHistoryDate,
  getMealTypeLabel,
  isSameDay,
  sanitizeNutritionObject,
  sumNutritionFromMeals,
} from '../utils/format';

export default function MealsScreen() {
  const { token, logout, handleUnauthorized, triggerDashboardRefresh } = useAuth();
  const [meals, setMeals] = useState([]);
  const [selectedType, setSelectedType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    mealType: 'lunch',
    calories: '',
    protein: '',
    carbohydrates: '',
    fat: '',
  });
  const [formError, setFormError] = useState('');

  const loadMeals = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const res = await getUserMeals(token);
        setMeals(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        if (err?.status === 401) {
          await logout();
          router.replace('/(auth)/login');
          return;
        }
        setError(err?.message || 'Unable to load your meals.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, logout]
  );

  useFocusEffect(
    useCallback(() => {
      loadMeals(false);
    }, [loadMeals])
  );

  const todayTotals = useMemo(
    () => sumNutritionFromMeals(meals.filter((m) => isSameDay(m.createdAt))),
    [meals]
  );

  const filteredMeals = useMemo(() => {
    if (selectedType === 'all') return meals;
    return meals.filter((m) => m.mealType === selectedType);
  }, [meals, selectedType]);

  const handleOpenMeal = (meal) => {
    const payload = {
      kind: 'meal',
      id: meal._id,
      name: meal.name,
      mealType: meal.mealType,
      image: meal.image || null,
      source: meal.recognitionMethod === 'ai' ? 'ai' : 'manual',
      nutrition: meal.totalNutrition || {},
      items: meal.items || [],
      createdAt: meal.createdAt,
    };
    router.push({
      pathname: '/nutrition-details',
      params: { payload: JSON.stringify(payload) },
    });
  };

  const openCreateModal = () => {
    setEditingMeal(null);
    setForm({
      name: '',
      mealType: 'lunch',
      calories: '',
      protein: '',
      carbohydrates: '',
      fat: '',
    });
    setFormError('');
    setCreateOpen(true);
  };

  const openEditModal = (meal) => {
    const n = meal?.totalNutrition || {};
    setEditingMeal(meal);
    setForm({
      name: meal.name || '',
      mealType: meal.mealType || 'lunch',
      calories: n.calories !== undefined ? String(n.calories) : '',
      protein: n.protein !== undefined ? String(n.protein) : '',
      carbohydrates:
        n.carbohydrates !== undefined ? String(n.carbohydrates) : '',
      fat: n.fat !== undefined ? String(n.fat) : '',
    });
    setFormError('');
    setCreateOpen(true);
  };

  const handleSaveMeal = async () => {
    const trimmed = form.name.trim();
    if (!trimmed) {
      setFormError('Please enter a meal name.');
      return;
    }

    const nutrition = sanitizeNutritionObject({
      calories: Number(form.calories) || 0,
      protein: Number(form.protein) || 0,
      carbohydrates: Number(form.carbohydrates) || 0,
      fat: Number(form.fat) || 0,
    });

    setCreating(true);
    setFormError('');
    try {
      if (editingMeal) {
        const res = await updateMeal(token, editingMeal._id, {
          name: trimmed,
          mealType: form.mealType,
          totalNutrition: {
            ...(editingMeal.totalNutrition || {}),
            ...nutrition,
          },
        });
        const updated = res?.data;
        if (updated) {
          setMeals((prev) =>
            prev.map((m) => (m._id === editingMeal._id ? updated : m))
          );
        } else {
          loadMeals(false);
        }
      } else {
        const res = await createMeal(token, {
          name: trimmed,
          mealType: form.mealType,
          recognitionMethod: 'manual',
          items: [
            {
              name: trimmed,
              servingSize: { value: 1, unit: 'serving' },
              nutrition,
            },
          ],
          totalNutrition: nutrition,
        });

        const created = res?.data;
        if (created) {
          setMeals((prev) => [created, ...prev]);
        } else {
          loadMeals(false);
        }
      }

      triggerDashboardRefresh();
      setCreateOpen(false);
      setEditingMeal(null);
      setForm({
        name: '',
        mealType: 'lunch',
        calories: '',
        protein: '',
        carbohydrates: '',
        fat: '',
      });
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      setFormError(err?.message || 'Unable to save meal.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMeal(token, deleteTarget._id);
      setMeals((prev) => prev.filter((m) => m._id !== deleteTarget._id));
      triggerDashboardRefresh();
      setDeleteTarget(null);
    } catch (err) {
      Alert.alert('Error', err?.message || 'Unable to delete meal.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title="My Meals"
        rightAction={
          <Pressable
            onPress={openCreateModal}
            hitSlop={10}
            accessibilityLabel="Add manual meal"
            style={styles.addBtn}
          >
            <Ionicons name="add" size={22} color={COLORS.white} />
          </Pressable>
        }
      />

      {/* Today Totals Banner */}
      <View style={styles.summaryWrap}>
        <View style={styles.summaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryVal}>
              {formatCalories(todayTotals.calories)}
            </Text>
            <Text style={styles.summaryKey}>Today</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryVal, { color: COLORS.protein }]}>
              {formatGrams(todayTotals.protein, 0)}
            </Text>
            <Text style={styles.summaryKey}>Protein</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryVal, { color: COLORS.carbs }]}>
              {formatGrams(todayTotals.carbohydrates, 0)}
            </Text>
            <Text style={styles.summaryKey}>Carbs</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryCol}>
            <Text style={[styles.summaryVal, { color: COLORS.fat }]}>
              {formatGrams(todayTotals.fat, 0)}
            </Text>
            <Text style={styles.summaryKey}>Fat</Text>
          </View>
        </View>
      </View>

      {/* Meal Type Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterContent}
      >
        <Pressable
          onPress={() => setSelectedType('all')}
          style={[
            styles.filterChip,
            selectedType === 'all' && styles.filterChipActive,
          ]}
        >
          <Text
            style={[
              styles.filterText,
              selectedType === 'all' && styles.filterTextActive,
            ]}
          >
            All
          </Text>
        </Pressable>

        {MEAL_TYPES.map((t) => {
          const active = selectedType === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => setSelectedType(t.key)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading && !refreshing ? (
        <LoadingState message="Loading meals..." fullscreen />
      ) : error && meals.length === 0 ? (
        <View style={styles.pad}>
          <ErrorState message={error} onRetry={() => loadMeals(false)} />
        </View>
      ) : (
        <FlatList
          data={filteredMeals}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadMeals(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          renderItem={({ item }) => (
            <FoodListItem
              title={item.name}
              calories={item.totalNutrition?.calories}
              meta={`${getMealTypeLabel(item.mealType)} · ${formatHistoryDate(item.createdAt)}`}
              image={item.image}
              icon="restaurant-outline"
              badgeText={
                item.items?.length > 1 ? `${item.items.length} items` : undefined
              }
              onPress={() => handleOpenMeal(item)}
              rightContent={
                <View style={styles.rowActions}>
                  <Pressable
                    onPress={() => openEditModal(item)}
                    hitSlop={8}
                    accessibilityLabel="Edit meal"
                    style={styles.iconActionBtn}
                  >
                    <Ionicons
                      name="create-outline"
                      size={18}
                      color={COLORS.primaryDark}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleteTarget(item)}
                    hitSlop={8}
                    accessibilityLabel="Delete meal"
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
          )}
          ListEmptyComponent={
            <EmptyState
              icon="restaurant-outline"
              title="No meals logged yet"
              message="Log a meal manually with the + button above, or scan your plate with FoodScan."
              actionLabel="Log a Meal"
              onAction={openCreateModal}
            />
          }
        />
      )}

      {/* Manual Create Meal Modal */}
      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => !creating && setCreateOpen(false)}
          >
            <Pressable
              style={styles.sheet}
              onPress={(e) => e.stopPropagation()}
            >
              <View style={styles.handle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingMeal ? 'Edit Meal' : 'Log Manual Meal'}
                </Text>
                <Pressable onPress={() => setCreateOpen(false)} hitSlop={10}>
                  <Ionicons name="close" size={24} color={COLORS.textMuted} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <InputField
                  label="Meal Name"
                  value={form.name}
                  onChangeText={(text) => {
                    setForm((p) => ({ ...p, name: text }));
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g., Grilled Chicken Salad"
                  icon="restaurant-outline"
                  error={formError}
                />

                <Text style={styles.label}>Meal Type</Text>
                <View style={styles.typeWrap}>
                  {MEAL_TYPES.map((type) => {
                    const active = form.mealType === type.key;
                    return (
                      <Pressable
                        key={type.key}
                        onPress={() =>
                          setForm((p) => ({ ...p, mealType: type.key }))
                        }
                        style={[
                          styles.typePill,
                          active && styles.typePillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.typePillText,
                            active && styles.typePillTextActive,
                          ]}
                        >
                          {type.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.macroInputsRow}>
                  <View style={styles.half}>
                    <InputField
                      label="Calories (kcal)"
                      value={form.calories}
                      onChangeText={(v) => setForm((p) => ({ ...p, calories: v }))}
                      placeholder="420"
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={styles.half}>
                    <InputField
                      label="Protein (g)"
                      value={form.protein}
                      onChangeText={(v) => setForm((p) => ({ ...p, protein: v }))}
                      placeholder="32"
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>

                <View style={styles.macroInputsRow}>
                  <View style={styles.half}>
                    <InputField
                      label="Carbs (g)"
                      value={form.carbohydrates}
                      onChangeText={(v) =>
                        setForm((p) => ({ ...p, carbohydrates: v }))
                      }
                      placeholder="40"
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={styles.half}>
                    <InputField
                      label="Fat (g)"
                      value={form.fat}
                      onChangeText={(v) => setForm((p) => ({ ...p, fat: v }))}
                      placeholder="14"
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>

                <Button
                  title={editingMeal ? 'Update Meal' : 'Save Meal'}
                  icon="checkmark-circle-outline"
                  loading={creating}
                  onPress={handleSaveMeal}
                  style={styles.saveBtn}
                />
              </ScrollView>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete meal?"
        message={`Delete "${deleteTarget?.name || 'this meal'}" from your meal log?`}
        confirmLabel="Delete"
        destructive
        icon="trash-outline"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryWrap: {
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  summaryVal: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  summaryKey: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  divider: {
    width: 1,
    height: 26,
    backgroundColor: COLORS.borderLight,
  },
  filterScroll: {
    flexGrow: 0,
    marginTop: 12,
  },
  filterContent: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  pad: {
    padding: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 32 : 22,
    maxHeight: '88%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  typeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  typePill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  typePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  typePillTextActive: {
    color: COLORS.white,
  },
  macroInputsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  saveBtn: {
    marginTop: 6,
    marginBottom: 8,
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
