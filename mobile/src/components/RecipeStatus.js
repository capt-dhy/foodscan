import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../constants/theme';

export default function RecipeStatus({ type = 'empty', onRetry, title, message }) {
  if (type === 'loading') return <View style={styles.box}><ActivityIndicator color={COLORS.primary} /><Text style={styles.body}>Finding recipes…</Text></View>;
  const isError = type === 'error' || type === 'unavailable';
  return (
    <View style={styles.box}>
      <View style={styles.icon}><Ionicons name={isError ? 'cloud-offline-outline' : 'search-outline'} size={27} color={COLORS.primary} /></View>
      <Text style={styles.title}>{title || (type === 'unavailable' ? 'Recipes are unavailable' : isError ? 'Search is unavailable' : 'No matching recipes')}</Text>
      <Text style={styles.body}>{message || (isError ? 'We could not load recipes. Please try again.' : 'Try another dish, ingredient or cuisine to find more ideas.')}</Text>
      {isError && onRetry ? <Pressable onPress={onRetry} accessibilityRole="button" style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable> : null}
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center', padding: 26, marginTop: 12, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.lg }, icon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primarySoft, marginBottom: 12 }, title: { color: COLORS.text, fontSize: 16, fontWeight: '800' }, body: { color: COLORS.textMuted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6 }, retry: { marginTop: 15, paddingVertical: 10, paddingHorizontal: 18, backgroundColor: COLORS.primarySoft, borderRadius: RADIUS.pill }, retryText: { color: COLORS.primaryDark, fontWeight: '700', fontSize: 13 } });
