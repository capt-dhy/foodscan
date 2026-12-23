import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, MEAL_TYPES, RADIUS, SHADOWS } from '../constants/theme';
import {
  NUTRITION_FIELDS,
  formatCalories,
  formatGrams,
  hasKnownNutrition,
  sanitizeNutritionObject,
} from '../utils/format';
import Button from './Button';
import InputField from './InputField';

export default function AddToMealModal({
  visible,
  onClose,
  onSubmit,
  initialName = 'My Meal',
  initialItems = [],
  initialMealType = 'lunch',
  initialNutrition = null,
  nutritionKnown = true,
  recognitionMethod = 'manual',
  image = null,
  loading = false,
}) {
  const [mealName, setMealName] = useState(initialName);
  const [mealType, setMealType] = useState(initialMealType);
  const [servingMultiplier, setServingMultiplier] = useState('1');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setMealName(initialName || 'My Meal');
      setMealType(initialMealType || 'lunch');
      setServingMultiplier('1');
      setError('');
    }
  }, [visible, initialName, initialMealType]);

  const multiplier = Math.max(0.1, Number(servingMultiplier) || 1);

  const scaleNutrition = (base = {}) => {
    const clean = sanitizeNutritionObject(base);
    return {
      calories: Number((clean.calories * multiplier).toFixed(2)),
      protein: Number((clean.protein * multiplier).toFixed(2)),
      carbohydrates: Number((clean.carbohydrates * multiplier).toFixed(2)),
      fat: Number((clean.fat * multiplier).toFixed(2)),
      sugar: Number((clean.sugar * multiplier).toFixed(2)),
      fiber: Number((clean.fiber * multiplier).toFixed(2)),
      sodium: Number((clean.sodium * multiplier).toFixed(2)),
    };
  };

  const sumItemsNutrition = (list = []) =>
    list.reduce(
      (acc, it) => {
        for (const field of NUTRITION_FIELDS) {
          acc[field] = Number(
            (acc[field] + (Number(it?.nutrition?.[field]) || 0)).toFixed(2)
          );
        }
        return acc;
      },
      {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        sugar: 0,
        fiber: 0,
        sodium: 0,
      }
    );

  const distributeNutrition = (total, count) => {
    if (count <= 1) return [total];
    const shares = Array.from({ length: count }, () => ({}));
    for (const field of NUTRITION_FIELDS) {
      const val = Number(total[field]) || 0;
      const baseShare = Number((val / count).toFixed(2));
      const remainder = Number((val - baseShare * (count - 1)).toFixed(2));
      for (let i = 0; i < count; i += 1) {
        shares[i][field] = i === 0 ? Math.max(0, remainder) : baseShare;
      }
    }
    return shares;
  };

  const hasItemLevelNutrition = initialItems.some((item) =>
    hasKnownNutrition(item?.nutrition, 'manual')
  );
  const effectiveNutritionKnown = Boolean(nutritionKnown || hasItemLevelNutrition);

  const previewNutrition = effectiveNutritionKnown
    ? hasItemLevelNutrition
      ? scaleNutrition(sumItemsNutrition(initialItems))
      : scaleNutrition(initialNutrition || {})
    : null;

  const handleSave = () => {
    const trimmedName = String(mealName || '').trim();
    if (!trimmedName) {
      setError('Please enter a meal name.');
      return;
    }

    if (!effectiveNutritionKnown) {
      setError('Nutrition values are required before logging this meal.');
      return;
    }

    setError('');

    let items;
    let totalNutrition;

    if (initialItems.length > 0) {
      if (hasItemLevelNutrition) {
        items = initialItems.map((item) => ({
          name: item.name || trimmedName,
          servingSize: {
            value: Math.max(
              0,
              Number(((Number(item.servingSize?.value) || 1) * multiplier).toFixed(2))
            ),
            unit: item.servingSize?.unit || 'serving',
          },
          nutrition: scaleNutrition(item.nutrition || {}),
        }));
        totalNutrition = sumItemsNutrition(items);
      } else {
        totalNutrition = scaleNutrition(initialNutrition || {});
        const distributed = distributeNutrition(
          totalNutrition,
          initialItems.length
        );
        items = initialItems.map((item, idx) => ({
          name: item.name || trimmedName,
          servingSize: {
            value: Math.max(
              0,
              Number(((Number(item.servingSize?.value) || 1) * multiplier).toFixed(2))
            ),
            unit: item.servingSize?.unit || 'serving',
          },
          nutrition: distributed[idx],
        }));
      }
    } else {
      totalNutrition = scaleNutrition(initialNutrition || {});
      items = [
        {
          name: trimmedName,
          servingSize: {
            value: Number(multiplier.toFixed(2)),
            unit: 'serving',
          },
          nutrition: totalNutrition,
        },
      ];
    }

    onSubmit({
      name: trimmedName,
      image: image || null,
      mealType,
      recognitionMethod: recognitionMethod === 'ai' ? 'ai' : 'manual',
      items,
      totalNutrition,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <Pressable style={styles.backdrop} onPress={loading ? undefined : onClose}>
          <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={styles.handle} />
            <View style={styles.headerRow}>
              <Text style={styles.title}>Add to Meal</Text>
              <Pressable onPress={onClose} hitSlop={10} disabled={loading}>
                <Ionicons name="close" size={24} color={COLORS.textMuted} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <InputField
                label="Meal Name"
                value={mealName}
                onChangeText={setMealName}
                placeholder="e.g., Chicken Rice Bowl"
                icon="restaurant-outline"
                error={error}
              />

              <Text style={styles.sectionLabel}>Meal Type</Text>
              <View style={styles.typeGrid}>
                {MEAL_TYPES.map((type) => {
                  const selected = mealType === type.key;
                  return (
                    <Pressable
                      key={type.key}
                      onPress={() => setMealType(type.key)}
                      style={[
                        styles.typeChip,
                        selected && styles.typeChipSelected,
                      ]}
                    >
                      <Ionicons
                        name={type.icon}
                        size={15}
                        color={selected ? COLORS.white : COLORS.primaryDark}
                      />
                      <Text
                        style={[
                          styles.typeLabel,
                          selected && styles.typeLabelSelected,
                        ]}
                      >
                        {type.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <InputField
                label="Serving Multiplier"
                value={servingMultiplier}
                onChangeText={setServingMultiplier}
                placeholder="1"
                icon="scale-outline"
                keyboardType="decimal-pad"
              />

              <View style={styles.previewBox}>
                <Text style={styles.previewTitle}>Meal Nutrition Summary</Text>
                {effectiveNutritionKnown && previewNutrition ? (
                  <View style={styles.previewGrid}>
                    <View style={styles.previewCell}>
                      <Text style={styles.previewVal}>
                        {formatCalories(previewNutrition.calories)}
                      </Text>
                      <Text style={styles.previewKey}>Calories</Text>
                    </View>
                    <View style={styles.previewCell}>
                      <Text style={[styles.previewVal, { color: COLORS.protein }]}>
                        {formatGrams(previewNutrition.protein)}
                      </Text>
                      <Text style={styles.previewKey}>Protein</Text>
                    </View>
                    <View style={styles.previewCell}>
                      <Text style={[styles.previewVal, { color: COLORS.carbs }]}>
                        {formatGrams(previewNutrition.carbohydrates)}
                      </Text>
                      <Text style={styles.previewKey}>Carbs</Text>
                    </View>
                    <View style={styles.previewCell}>
                      <Text style={[styles.previewVal, { color: COLORS.fat }]}>
                        {formatGrams(previewNutrition.fat)}
                      </Text>
                      <Text style={styles.previewKey}>Fat</Text>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.unavailableNote}>
                    Nutrition unavailable — enter estimated values before logging this meal.
                  </Text>
                )}
              </View>

              <Button
                title="Log Meal"
                icon="checkmark-circle-outline"
                onPress={handleSave}
                loading={loading}
                disabled={!effectiveNutritionKnown}
                style={styles.submitBtn}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 32 : 22,
    paddingTop: 10,
    maxHeight: '85%',
    ...SHADOWS.elevated,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginLeft: 2,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  typeChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
    marginLeft: 5,
  },
  typeLabelSelected: {
    color: COLORS.white,
  },
  previewBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    marginBottom: 16,
  },
  previewTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  previewGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  previewCell: {
    alignItems: 'center',
    flex: 1,
  },
  previewVal: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  previewKey: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  unavailableNote: {
    fontSize: 12,
    color: COLORS.warning,
    fontWeight: '600',
    lineHeight: 18,
  },
  submitBtn: {
    marginBottom: 6,
  },
});
