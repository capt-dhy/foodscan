import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { COLORS } from '../constants/theme';
import { formatNumber } from '../utils/format';

export default function CalorieRing({
  consumed = 0,
  goal = 2000,
  protein = 0,
  carbs = 0,
  fat = 0,
  size = 112,
  strokeWidth = 10,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeGoal = Math.max(Number(goal) || 2000, 1);
  const progress = Math.min(1, Math.max(0, Number(consumed) / safeGoal));

  const proteinCal = Math.max(0, Number(protein) || 0) * 4;
  const carbsCal = Math.max(0, Number(carbs) || 0) * 4;
  const fatCal = Math.max(0, Number(fat) || 0) * 9;
  const macroCalSum = proteinCal + carbsCal + fatCal;

  const hasMacroSegments = macroCalSum > 0 && consumed > 0;
  const proteinArc = hasMacroSegments
    ? circumference * progress * (proteinCal / macroCalSum)
    : 0;
  const carbsArc = hasMacroSegments
    ? circumference * progress * (carbsCal / macroCalSum)
    : circumference * progress;
  const fatArc = hasMacroSegments
    ? circumference * progress * (fatCal / macroCalSum)
    : 0;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {/* Background Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.surfaceMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Carbs (green) segment */}
        {carbsArc > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={COLORS.carbs}
            strokeWidth={strokeWidth}
            strokeDasharray={`${carbsArc} ${circumference}`}
            strokeDashoffset={0}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        ) : null}

        {/* Protein (blue) segment */}
        {proteinArc > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={COLORS.protein}
            strokeWidth={strokeWidth}
            strokeDasharray={`${proteinArc} ${circumference}`}
            strokeDashoffset={-carbsArc}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        ) : null}

        {/* Fat (amber) segment */}
        {fatArc > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={COLORS.fat}
            strokeWidth={strokeWidth}
            strokeDasharray={`${fatArc} ${circumference}`}
            strokeDashoffset={-(carbsArc + proteinArc)}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        ) : null}
      </Svg>

      <View style={styles.centerText}>
        <Text style={styles.calories}>{formatNumber(consumed, 0)}</Text>
        <Text style={styles.goalText}>/ {formatNumber(safeGoal, 0)}</Text>
        <Text style={styles.unit}>kcal</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calories: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  goalText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: -1,
  },
  unit: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSubtle,
    marginTop: 1,
  },
});
