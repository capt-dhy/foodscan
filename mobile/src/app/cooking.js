import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS } from '../constants/theme';
import RecipeStatus from '../components/RecipeStatus';
import { getRecipeById } from '../services/recipeService';

export default function CookingScreen() {
  const { id } = useLocalSearchParams();
  const recipeId = Array.isArray(id) ? id[0] : id;
  const { token, handleUnauthorized } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [recipe, setRecipe] = useState(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const steps = Array.isArray(recipe?.instructions) ? recipe.instructions : [];

  const loadRecipe = useCallback(async () => {
    if (!recipeId) {
      setStatus('empty');
      setMessage('A recipe identifier was not provided.');
      return;
    }
    if (!token) {
      setStatus('error');
      setMessage('Sign in to start cooking.');
      return;
    }

    setStatus('loading');
    setMessage('');
    try {
      const response = await getRecipeById(token, recipeId);
      if (!response?.data) {
        setStatus('empty');
        setMessage('This recipe could not be found.');
        return;
      }
      setRecipe(response.data);
      setStatus('ready');
    } catch (error) {
      if (await handleUnauthorized(error)) return;
      setStatus('error');
      setMessage(error?.message || 'We could not load the cooking steps.');
    }
  }, [handleUnauthorized, recipeId, token]);

  useEffect(() => {
    loadRecipe();
  }, [loadRecipe]);

  const stepCount = steps.length;
  const progress = stepCount
    ? `${Math.round(((stepIndex + 1) / stepCount) * 100)}%`
    : '0%';

  const renderContent = () => {
    if (status === 'loading') return <RecipeStatus type="loading" />;
    if (status === 'empty') {
      return <RecipeStatus type="empty" title="Recipe unavailable" message={message} />;
    }
    if (status === 'error') {
      return <RecipeStatus type="error" title="Cooking steps unavailable" message={message} onRetry={loadRecipe} />;
    }
    if (!stepCount) {
      return <RecipeStatus type="empty" title="No cooking steps" message="This recipe does not include instructions to follow." />;
    }
    if (isComplete) {
      return (
        <View style={styles.complete}>
          <View style={styles.completeIcon}>
            <Ionicons name="checkmark" size={34} color={COLORS.primaryDark} />
          </View>
          <Text style={styles.completeTitle}>You’re all set!</Text>
          <Text style={styles.completeText}>You’ve finished all the steps for {recipe.title}.</Text>
          <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Back to recipe</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <>
        <Text style={styles.recipeTitle}>{recipe?.title}</Text>
        <Text style={styles.stepCount}>Step {stepIndex + 1} of {stepCount}</Text>
        <View
          style={styles.progressTrack}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: stepCount, now: stepIndex + 1 }}
        >
          <View style={[styles.progressFill, { width: progress }]} />
        </View>
        <View style={styles.stepCard}>
          <Text style={styles.stepLabel}>IN THIS STEP</Text>
          <Text style={styles.stepText}>{steps[stepIndex]}</Text>
        </View>
        <View style={styles.navigation}>
          <Pressable
            disabled={stepIndex === 0}
            onPress={() => setStepIndex((current) => Math.max(0, current - 1))}
            style={[styles.secondaryButton, stepIndex === 0 && styles.disabledButton]}
            accessibilityRole="button"
            accessibilityState={{ disabled: stepIndex === 0 }}
          >
            <Ionicons name="arrow-back" size={18} color={stepIndex === 0 ? COLORS.textSubtle : COLORS.text} />
            <Text style={[styles.secondaryButtonText, stepIndex === 0 && styles.disabledText]}>Previous</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (stepIndex === stepCount - 1) {
                setIsComplete(true);
              } else {
                setStepIndex((current) => current + 1);
              }
            }}
            style={styles.primaryButton}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>{stepIndex === stepCount - 1 ? 'Finish' : 'Next step'}</Text>
            {stepIndex < stepCount - 1 ? <Ionicons name="arrow-forward" size={18} color={COLORS.white} /> : null}
          </Pressable>
        </View>
      </>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back" style={styles.back}>
          <Ionicons name="arrow-back" size={21} color={COLORS.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Cooking mode</Text>
        <View style={styles.back} />
      </View>
      <View style={styles.content}>{renderContent()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 8 },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: COLORS.text, fontSize: 17, fontWeight: '800' },
  content: { flex: 1, padding: 20, justifyContent: 'center' },
  recipeTitle: { color: COLORS.textMuted, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stepCount: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '800', textAlign: 'center', marginTop: 24 },
  progressTrack: { height: 7, borderRadius: 4, backgroundColor: COLORS.primarySoft, overflow: 'hidden', marginTop: 12, marginBottom: 24 },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: COLORS.primary },
  stepCard: { minHeight: 230, padding: 22, justifyContent: 'center', backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.lg },
  stepLabel: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.8, marginBottom: 14 },
  stepText: { color: COLORS.text, fontSize: 20, lineHeight: 30, fontWeight: '600' },
  navigation: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 22 },
  primaryButton: { minHeight: 52, flex: 1, paddingHorizontal: 16, borderRadius: RADIUS.md, backgroundColor: COLORS.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryButtonText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  secondaryButton: { minHeight: 52, flex: 1, paddingHorizontal: 16, borderRadius: RADIUS.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  secondaryButtonText: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  disabledButton: { opacity: 0.65 },
  disabledText: { color: COLORS.textSubtle },
  complete: { alignItems: 'center', padding: 24, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.lg },
  completeIcon: { width: 66, height: 66, borderRadius: 33, backgroundColor: COLORS.primarySoft, alignItems: 'center', justifyContent: 'center' },
  completeTitle: { color: COLORS.text, fontSize: 22, fontWeight: '800', marginTop: 16 },
  completeText: { color: COLORS.textMuted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 7, marginBottom: 20 },
});
