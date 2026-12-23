import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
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
  formatConfidence,
  formatGrams,
  hasKnownNutrition,
  isValidRemoteImage,
  parseManualNutrition,
  sanitizeNutritionObject,
} from '../utils/format';

export default function RecognitionResultScreen() {
  const { token, triggerDashboardRefresh, handleUnauthorized } = useAuth();
  const params = useLocalSearchParams();

  const parsed = useMemo(() => {
    try {
      return params.result ? JSON.parse(String(params.result)) : null;
    } catch {
      return null;
    }
  }, [params.result]);

  const [savingFood, setSavingFood] = useState(false);
  const [savedDone, setSavedDone] = useState(false);
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [addingMeal, setAddingMeal] = useState(false);
  const [showEstimateInputs, setShowEstimateInputs] = useState(false);
  const [manualNutrition, setManualNutrition] = useState({
    calories: '',
    protein: '',
    carbohydrates: '',
    fat: '',
  });

  if (!parsed || !parsed.data) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScreenHeader title="Scan Result" />
        <View style={styles.pad}>
          <EmptyState
            icon="alert-circle-outline"
            title="No scan data found"
            message="Please scan a food or barcode to view recognition results."
            actionLabel="Scan Food"
            onAction={() => router.replace('/scan')}
          />
        </View>
      </SafeAreaView>
    );
  }

  const { kind, source, imageUri, data } = parsed;
  const isBarcode = kind === 'barcode';
  const isMeal = kind === 'ai_meal';

  const title = isMeal ? data.mealName : data.name || 'Food Detected';
  const subtitle = isBarcode
    ? [data.brand, data.barcode ? `Barcode ${data.barcode}` : null]
        .filter(Boolean)
        .join(' · ')
    : data.category || data.mealType || 'Food Item';

  const description = isBarcode
    ? data.categories || 'Packaged food product from Open Food Facts.'
    : data.description || '';

  const confidencePct = !isBarcode ? formatConfidence(data.confidence) : null;

  const servingLabel = (() => {
    if (isBarcode) return 'Per 100g (verified database basis)';
    const est = data.estimatedServingSize;
    if (est?.value && est?.unit) return `Est. ${est.value} ${est.unit}`;
    return 'Serving size not estimated';
  })();

  const ingredientsList = (() => {
    if (isBarcode) {
      return typeof data.ingredients === 'string' && data.ingredients.trim()
        ? data.ingredients
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
    }
    if (Array.isArray(data.ingredients)) return data.ingredients;
    return [];
  })();

  const parsedManualNutrition = parseManualNutrition(manualNutrition);
  const matchedServerNutrition = isMeal
    ? data.totalNutrition
    : data.nutrition;
  const serverNutritionKnown = isBarcode
    ? hasKnownNutrition(data.nutrition, 'open_food_facts')
    : hasKnownNutrition(matchedServerNutrition, 'open_food_facts');
  const nutritionKnown = isBarcode
    ? serverNutritionKnown
    : Boolean(parsedManualNutrition || serverNutritionKnown);

  const activeNutrition = isBarcode
    ? serverNutritionKnown
      ? sanitizeNutritionObject(data.nutrition)
      : null
    : parsedManualNutrition ||
      (serverNutritionKnown ? sanitizeNutritionObject(matchedServerNutrition) : null);

  const remoteImageUrl =
    isValidRemoteImage(data.imageUrl || data.image || imageUri) &&
    String(data.imageUrl || data.image || imageUri).startsWith('http')
      ? data.imageUrl || data.image || imageUri
      : null;

  const handleSaveFood = async () => {
    if (!token || savingFood || savedDone) return;
    setSavingFood(true);
    try {
      const payload = {
        foodType: isBarcode ? 'product' : isMeal ? 'meal' : 'food',
        name: title,
        brand: isBarcode ? data.brand || null : null,
        image: remoteImageUrl,
        barcode: isBarcode ? data.barcode || null : null,
        source: isBarcode ? 'open_food_facts' : 'ai',
      };
      if (nutritionKnown && activeNutrition) {
        payload.nutrition = sanitizeNutritionObject(activeNutrition);
      }

      await saveFoodItem(token, payload);
      setSavedDone(true);
      Alert.alert('Saved!', `"${title}" was added to your Saved Foods.`);
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert(
        'Could not save',
        err?.message || 'Unable to save this food right now.'
      );
    } finally {
      setSavingFood(false);
    }
  };

  const handleLogMeal = async (payload) => {
    setAddingMeal(true);
    try {
      await createMeal(token, payload);
      triggerDashboardRefresh();
      setMealModalOpen(false);
      Alert.alert('Meal Logged', `"${payload.name}" was added to your daily log.`, [
        { text: 'Stay Here', style: 'cancel' },
        { text: 'View Dashboard', onPress: () => router.replace('/(tabs)/home') },
      ]);
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert('Error', err?.message || 'Unable to log meal.');
    } finally {
      setAddingMeal(false);
    }
  };

  const openDetails = () => {
    const payload = {
      kind: isBarcode ? 'barcode' : isMeal ? 'meal' : 'food',
      name: title,
      brand: isBarcode ? data.brand || null : null,
      description,
      barcode: isBarcode ? data.barcode || null : null,
      image: imageUri || data.image || null,
      source: isBarcode ? 'open_food_facts' : 'ai',
      ingredients: ingredientsList,
      allergens: isBarcode ? data.allergens || null : null,
      nutrition: activeNutrition,
      nutritionKnown,
      nutritionBasis: isBarcode ? 'per_100g' : 'estimated_entry',
      items: isMeal ? data.items || [] : [],
      recognitionNotes: data.recognitionNotes || null,
    };

    router.push({
      pathname: '/nutrition-details',
      params: { payload: JSON.stringify(payload) },
    });
  };

  const modalItems = isMeal && Array.isArray(data.items)
    ? data.items.map((item) => ({
        name: item.name,
        servingSize: {
          value: item.estimatedServingSize?.value || 1,
          unit: item.estimatedServingSize?.unit || 'serving',
        },
        ...(item.nutrition ? { nutrition: sanitizeNutritionObject(item.nutrition) } : {}),
      }))
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader
        title={isBarcode ? 'Product Found' : isMeal ? 'Meal Detected' : 'Food Detected'}
        rightAction={
          <Pressable
            onPress={() => router.push('/feedback')}
            hitSlop={10}
            accessibilityLabel="Report recognition issue"
          >
            <Ionicons name="flag-outline" size={20} color={COLORS.textMuted} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Hero */}
        <View style={styles.heroCenter}>
          <View style={styles.checkBadge}>
            <Ionicons name="checkmark" size={22} color={COLORS.white} />
          </View>
          <Text style={styles.detectedLabel}>
            {isBarcode
              ? 'Barcode Matched'
              : isMeal
                ? 'Meal Recognized'
                : 'Food Detected'}
          </Text>

          {isValidRemoteImage(imageUri || data.image) ? (
            <Image
              source={{ uri: imageUri || data.image }}
              style={styles.foodImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.foodImagePlaceholder}>
              <Ionicons
                name={isBarcode ? 'barcode-outline' : 'nutrition-outline'}
                size={54}
                color={COLORS.primary}
              />
            </View>
          )}

          <Text style={styles.foodName}>{title}</Text>
          {subtitle ? <Text style={styles.foodSubtitle}>{subtitle}</Text> : null}

          <View style={styles.badgeWrap}>
            <NutritionBadge source={source} />
          </View>
        </View>

        {/* Confidence & Serving */}
        <View style={styles.infoCard}>
          <View style={styles.metaRow}>
            <Ionicons name="scale-outline" size={17} color={COLORS.primaryDark} />
            <Text style={styles.metaText}>{servingLabel}</Text>
          </View>

          {confidencePct !== null ? (
            <View style={styles.confBlock}>
              <View style={styles.confHeader}>
                <Text style={styles.confLabel}>Recognition Confidence</Text>
                <Text style={styles.confPct}>{confidencePct}%</Text>
              </View>
              <View style={styles.confTrack}>
                <View
                  style={[
                    styles.confFill,
                    {
                      width: `${confidencePct}%`,
                      backgroundColor:
                        confidencePct >= 75
                          ? COLORS.primary
                          : confidencePct >= 45
                            ? COLORS.fat
                            : COLORS.error,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}

          {description ? (
            <Text style={styles.description}>{description}</Text>
          ) : null}

          {data.recognitionNotes ? (
            <View style={styles.noteBox}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={COLORS.info}
              />
              <Text style={styles.noteText}>{data.recognitionNotes}</Text>
            </View>
          ) : null}
        </View>

        {/* Meal components (for AI Meal Recognition) */}
        {isMeal && Array.isArray(data.items) && data.items.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Detected Components ({data.items.length})
            </Text>
            {data.items.map((item, idx) => (
              <View
                key={`${item.name}-${idx}`}
                style={[
                  styles.mealItemRow,
                  idx < data.items.length - 1 && styles.mealItemBorder,
                ]}
              >
                <View style={styles.mealItemDot} />
                <View style={styles.mealItemInfo}>
                  <Text style={styles.mealItemName}>{item.name}</Text>
                  <Text style={styles.mealItemMeta}>
                    {item.estimatedServingSize?.value
                      ? `Est. ${item.estimatedServingSize.value} ${item.estimatedServingSize.unit}`
                      : 'Serving unknown'}
                    {formatConfidence(item.confidence) !== null
                      ? ` · ${formatConfidence(item.confidence)}% conf.`
                      : ''}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Nutrition Facts */}
        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.cardTitle}>
              {isBarcode ? 'Nutrition Facts (per 100g)' : 'Nutrition Estimate'}
            </Text>
            <NutritionBadge source={source} compact />
          </View>

          {!isBarcode ? (
            <View style={styles.aiDisclaimer}>
              <Ionicons
                name={serverNutritionKnown ? 'shield-checkmark' : 'sparkles'}
                size={16}
                color={serverNutritionKnown ? COLORS.primaryDark : COLORS.warning}
              />
              <Text style={styles.aiDisclaimerText}>
                {serverNutritionKnown
                  ? `Nutrition matched from Open Food Facts${
                      data.matchedProduct?.name
                        ? ` (${data.matchedProduct.name})`
                        : ''
                    }${
                      data.nutritionBasis === 'per_100g'
                        ? ' · per 100g'
                        : ' · scaled to estimated serving'
                    }. You can adjust values below if needed.`
                  : 'Our AI identifies foods without fabricating exact nutrition. You can enter estimates below or scan a product barcode for verified database values.'}
              </Text>
            </View>
          ) : null}

          {isBarcode || showEstimateInputs || nutritionKnown ? (
            <View style={styles.nutritionGrid}>
              <View style={styles.calorieBox}>
                <Text style={styles.calLabel}>Calories</Text>
                <Text style={styles.calValue}>
                  {formatCalories(activeNutrition?.calories)}
                </Text>
              </View>
              <View style={styles.macroList}>
                <View style={styles.macroLine}>
                  <Text style={styles.macroName}>Protein</Text>
                  <Text style={styles.macroVal}>
                    {formatGrams(activeNutrition?.protein)}
                  </Text>
                </View>
                <View style={styles.macroLine}>
                  <Text style={styles.macroName}>Carbs</Text>
                  <Text style={styles.macroVal}>
                    {formatGrams(activeNutrition?.carbohydrates)}
                  </Text>
                </View>
                <View style={styles.macroLine}>
                  <Text style={styles.macroName}>Fat</Text>
                  <Text style={styles.macroVal}>
                    {formatGrams(activeNutrition?.fat)}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <Text style={styles.unavailableText}>
              Nutrition unavailable — enter your own estimate below or scan a barcode.
            </Text>
          )}

          {!isBarcode ? (
            <View style={styles.aiActions}>
              <Pressable
                onPress={() => setShowEstimateInputs((prev) => !prev)}
                style={styles.inlineLinkBtn}
              >
                <Ionicons
                  name={showEstimateInputs ? 'chevron-up' : 'create-outline'}
                  size={16}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.inlineLinkText}>
                  {showEstimateInputs
                    ? 'Hide nutrition inputs'
                    : 'Enter estimated nutrition'}
                </Text>
              </Pressable>

              {showEstimateInputs ? (
                <View style={styles.estInputsGrid}>
                  {[
                    { key: 'calories', label: 'Calories (kcal)' },
                    { key: 'protein', label: 'Protein (g)' },
                    { key: 'carbohydrates', label: 'Carbs (g)' },
                    { key: 'fat', label: 'Fat (g)' },
                  ].map((field) => (
                    <View key={field.key} style={styles.estInputCell}>
                      <Text style={styles.estLabel}>{field.label}</Text>
                      <TextInput
                        value={manualNutrition[field.key]}
                        onChangeText={(val) =>
                          setManualNutrition((prev) => ({
                            ...prev,
                            [field.key]: val,
                          }))
                        }
                        keyboardType="decimal-pad"
                        placeholder="0"
                        placeholderTextColor={COLORS.textSubtle}
                        style={styles.estInput}
                      />
                    </View>
                  ))}
                </View>
              ) : null}

              <Pressable
                onPress={() => router.push('/barcode-scan')}
                style={styles.barcodeSwitch}
              >
                <Ionicons
                  name="barcode-outline"
                  size={16}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.inlineLinkText}>
                  Scan product barcode for verified data
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Ingredients */}
        {ingredientsList.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isBarcode ? 'Ingredients' : 'Visible Ingredients'}
            </Text>
            <View style={styles.chipsWrap}>
              {ingredientsList.slice(0, 18).map((ing, i) => (
                <View key={`${ing}-${i}`} style={styles.chip}>
                  <Text style={styles.chipText}>{ing}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Action Buttons */}
        <View style={styles.actionsWrap}>
          <Button
            title={savedDone ? 'Saved to Foods' : 'Save Food'}
            variant="outline"
            icon={savedDone ? 'bookmark' : 'bookmark-outline'}
            loading={savingFood}
            disabled={savedDone}
            onPress={handleSaveFood}
          />

          <Button
            title="Add to Meal"
            icon="restaurant-outline"
            onPress={() => {
              if (!nutritionKnown) {
                setShowEstimateInputs(true);
                Alert.alert(
                  'Nutrition Required',
                  'AI recognition does not provide nutrition values. Please enter estimated nutrition (or 0 if zero-calorie) before logging this meal.'
                );
                return;
              }
              setMealModalOpen(true);
            }}
            style={styles.addMealBtn}
          />

          <Pressable onPress={openDetails} style={styles.detailsLink}>
            <Text style={styles.detailsLinkText}>View Details</Text>
            <Ionicons
              name="arrow-forward"
              size={15}
              color={COLORS.primaryDark}
            />
          </Pressable>
        </View>
      </ScrollView>

      <AddToMealModal
        visible={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        onSubmit={handleLogMeal}
        initialName={title}
        initialItems={modalItems}
        initialMealType={isMeal ? data.mealType || 'lunch' : 'lunch'}
        initialNutrition={
          activeNutrition ? sanitizeNutritionObject(activeNutrition) : null
        }
        nutritionKnown={nutritionKnown}
        recognitionMethod={isBarcode ? 'manual' : 'ai'}
        image={remoteImageUrl}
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
  pad: {
    padding: 18,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 34,
  },
  heroCenter: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  checkBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    ...SHADOWS.card,
  },
  detectedLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginBottom: 14,
  },
  foodImage: {
    width: 170,
    height: 170,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.surfaceMuted,
    marginBottom: 14,
    ...SHADOWS.card,
  },
  foodImagePlaceholder: {
    width: 150,
    height: 150,
    borderRadius: RADIUS.xl,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  foodName: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  foodSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  badgeWrap: {
    marginTop: 10,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginLeft: 8,
  },
  confBlock: {
    marginTop: 14,
  },
  confHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  confLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  confPct: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.text,
  },
  confTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  confFill: {
    height: '100%',
    borderRadius: 3,
  },
  description: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginTop: 12,
  },
  noteBox: {
    marginTop: 12,
    flexDirection: 'row',
    backgroundColor: COLORS.infoSoft,
    borderRadius: RADIUS.sm,
    padding: 10,
    alignItems: 'flex-start',
  },
  noteText: {
    flex: 1,
    marginLeft: 7,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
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
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    flexShrink: 1,
  },
  aiDisclaimer: {
    flexDirection: 'row',
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.md,
    padding: 11,
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  aiDisclaimerText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  nutritionGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 14,
  },
  calorieBox: {
    flex: 1,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    paddingRight: 12,
  },
  calLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  calValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  macroList: {
    flex: 1,
    paddingLeft: 14,
    gap: 5,
  },
  macroLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  macroName: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  macroVal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  unavailableText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontWeight: '500',
    paddingVertical: 6,
  },
  aiActions: {
    marginTop: 6,
  },
  inlineLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  barcodeSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
    gap: 6,
  },
  inlineLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  estInputsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginVertical: 8,
  },
  estInputCell: {
    width: '48%',
  },
  estLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  estInput: {
    backgroundColor: COLORS.surfaceInput,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 14,
    color: COLORS.text,
  },
  mealItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
  },
  mealItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  mealItemDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    marginRight: 10,
  },
  mealItemInfo: {
    flex: 1,
  },
  mealItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  mealItemMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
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
  actionsWrap: {
    marginTop: 18,
    gap: 10,
  },
  addMealBtn: {
    marginTop: 0,
  },
  detailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 4,
  },
  detailsLinkText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primaryDark,
    textDecorationLine: 'underline',
  },
});
