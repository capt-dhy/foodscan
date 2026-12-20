import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { COLORS } from '../constants/theme';

export default function FoodScanLogo({ size = 72, showWordmark = true, subtitle = '' }) {
  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <Defs>
          <LinearGradient id="leafGrad" x1="25" y1="22" x2="78" y2="78" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#4ADE80" />
            <Stop offset="55%" stopColor="#16A34A" />
            <Stop offset="100%" stopColor="#15803D" />
          </LinearGradient>
        </Defs>
        {/* Top-left bracket */}
        <Path
          d="M12 32V20C12 15.58 15.58 12 20 12H32"
          stroke={COLORS.primary}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Top-right bracket */}
        <Path
          d="M68 12H80C84.42 12 88 15.58 88 20V32"
          stroke={COLORS.primary}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Bottom-left bracket */}
        <Path
          d="M12 68V80C12 84.42 15.58 88 20 88H32"
          stroke={COLORS.primary}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Bottom-right bracket */}
        <Path
          d="M68 88H80C84.42 88 88 84.42 88 80V68"
          stroke={COLORS.primary}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Leaf shape */}
        <Path
          d="M73 27C47 26 27 42 27 72C57 72 74 52 73 27Z"
          fill="url(#leafGrad)"
        />
        {/* Leaf highlight */}
        <Path
          d="M66 33C49 35 37 46 33 63"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Leaf central vein */}
        <Path
          d="M27 72C39 59 51 47 67 33"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.9"
        />
        {/* Subtle inner stem */}
        <Rect x="23" y="70" width="6" height="4" rx="2" fill={COLORS.primaryDark} opacity="0.2" />
      </Svg>

      {showWordmark ? (
        <View style={styles.wordmarkWrap}>
          <Text style={[styles.wordmark, { fontSize: Math.round(size * 0.44) }]}>
            <Text style={styles.wordmarkDark}>Food</Text>
            <Text style={styles.wordmarkGreen}>Scan</Text>
          </Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkWrap: {
    alignItems: 'center',
    marginTop: 8,
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  wordmarkDark: {
    color: COLORS.text,
  },
  wordmarkGreen: {
    color: COLORS.primary,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
    letterSpacing: 0.2,
  },
});
