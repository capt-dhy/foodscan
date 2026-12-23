import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

function parseAmount(value) {
  const text = String(value).trim();
  const fraction = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (fraction) {
    const denominator = Number(fraction[3]);
    return denominator
      ? Number(fraction[1]) + Number(fraction[2]) / denominator
      : null;
  }

  const simpleFraction = text.match(/^(\d+)\/(\d+)$/);
  if (simpleFraction) {
    const denominator = Number(simpleFraction[2]);
    return denominator ? Number(simpleFraction[1]) / denominator : null;
  }

  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function formatAmount(value) {
  return String(Number(value.toFixed(2)));
}

function scaleQuantity(quantity, factor) {
  if (quantity === null || quantity === undefined) return '';
  const original = String(quantity).trim();
  if (!original || factor === 1) return original;

  const amountMatch = original.match(
    /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(.*)$/
  );
  if (!amountMatch) return original;

  const amount = parseAmount(amountMatch[1]);
  if (amount === null) return original;

  const remainder = amountMatch[2];
  const rangeMatch = remainder.match(/^\s*[-–]\s*(\d+(?:\.\d+)?)(.*)$/);
  if (rangeMatch) {
    const upperAmount = Number(rangeMatch[1]);
    return `${formatAmount(amount * factor)}-${formatAmount(upperAmount * factor)}${rangeMatch[2]}`;
  }

  return `${formatAmount(amount * factor)}${remainder}`;
}

export default function IngredientList({ ingredients = [], servings = null }) {
  const canScale = typeof servings === 'number' && Number.isFinite(servings) && servings > 0;
  const baseServings = canScale ? servings : null;
  const [selectedServings, setSelectedServings] = useState(baseServings);

  useEffect(() => {
    setSelectedServings(baseServings);
  }, [baseServings]);

  const currentServings = canScale
    ? selectedServings || baseServings
    : null;
  const multiplier = canScale ? currentServings / baseServings : 1;

  return (
    <View style={styles.container}>
      {canScale ? (
        <View style={styles.servingsRow}>
          <View>
            <Text style={styles.servingsLabel}>Servings</Text>
            <Text style={styles.servingsValue}>{currentServings}</Text>
          </View>
          <View style={styles.controls}>
            <Pressable
              onPress={() => setSelectedServings((value) => Math.max(1, value - 1))}
              disabled={currentServings <= 1}
              accessibilityRole="button"
              accessibilityLabel="Decrease servings"
              accessibilityState={{ disabled: currentServings <= 1 }}
              style={[styles.controlButton, currentServings <= 1 && styles.disabledControl]}
            >
              <Ionicons name="remove" size={18} color={currentServings <= 1 ? COLORS.textSubtle : COLORS.text} />
            </Pressable>
            <Pressable
              onPress={() => setSelectedServings((value) => value + 1)}
              accessibilityRole="button"
              accessibilityLabel="Increase servings"
              style={styles.controlButton}
            >
              <Ionicons name="add" size={18} color={COLORS.text} />
            </Pressable>
          </View>
        </View>
      ) : null}
      {ingredients.map((ingredient, index) => {
        const quantity = scaleQuantity(ingredient?.quantity, multiplier);
        return (
          <View key={`${ingredient?.name || 'ingredient'}-${index}`} style={styles.ingredient}>
            <View style={styles.bullet}>
              <Ionicons name="checkmark" size={11} color={COLORS.primaryDark} />
            </View>
            <Text style={styles.name}>{ingredient?.name || 'Ingredient'}</Text>
            {quantity ? <Text style={styles.quantity}>{quantity}</Text> : null}
          </View>
        );
      })}
      {!ingredients.length ? (
        <Text style={styles.empty}>Ingredient details are unavailable.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: RADIUS.lg, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.card },
  servingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, marginBottom: 4 },
  servingsLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '600' },
  servingsValue: { color: COLORS.text, fontSize: 15, fontWeight: '800', marginTop: 2 },
  controls: { flexDirection: 'row', gap: 8 },
  controlButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft },
  disabledControl: { opacity: 0.55 },
  ingredient: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  bullet: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft },
  name: { color: COLORS.textSecondary, fontSize: 13, flex: 1 },
  quantity: { color: COLORS.text, fontSize: 12, fontWeight: '700', marginLeft: 6 },
  empty: { color: COLORS.textMuted, fontSize: 13, paddingVertical: 14 },
});
