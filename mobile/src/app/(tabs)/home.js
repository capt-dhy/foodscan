import React, { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getUserMeals } from '../../services/mealService';
import { getUserHistory } from '../../services/historyService';
import HealthScoreCard from '../../components/HealthScoreCard';
import CalorieRing from '../../components/CalorieRing';
import MacroBar from '../../components/MacroBar';
import FoodListItem from '../../components/FoodListItem';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';
import {
  COLORS,
  HEALTHY_TIPS,
  RADIUS,
  SHADOWS,
} from '../../constants/theme';
import {
  computeDailyProgressScore,
  formatCalories,
  formatHistoryDate,
  getDailyTip,
  getFirstName,
  getGreeting,
  getMealTypeLabel,
  hasKnownNutrition,
  isSameDay,
  sumNutritionFromMeals,
} from '../../utils/format';

export default function HomeScreen() {
  const { token, user, goals, logout, dashboardRefreshKey } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [todayMeals, setTodayMeals] = useState([]);
  const [recentHistory, setRecentHistory] = useState([]);
  const [showNotifModal, setShowNotifModal] = useState(false);

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      try {
        const [mealsRes, historyRes] = await Promise.all([
          getUserMeals(token),
          getUserHistory(token, { page: 1, limit: 5 }),
        ]);

        const allMeals = Array.isArray(mealsRes?.data) ? mealsRes.data : [];
        setTodayMeals(allMeals.filter((m) => isSameDay(m.createdAt)));
        setRecentHistory(Array.isArray(historyRes?.data) ? historyRes.data : []);
      } catch (err) {
        if (err?.status === 401) {
          await logout();
          router.replace('/(auth)/login');
          return;
        }
        setError(err?.message || 'Unable to load your dashboard.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, logout]
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard, dashboardRefreshKey])
  );

  const totals = sumNutritionFromMeals(todayMeals);
  const scoreInfo = computeDailyProgressScore(totals, goals);
  const dailyTip = getDailyTip(new Date(), HEALTHY_TIPS);
  const firstName = getFirstName(user?.name || user?.email?.split('@')[0]);
  const remainingCalories = Math.max(
    0,
    Math.round((Number(goals?.calories) || 2000) - totals.calories)
  );

  const openHistoryItem = (item) => {
    const isMeal = item.recordType === 'meal';
    const payload = isMeal
      ? {
          kind: 'meal',
          id: item._id,
          name: item.name,
          mealType: item.mealType,
          image: item.image || null,
          source: item.recognitionMethod === 'ai' ? 'ai' : 'manual',
          nutrition: item.totalNutrition || {},
          items: item.items || [],
          createdAt: item.createdAt,
        }
      : {
          kind: 'scan',
          id: item._id,
          name: item.result?.name || 'Scanned Food',
          brand: item.result?.brand || null,
          description: item.result?.description || null,
          category: item.result?.category || null,
          barcode: item.scanType === 'barcode' ? item.inputValue : null,
          image: item.image || null,
          source: item.source || 'manual',
          nutritionKnown: hasKnownNutrition(item.nutrition, item.source),
          nutrition: hasKnownNutrition(item.nutrition, item.source)
            ? item.nutrition
            : null,
          nutritionBasis:
            item.source === 'open_food_facts' ? 'per_100g' : 'per_serving',
          createdAt: item.createdAt,
        };

    router.push({
      pathname: '/nutrition-details',
      params: { payload: JSON.stringify(payload) },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadDashboard(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>
              Hello, {firstName}
            </Text>
            <Text style={styles.subGreeting}>
              {getGreeting()} · Eat smart, live healthy
            </Text>
          </View>
          <Pressable
            onPress={() => setShowNotifModal(true)}
            accessibilityLabel="Daily summary notifications"
            style={({ pressed }) => [
              styles.notifBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="notifications-outline" size={21} color={COLORS.text} />
            {todayMeals.length > 0 ? <View style={styles.notifDot} /> : null}
          </Pressable>
        </View>

        {/* Daily Balance Score Card */}
        <HealthScoreCard
          score={scoreInfo.score}
          label={scoreInfo.label}
          hasData={scoreInfo.hasData}
        />

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push('/scan')}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: COLORS.primarySoft }]}>
              <Ionicons name="scan-outline" size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.quickLabel}>Scan Food</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/barcode-scan')}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: COLORS.fatSoft }]}>
              <Ionicons name="barcode-outline" size={22} color={COLORS.fat} />
            </View>
            <Text style={styles.quickLabel}>Barcode</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/meals')}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: COLORS.proteinSoft }]}>
              <Ionicons name="restaurant-outline" size={22} color={COLORS.protein} />
            </View>
            <Text style={styles.quickLabel}>Log Meal</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/history')}
            style={({ pressed }) => [styles.quickCard, pressed && styles.pressed]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: COLORS.surfaceMuted }]}>
              <Ionicons name="time-outline" size={22} color={COLORS.textSecondary} />
            </View>
            <Text style={styles.quickLabel}>History</Text>
          </Pressable>
        </View>

        {loading && !refreshing ? (
          <LoadingState message="Loading your nutrition summary..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadDashboard(false)} />
        ) : (
          <>
            {/* Nutrition Today */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Nutrition Today</Text>
              <Pressable
                onPress={() => router.push('/meals')}
                hitSlop={8}
                style={styles.linkRow}
              >
                <Text style={styles.sectionLink}>View All</Text>
                <Ionicons name="arrow-forward" size={14} color={COLORS.primaryDark} />
              </Pressable>
            </View>

            <View style={styles.nutritionCard}>
              <CalorieRing
                consumed={totals.calories}
                goal={goals?.calories}
                protein={totals.protein}
                carbs={totals.carbohydrates}
                fat={totals.fat}
                size={112}
                strokeWidth={10}
              />

              <View style={styles.macrosCol}>
                <MacroBar
                  label="Protein"
                  value={totals.protein}
                  goal={goals?.protein}
                  color={COLORS.protein}
                />
                <MacroBar
                  label="Carbs"
                  value={totals.carbohydrates}
                  goal={goals?.carbohydrates}
                  color={COLORS.carbs}
                />
                <MacroBar
                  label="Fat"
                  value={totals.fat}
                  goal={goals?.fat}
                  color={COLORS.fat}
                />
                <Text style={styles.remainingText}>
                  {remainingCalories > 0
                    ? `${remainingCalories} kcal remaining today`
                    : 'Daily calorie goal reached'}
                </Text>
              </View>
            </View>

            {/* Healthy Tip Card */}
            {dailyTip ? (
              <View style={styles.tipCard}>
                <View style={styles.tipIconWrap}>
                  <Ionicons name={dailyTip.icon} size={22} color={COLORS.primaryDark} />
                </View>
                <View style={styles.tipTextWrap}>
                  <View style={styles.tipTitleRow}>
                    <Text style={styles.tipTitle}>Healthy Tip</Text>
                    <View style={styles.tipBadge}>
                      <Text style={styles.tipBadgeText}>{dailyTip.category}</Text>
                    </View>
                  </View>
                  <Text style={styles.tipBody}>{dailyTip.body}</Text>
                </View>
              </View>
            ) : null}

            {/* Recent Scans & Meals */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Activity</Text>
              <Pressable
                onPress={() => router.push('/(tabs)/history')}
                hitSlop={8}
                style={styles.linkRow}
              >
                <Text style={styles.sectionLink}>See History</Text>
                <Ionicons name="arrow-forward" size={14} color={COLORS.primaryDark} />
              </Pressable>
            </View>

            {recentHistory.length === 0 ? (
              <EmptyState
                icon="camera-outline"
                title="No scans or meals yet"
                message="Tap the green Scan button below to identify a food, scan a barcode, or log your first meal."
                actionLabel="Scan Your First Food"
                onAction={() => router.push('/scan')}
              />
            ) : (
              recentHistory.map((item) => {
                const isMeal = item.recordType === 'meal';
                const title = isMeal
                  ? item.name
                  : item.result?.name || 'Scanned Food';
                const nutritionKnown = isMeal
                  ? true
                  : hasKnownNutrition(item.nutrition, item.source);
                const kcal = isMeal
                  ? item.totalNutrition?.calories
                  : nutritionKnown
                    ? item.nutrition?.calories
                    : null;
                const badge = isMeal
                  ? getMealTypeLabel(item.mealType)
                  : item.scanType === 'barcode'
                    ? 'Barcode'
                    : 'Scan';

                return (
                  <FoodListItem
                    key={`${item.recordType}-${item._id}`}
                    title={title}
                    calories={kcal}
                    unavailableText={
                      !nutritionKnown ? 'Nutrition unavailable' : undefined
                    }
                    meta={formatHistoryDate(item.createdAt)}
                    image={item.image}
                    icon={
                      isMeal
                        ? 'restaurant-outline'
                        : item.scanType === 'barcode'
                          ? 'barcode-outline'
                          : 'leaf-outline'
                    }
                    badgeText={badge}
                    onPress={() => openHistoryItem(item)}
                  />
                );
              })
            )}
          </>
        )}
      </ScrollView>

      {/* Notifications / Today's Status Modal */}
      <Modal
        visible={showNotifModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotifModal(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowNotifModal(false)}
        >
          <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Today&apos;s Updates</Text>
              <Pressable onPress={() => setShowNotifModal(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </Pressable>
            </View>

            <View style={styles.notifItem}>
              <View style={styles.notifIconCircle}>
                <Ionicons name="flame-outline" size={18} color={COLORS.primary} />
              </View>
              <View style={styles.notifContent}>
                <Text style={styles.notifHeading}>Daily Calorie Progress</Text>
                <Text style={styles.notifDesc}>
                  You&apos;ve logged {formatCalories(totals.calories)} across{' '}
                  {todayMeals.length} {todayMeals.length === 1 ? 'meal' : 'meals'}{' '}
                  today. Goal: {formatCalories(goals?.calories)}.
                </Text>
              </View>
            </View>

            {dailyTip ? (
              <View style={styles.notifItem}>
                <View style={styles.notifIconCircle}>
                  <Ionicons name={dailyTip.icon} size={18} color={COLORS.primary} />
                </View>
                <View style={styles.notifContent}>
                  <Text style={styles.notifHeading}>{dailyTip.title}</Text>
                  <Text style={styles.notifDesc}>{dailyTip.body}</Text>
                </View>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerText: {
    flex: 1,
    paddingRight: 12,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  subGreeting: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  notifBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  notifDot: {
    position: 'absolute',
    top: 10,
    right: 11,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    gap: 8,
  },
  quickCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  quickIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  nutritionCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  macrosCol: {
    flex: 1,
    marginLeft: 18,
  },
  remainingText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  tipCard: {
    marginTop: 14,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.lg,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  tipIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  tipTextWrap: {
    flex: 1,
  },
  tipTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  tipBadge: {
    marginLeft: 8,
    backgroundColor: COLORS.white,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  tipBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  tipBody: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    ...SHADOWS.elevated,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderLight,
  },
  notifIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notifContent: {
    flex: 1,
  },
  notifHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  notifDesc: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 18,
  },
});
