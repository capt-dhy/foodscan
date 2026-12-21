import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
import { calculateNutrition } from '../services/nutritionService';
import { saveFoodItem } from '../services/savedFoodService';
import { createMeal } from '../services/mealService';
import ScreenHeader from '../components/ScreenHeader';
import NutritionBadge from '../components/NutritionBadge';
import Button from '../components/Button';
import AddToMealModal from '../components/AddToMealModal';
import EmptyState from '../components/EmptyState';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import {
  formatCalories,
  formatGrams,
  formatMilligrams,
  getMealTypeLabel,
  hasKnownNutrition,
  isValidRemoteImage,
  sanitizeNutritionObject,
} from '../utils/format';

export default function NutritionDetailsScreen() {
  const { token, triggerDashboardRefresh, handleUnauthorized } = useAuth();
  const params = useLocalSearchParams();

  const item = useMemo(() => {
    try {
      return params.payload ? JSON.parse(String(params.payload)) : null;
    } catch {
      return null;
    }
  }, [params.payload]);

  const nutritionKnown = useMemo(() => {
    if (!item) return false;
    if (item.nutritionKnown !== undefined) return Boolean(item.nutritionKnown);
    return hasKnownNutrition(item.nutrition, item.source || 'manual');
  }, [item]);

  const baseNutrition = useMemo(
    () => (nutritionKnown ? sanitizeNutritionObject(item?.nutrition || {}) : null),
    [item, nutritionKnown]
  );

  const [servingGrams, setServingGrams] = useState('100');
  const [displayedNutrition, setDisplayedNutrition] = useState(baseNutrition);
  const [calculating, setCalculating] = useState(false);
  const [savingFood, setSavingFood] = useState(false);
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [loggingMeal, setLoggingMeal] = useState(false);

  if (!item) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Nutrition Details" />
        <View style={styles.pad}>
          <EmptyState
            icon="nutrition-outline"
            title="Item unavailable"
            message="Please select a food or meal from your history or scan again."
            actionLabel="Go Home"
            onAction={() => router.replace('/(tabs)/home')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isPer100g = item.nutritionBasis === 'per_100g';

  const handleRecalculate = async () => {
    const size = Number(servingGrams);
    if (!Number.isFinite(size) || size <= 0) {
      Alert.alert('Invalid serving', 'Please enter a serving size greater than 0.');
      return;
    }

    setCalculating(true);
    try {
      const response = await calculateNutrition(token, [
        {
          servingSize: size,
          referenceSize: 100,
          nutrition: baseNutrition,
        },
      ]);
      const totals = response?.data?.totalNutrition;
      if (totals) {
        setDisplayedNutrition(sanitizeNutritionObject(totals));
      }
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert(
        'Calculation error',
        err?.message || 'Unable to recalculate nutrition.'
      );
    } finally {
      setCalculating(false);
    }
  };

  const handleSaveFood = async () => {
    if (!token) return;
    setSavingFood(true);
    try {
      const payload = {
        foodType: item.barcode ? 'product' : item.kind === 'meal' ? 'meal' : 'food',
        name: item.name || 'Saved Food',
        brand: item.brand || null,
        image:
          isValidRemoteImage(item.image) && item.image.startsWith('http')
            ? item.image
            : null,
        barcode: item.barcode || null,
        source: item.source || 'manual',
      };

      if (nutritionKnown) {
        // Keep Open Food Facts saved foods on a per-100g basis
        const nutritionToSave = isPer100g ? baseNutrition : displayedNutrition;
        if (nutritionToSave) {
          payload.nutrition = nutritionToSave;
        }
      }

      await saveFoodItem(token, payload);
      Alert.alert('Saved', `"${item.name}" has been added to Saved Foods.`);
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert('Error', err?.message || 'Unable to save food.');
    } finally {
      setSavingFood(false);
    }
  };

  const handleAddToMeal = async (payload) => {
    setLoggingMeal(true);
    try {
      await createMeal(token, payload);
      triggerDashboardRefresh();
      setMealModalOpen(false);
      Alert.alert('Meal Logged', `"${payload.name}" was logged.`);
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert('Error', err?.message || 'Unable to log meal.');
    } finally {
      setLoggingMeal(false);
    }
  };

  const n = nutritionKnown ? displayedNutrition : null;
  const nutrientRows = [
    { label: 'Calories', value: formatCalories(n?.calories), bold: true },
    { label: 'Protein', value: formatGrams(n?.protein), color: COLORS.protein },
    { label: 'Carbohydrates', value: formatGrams(n?.carbohydrates), color: COLORS.carbs },
    { label: 'Sugar', value: formatGrams(n?.sugar), indent: true },
    { label: 'Fiber', value: formatGrams(n?.fiber), indent: true },
    { label: 'Fat', value: formatGrams(n?.fat), color: COLORS.fat },
    { label: 'Sodium', value: formatMilligrams(n?.sodium) },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="Nutrition Details" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          {isValidRemoteImage(item.image) ? (
            <Image source={{ uri: item.image }} style={styles.heroImg} />
          ) : (
            <View style={styles.heroImgFallback}>
              <Ionicons
                name={item.kind === 'meal' ? 'restaurant-outline' : 'nutrition-outline'}
                size={40}
                color={COLORS.primary}
              />
            </View>
          )}

          <View style={styles.heroInfo}>
            <Text style={styles.name}>{item.name || 'Food Item'}</Text>
            {item.brand ? <Text style={styles.brand}>{item.brand}</Text> : null}
            {item.mealType ? (
              <Text style={styles.brand}>{getMealTypeLabel(item.mealType)}</Text>
            ) : null}
            <View style={styles.badgeMargin}>
              <NutritionBadge source={item.source || 'manual'} />
            </View>
          </View>
        </View>

        {/* Serving calculator (backend POST /nutrition/calculate) */}
        {isPer100g && nutritionKnown ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Adjust Serving Size</Text>
            <Text style={styles.cardSub}>
              Database values start at 100g. Enter your portion to recalculate.
            </Text>
            <View style={styles.calcRow}>
              <TextInput
                value={servingGrams}
                onChangeText={setServingGrams}
                keyboardType="decimal-pad"
                style={styles.gramsInput}
                placeholder="100"
                placeholderTextColor={COLORS.textSubtle}
              />
              <Text style={styles.gramsUnit}>g</Text>
              <Button
                title="Calculate"
                size="md"
                loading={calculating}
                fullWidth={false}
                onPress={handleRecalculate}
                style={styles.calcBtn}
              />
            </View>
          </View>
        ) : null}

        {/* Full Nutrition Table */}
        <View style={styles.card}>
          <View style={styles.tableHeader}>
            <Text style={styles.cardTitle}>Nutrition Facts</Text>
            <Text style={styles.basisText}>
              {!nutritionKnown
                ? 'Nutrition unavailable'
                : isPer100g
                  ? `Per ${servingGrams || 100}g`
                  : 'Per logged serving'}
            </Text>
          </View>

          {nutrientRows.map((row, idx) => (
            <View
              key={row.label}
              style={[
                styles.nutrientRow,
                idx < nutrientRows.length - 1 && styles.rowBorder,
              ]}
            >
              <View style={styles.nutrientLabelWrap}>
                {row.color ? (
                  <View style={[styles.colorDot, { backgroundColor: row.color }]} />
                ) : null}
                <Text
                  style={[
                    styles.nutrientLabel,
                    row.bold && styles.nutrientBold,
                    row.indent && styles.nutrientIndent,
                  ]}
                >
                  {row.label}
                </Text>
              </View>
              <Text
                style={[styles.nutrientValue, row.bold && styles.nutrientBold]}
              >
                {row.value}
              </Text>
            </View>
          ))}
        </View>

        {item.source === 'ai' ? (
          <View style={styles.disclaimer}>
            <Ionicons name="sparkles" size={16} color={COLORS.warning} />
            <Text style={styles.disclaimerText}>
              Nutrition for AI-recognized items may be estimated or user-entered.
              Always verify exact values from product labels when precision matters.
            </Text>
          </View>
        ) : null}

        {/* Meal Items */}
        {Array.isArray(item.items) && item.items.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Meal Items ({item.items.length})</Text>
            {item.items.map((sub, i) => (
              <View
                key={`${sub.name}-${i}`}
                style={[
                  styles.nutrientRow,
                  i < item.items.length - 1 && styles.rowBorder,
                ]}
              >
                <View>
                  <Text style={styles.nutrientLabel}>{sub.name}</Text>
                  <Text style={styles.subItemMeta}>
                    {sub.servingSize?.value ?? sub.estimatedServingSize?.value ?? 1}{' '}
                    {sub.servingSize?.unit ?? sub.estimatedServingSize?.unit ?? 'serving'}
                  </Text>
                </View>
                {sub.nutrition?.calories !== undefined ? (
                  <Text style={styles.nutrientValue}>
                    {formatCalories(sub.nutrition.calories)}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {/* Ingredients / Allergens */}
        {Array.isArray(item.ingredients) && item.ingredients.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Ingredients</Text>
            <View style={styles.chipsWrap}>
              {item.ingredients.map((ing, i) => (
                <View key={`${ing}-${i}`} style={styles.chip}>
                  <Text style={styles.chipText}>{ing}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {item.allergens ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Allergens</Text>
            <Text style={styles.bodyText}>{item.allergens}</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          {item.kind !== 'saved' ? (
            <Button
              title="Save Food"
              variant="outline"
              icon="bookmark-outline"
              loading={savingFood}
              onPress={handleSaveFood}
            />
          ) : null}
          <Button
            title="Add to Meal"
            icon="restaurant-outline"
            onPress={() => {
              if (!nutritionKnown) {
                Alert.alert(
                  'Nutrition Unavailable',
                  'This item does not have nutrition data yet. Scan a barcode or log a manual meal with nutrition values instead.'
                );
                return;
              }
              setMealModalOpen(true);
            }}
          />
        </View>
      </ScrollView>

      <AddToMealModal
        visible={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        onSubmit={handleAddToMeal}
        initialName={item.name || 'My Meal'}
        initialNutrition={displayedNutrition}
        nutritionKnown={nutritionKnown}
        recognitionMethod={item.source === 'ai' ? 'ai' : 'manual'}
        image={isValidRemoteImage(item.image) && item.image.startsWith('http') ? item.image : null}
        loading={loggingMeal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  pad: {
    padding: 18,
  },
  content: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    paddingBottom: 34,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  heroImg: {
    width: 78,
    height: 78,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
    marginRight: 14,
  },
  heroImgFallback: {
    width: 78,
    height: 78,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  heroInfo: {
    flex: 1,
  },
  name: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  brand: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  badgeMargin: {
    marginTop: 8,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
    marginBottom: 12,
  },
  calcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gramsInput: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.md,
    borderWidth: 1.2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceInput,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  gramsUnit: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginRight: 4,
  },
  calcBtn: {
    paddingHorizontal: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  basisText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  nutrientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  nutrientLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  nutrientLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  nutrientIndent: {
    paddingLeft: 16,
    color: COLORS.textMuted,
    fontSize: 13,
  },
  nutrientBold: {
    fontWeight: '800',
    color: COLORS.text,
    fontSize: 15,
  },
  nutrientValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  subItemMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  disclaimer: {
    marginTop: 12,
    flexDirection: 'row',
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  disclaimerText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  chip: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  bodyText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 19,
  },
  actions: {
    marginTop: 18,
    gap: 10,
  },
});
