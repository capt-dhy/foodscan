import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { COLORS, SHADOWS } from '../constants/theme';

const TAB_CONFIG = {
  home: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  history: { label: 'History', icon: 'time-outline', activeIcon: 'time' },
  'scan-tab': { label: 'Scan', isCenter: true },
  saved: { label: 'Saved', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export default function CustomTabBar({ state, emitter, navigateToTab, insets: propInsets }) {
  const safeAreaInsets = useSafeAreaInsets();
  const insets = propInsets || safeAreaInsets;
  const bottomPad = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 8);

  const handleScanPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push('/scan');
  };

  return (
    <View style={[styles.wrapper, { paddingBottom: bottomPad }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const config = TAB_CONFIG[route.name] || {
            label: route.name,
            icon: 'ellipse-outline',
            activeIcon: 'ellipse',
          };
          const isFocused = state.index === index;

          if (config.isCenter) {
            return (
              <View key={route.key} style={styles.centerSlot}>
                <Pressable
                  onPress={handleScanPress}
                  accessibilityRole="button"
                  accessibilityLabel="Scan Food"
                  style={({ pressed }) => [
                    styles.scanFab,
                    pressed && styles.scanFabPressed,
                  ]}
                >
                  <Ionicons name="scan" size={27} color={COLORS.white} />
                </Pressable>
              </View>
            );
          }

          const onPress = () => {
            const event = emitter?.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event?.defaultPrevented) {
              Haptics.selectionAsync().catch(() => {});
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={config.label}
              style={styles.tabItem}
            >
              <Ionicons
                name={isFocused ? config.activeIcon : config.icon}
                size={22}
                color={isFocused ? COLORS.primary : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.label,
                  isFocused && styles.labelActive,
                ]}
              >
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    ...SHADOWS.elevated,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 60,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 3,
  },
  labelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    borderWidth: 4,
    borderColor: COLORS.white,
    ...SHADOWS.fab,
  },
  scanFabPressed: {
    transform: [{ scale: 0.94 }],
    backgroundColor: COLORS.primaryDark,
  },
});
