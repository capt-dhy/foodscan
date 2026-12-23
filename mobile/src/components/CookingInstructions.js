import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

const EMPTY_INSTRUCTIONS = [];

export default function CookingInstructions({ instructions = EMPTY_INSTRUCTIONS }) {
  const [completedSteps, setCompletedSteps] = useState(() => new Set());

  useEffect(() => {
    setCompletedSteps(new Set());
  }, [instructions]);

  const toggleStep = (index) => {
    setCompletedSteps((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  return (
    <View style={styles.container}>
      {instructions.map((instruction, index) => {
        const isCompleted = completedSteps.has(index);
        return (
          <Pressable
            key={`${index}-${instruction}`}
            onPress={() => toggleStep(index)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isCompleted }}
            accessibilityLabel={`Step ${index + 1}: ${instruction}`}
            style={({ pressed }) => [
              styles.step,
              isCompleted && styles.stepCompleted,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.number, isCompleted && styles.numberCompleted]}>
              {isCompleted ? (
                <Ionicons name="checkmark" size={16} color={COLORS.white} />
              ) : (
                <Text style={styles.numberText}>{index + 1}</Text>
              )}
            </View>
            <Text style={[styles.instruction, isCompleted && styles.instructionCompleted]}>
              {instruction}
            </Text>
          </Pressable>
        );
      })}
      {!instructions.length ? (
        <Text style={styles.empty}>Cooking instructions are unavailable.</Text>
      ) : (
        <Text style={styles.progress}>
          {completedSteps.size} of {instructions.length} steps completed
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 15, backgroundColor: COLORS.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.card },
  stepCompleted: { borderColor: COLORS.primaryBorder, backgroundColor: COLORS.primarySoft },
  number: { width: 29, height: 29, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft },
  numberCompleted: { backgroundColor: COLORS.primary },
  numberText: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '800' },
  instruction: { flex: 1, color: COLORS.textSecondary, fontSize: 13, lineHeight: 20, paddingTop: 4 },
  instructionCompleted: { color: COLORS.textMuted, textDecorationLine: 'line-through' },
  progress: { color: COLORS.textMuted, fontSize: 11, textAlign: 'right', marginTop: 2 },
  empty: { color: COLORS.textMuted, fontSize: 13 },
  pressed: { opacity: 0.85 },
});
