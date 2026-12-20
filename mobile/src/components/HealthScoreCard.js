import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

export default function HealthScoreCard({ score, label, hasData }) {
  const ringSize = 62;
  const stroke = 6;
  const radius = (ringSize - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = hasData && score !== null ? Math.min(1, Math.max(0, score / 100)) : 0;

  return (
    <LinearGradient
      colors={[COLORS.primary, COLORS.primaryDark]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      <View style={styles.left}>
        <Text style={styles.eyebrow}>Daily Balance Score</Text>
        <View style={styles.scoreRow}>
          {hasData && score !== null ? (
            <>
              <Text style={styles.score}>{score}</Text>
              <Text style={styles.outOf}>/100</Text>
            </>
          ) : (
            <Text style={styles.emptyScore}>—</Text>
          )}
        </View>
        <View style={styles.badge}>
          <Ionicons
            name={hasData ? 'checkmark-circle' : 'sparkles'}
            size={13}
            color={COLORS.white}
          />
          <Text style={styles.badgeText}>{label}</Text>
        </View>
      </View>

      <View style={styles.ringWrap}>
        <Svg width={ringSize} height={ringSize}>
          <Circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            stroke="rgba(255,255,255,0.28)"
            strokeWidth={stroke}
            fill="none"
          />
          <Circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={radius}
            stroke={COLORS.white}
            strokeWidth={stroke}
            strokeDasharray={`${circumference * pct} ${circumference}`}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${ringSize / 2}, ${ringSize / 2}`}
          />
        </Svg>
        <View style={styles.heartIcon}>
          <Ionicons name="heart" size={22} color={COLORS.white} />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.card,
  },
  left: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.88)',
    letterSpacing: 0.2,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
  },
  score: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.white,
    letterSpacing: -1,
  },
  outOf: {
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    marginLeft: 3,
  },
  emptyScore: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
    marginVertical: 2,
  },
  badge: {
    marginTop: 6,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 5,
  },
  ringWrap: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartIcon: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
