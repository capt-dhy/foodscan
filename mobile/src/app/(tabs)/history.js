import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getUserHistory } from '../../services/historyService';
import { deleteScanRecord } from '../../services/scanService';
import { deleteMeal } from '../../services/mealService';
import FoodListItem from '../../components/FoodListItem';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import LoadingState from '../../components/LoadingState';
import ConfirmModal from '../../components/ConfirmModal';
import Button from '../../components/Button';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import {
  formatHistoryDate,
  getMealTypeLabel,
  hasKnownNutrition,
} from '../../utils/format';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'scan', label: 'Foods' },
  { key: 'meal', label: 'Meals' },
];

export default function HistoryScreen() {
  const { token, logout, triggerDashboardRefresh } = useAuth();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadHistory = useCallback(
    async ({ pageNum = 1, append = false, isRefresh = false } = {}) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');

      try {
        const res = await getUserHistory(token, { page: pageNum, limit: 15 });
        const list = Array.isArray(res?.data) ? res.data : [];
        const pagination = res?.pagination || {};

        setItems((prev) => {
          if (!append) return list;
          const seen = new Set(prev.map((i) => `${i.recordType}-${i._id}`));
          return [...prev, ...list.filter((i) => !seen.has(`${i.recordType}-${i._id}`))];
        });
        setPage(pageNum);
        setHasMore(pageNum < (pagination.totalPages || 1));
      } catch (err) {
        if (err?.status === 401) {
          await logout();
          router.replace('/(auth)/login');
          return;
        }
        setError(err?.message || 'Unable to load history.');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [token, logout]
  );

  useFocusEffect(
    useCallback(() => {
      loadHistory({ pageNum: 1, append: false });
    }, [loadHistory])
  );

  const filteredItems = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((item) => item.recordType === filter);
  }, [items, filter]);

  const handleOpenItem = (item) => {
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

  const confirmDelete = async () => {
    if (!deleteTarget || !token) return;
    setDeleting(true);
    try {
      if (deleteTarget.recordType === 'meal') {
        await deleteMeal(token, deleteTarget._id);
      } else {
        await deleteScanRecord(token, deleteTarget._id);
      }
      setItems((prev) =>
        prev.filter(
          (i) =>
            !(
              i._id === deleteTarget._id &&
              i.recordType === deleteTarget.recordType
            )
        )
      );
      triggerDashboardRefresh();
      setDeleteTarget(null);
    } catch (err) {
      setError(err?.message || 'Unable to delete record.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <Pressable
          onPress={() => router.push('/meals')}
          accessibilityLabel="Open Meals"
          style={styles.mealsShortcut}
        >
          <Ionicons name="restaurant-outline" size={19} color={COLORS.primaryDark} />
        </Pressable>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text
                style={[styles.filterLabel, active && styles.filterLabelActive]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading && !refreshing ? (
        <LoadingState message="Loading your history..." fullscreen />
      ) : error && items.length === 0 ? (
        <View style={styles.pad}>
          <ErrorState
            message={error}
            onRetry={() => loadHistory({ pageNum: 1 })}
          />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => `${item.recordType}-${item._id}`}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadHistory({ pageNum: 1, isRefresh: true })}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          renderItem={({ item }) => {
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
            const badgeText = isMeal
              ? getMealTypeLabel(item.mealType)
              : item.scanType === 'barcode'
                ? 'Barcode'
                : 'AI Scan';

            return (
              <FoodListItem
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
                badgeText={badgeText}
                onPress={() => handleOpenItem(item)}
                onDelete={() => setDeleteTarget(item)}
              />
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="time-outline"
              title="No history records"
              message={
                filter === 'all'
                  ? 'Foods you scan and meals you log will show up here.'
                  : `No ${filter === 'meal' ? 'meals' : 'scanned foods'} found yet.`
              }
              actionLabel="Scan Food"
              onAction={() => router.push('/scan')}
            />
          }
          ListFooterComponent={
            hasMore ? (
              <Button
                title="Load More"
                variant="outline"
                size="md"
                loading={loadingMore}
                onPress={() => loadHistory({ pageNum: page + 1, append: true })}
                style={styles.loadMoreBtn}
              />
            ) : null
          }
        />
      )}

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete record?"
        message="This item will be permanently removed from your history."
        confirmLabel="Delete"
        destructive
        icon="trash-outline"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  mealsShortcut: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterLabelActive: {
    color: COLORS.white,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  pad: {
    padding: 18,
  },
  loadMoreBtn: {
    marginTop: 8,
    marginBottom: 12,
  },
});
