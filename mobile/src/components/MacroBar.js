import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';
import { formatGrams } from '../utils/format';

export default function MacroBar({ label, value = 0, goal = 100, color = COLORS.primary }) {
  const safeGoal = Math.max(Number(goal) || 100, 1);
  const progress = Math.min(100, Math.max(0, (Number(value) / safeGoal) * 100));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.label, { color }]}>{label}</Text>
        <Text style={styles.value}>
          {formatGrams(value, 0)}
          <Text style={styles.goal}> / {formatGrams(safeGoal, 0)}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${progress}%`,
              backgroundColor: color,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  value: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  goal: {
    color: COLORS.textSubtle,
    fontWeight: '500',
  },
  track: {
    height: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
});
