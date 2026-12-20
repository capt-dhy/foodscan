import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';
import { getSourceMeta } from '../utils/format';

export default function NutritionBadge({ source, compact = false }) {
  const meta = getSourceMeta(source);

  const toneStyles = {
    verified: {
      bg: COLORS.primarySoft,
      border: COLORS.primaryBorder,
      color: COLORS.primaryDark,
      icon: 'shield-checkmark',
    },
    ai: {
      bg: COLORS.warningSoft,
      border: COLORS.warningBorder,
      color: COLORS.warning,
      icon: 'sparkles',
    },
    manual: {
      bg: COLORS.infoSoft,
      border: COLORS.infoBorder,
      color: COLORS.info,
      icon: 'create-outline',
    },
  };

  const t = toneStyles[meta.tone] || toneStyles.manual;

  return (
    <View
      style={[
        styles.badge,
        compact && styles.compact,
        { backgroundColor: t.bg, borderColor: t.border },
      ]}
    >
      <Ionicons name={t.icon} size={compact ? 11 : 13} color={t.color} />
      <Text
        style={[
          styles.text,
          compact && styles.textCompact,
          { color: t.color },
        ]}
      >
        {compact ? meta.shortLabel : meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  compact: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  textCompact: {
    fontSize: 10,
    marginLeft: 3,
  },
});
