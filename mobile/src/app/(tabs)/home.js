import React, { useCallback, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getRecipeFeed } from '../../services/recipeService';
import RecipeBannerCarousel from '../../components/RecipeBannerCarousel';
import RecipeCard from '../../components/RecipeCard';
import RecipeStatus from '../../components/RecipeStatus';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import {
  getFirstName,
  getGreeting,
  getInitials,
  isValidRemoteImage,
} from '../../utils/format';

const CUISINE_SHORTCUTS = [
  { name: 'Nigerian', subtitle: 'Jollof, soups & grills', icon: 'flame-outline' },
  { name: 'West African', subtitle: 'Rich stews & spices', icon: 'leaf-outline' },
  { name: 'East African', subtitle: 'Hearty comfort dishes', icon: 'sunny-outline' },
  { name: 'North African', subtitle: 'Tagines & flatbreads', icon: 'sparkles-outline' },
  { name: 'Asian', subtitle: 'Wok, noodles & curries', icon: 'restaurant-outline' },
  { name: 'Italian', subtitle: 'Pasta & rustic classics', icon: 'pizza-outline' },
  { name: 'American', subtitle: 'Burgers, bakes & more', icon: 'fast-food-outline' },
  { name: 'Desserts', subtitle: 'Sweet treats & pastries', icon: 'ice-cream-outline' },
];

export default function HomeScreen() {
  const {
    token,
    user,
    cuisinePreferences,
    recentRecipes,
    handleUnauthorized,
    recordRecentRecipe,
    recipesRefreshKey,
  } = useAuth();

  const [query, setQuery] = useState('');
  const [feedRecipes, setFeedRecipes] = useState([]);
  const [feedStatus, setFeedStatus] = useState('loading'); // 'loading' | 'ready' | 'empty' | 'unavailable'
  const [feedMessage, setFeedMessage] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const firstName = getFirstName(user?.name || user?.email?.split('@')[0]);
  const fullName = user?.name || user?.email?.split('@')[0] || 'FoodScan Member';

  const loadFeed = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      if (isRefresh) setRefreshing(true);
      else setFeedStatus('loading');
      setFeedMessage('');

      try {
        const preferred =
          cuisinePreferences.length > 0
            ? cuisinePreferences
            : [...new Set(recentRecipes.map((r) => r.cuisine).filter(Boolean))];

        const res = await getRecipeFeed(token, {
          cuisines: preferred.slice(0, 5),
          limit: 12,
        });
        const list = Array.isArray(res?.data?.recipes)
          ? res.data.recipes
          : Array.isArray(res?.data)
            ? res.data
            : [];

        setFeedRecipes(list);
        setFeedStatus(list.length > 0 ? 'ready' : 'empty');
        if (list.length === 0) {
          setFeedMessage(
            'No featured dishes were returned yet. Try searching for a dish or snapping a photo.'
          );
        }
      } catch (err) {
        if (await handleUnauthorized(err)) return;
        setFeedRecipes([]);
        setFeedStatus('unavailable');
        setFeedMessage(
          err?.status === 404
            ? 'The recipe feed endpoint is not live on the server yet. You can still snap a dish or search recipes.'
            : err?.message || 'Unable to load featured recipes right now.'
        );
      } finally {
        setRefreshing(false);
      }
    },
    [token, cuisinePreferences, recentRecipes, handleUnauthorized]
  );

  useFocusEffect(
    useCallback(() => {
      loadFeed(false);
    }, [loadFeed, recipesRefreshKey])
  );

  const submitSearch = () => {
    const trimmed = query.trim();
    router.push({ pathname: '/recipe-results', params: { q: trimmed } });
  };

  const openRecipe = async (recipe) => {
    if (!recipe?.id) return;
    recordRecentRecipe(recipe).catch(() => {});
    router.push({ pathname: '/recipe-details', params: { id: recipe.id } });
  };

  const openCuisine = (cuisineName) => {
    router.push({
      pathname: '/recipe-results',
      params: { q: cuisineName, cuisine: cuisineName },
    });
  };

  const bannerRecipes = feedRecipes.slice(0, 4);
  const carouselRecipes = feedRecipes.length > 4 ? feedRecipes.slice(4) : feedRecipes;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Profile Header */}
        <View style={styles.header}>
          <Pressable
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            style={styles.profileRow}
          >
            <View style={styles.avatarRing}>
              {isValidRemoteImage(user?.profileImage) ? (
                <Image
                  source={{ uri: user.profileImage }}
                  style={styles.avatarImg}
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.initials}>
                    {getInitials(user?.name, user?.email)}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.profileText}>
              <Text style={styles.greetingSmall}>
                {getGreeting()}, {firstName}
              </Text>
              <Text numberOfLines={1} style={styles.userName}>
                {fullName}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityRole="button"
            accessibilityLabel="Cuisine preferences and settings"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Ionicons name="options-outline" size={20} color={COLORS.text} />
          </Pressable>
        </View>

        {/* Search Trigger */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={submitSearch}
            returnKeyType="search"
            placeholder="Search jollof rice, pasta, soup..."
            placeholderTextColor={COLORS.textSubtle}
            accessibilityLabel="Search recipes or dishes"
            style={styles.searchInput}
          />
          <Pressable
            onPress={submitSearch}
            accessibilityRole="button"
            accessibilityLabel="Search recipes"
          >
            <Ionicons
              name="arrow-forward-circle"
              size={26}
              color={COLORS.primary}
            />
          </Pressable>
        </View>

        {/* Personalised Banner Carousel */}
        {bannerRecipes.length > 0 ? (
          <View style={styles.bannerSection}>
            <RecipeBannerCarousel
              recipes={bannerRecipes}
              onPressRecipe={openRecipe}
            />
          </View>
        ) : (
          /* Snap-a-dish hero card when feed is empty/loading/unavailable */
          <Pressable
            onPress={() => router.push('/scan')}
            accessibilityRole="button"
            accessibilityLabel="Snap a dish to discover its recipe"
            style={({ pressed }) => [styles.snapHero, pressed && styles.pressed]}
          >
            <View style={styles.snapCopy}>
              <Text style={styles.eyebrow}>AI RECIPE DISCOVERY</Text>
              <Text style={styles.snapTitle}>See a dish. Snap it. Cook it.</Text>
              <Text style={styles.snapBody}>
                Take a photo of any meal to identify it and find matching recipes.
              </Text>
            </View>
            <View style={styles.snapIcon}>
              <Ionicons name="camera" size={24} color={COLORS.white} />
            </View>
          </Pressable>
        )}

        {/* Featured Dishes Horizontal Carousel */}
        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.sectionTitle}>
              {cuisinePreferences.length > 0
                ? 'Picked for You'
                : 'Featured Dishes'}
            </Text>
            <Text style={styles.sectionNote}>
              {cuisinePreferences.length > 0
                ? `Inspired by ${cuisinePreferences.slice(0, 2).join(' & ')}`
                : 'Curated Nigerian, African & global ideas'}
            </Text>
          </View>
          <Pressable
            onPress={() => router.navigate('/(tabs)/explore')}
            accessibilityRole="button"
          >
            <Text style={styles.seeAll}>See All</Text>
          </Pressable>
        </View>

        {feedStatus === 'loading' && !refreshing ? (
          <RecipeStatus type="loading" />
        ) : feedStatus === 'ready' && carouselRecipes.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carouselRow}
          >
            {carouselRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                compact
                onPress={() => openRecipe(recipe)}
              />
            ))}
          </ScrollView>
        ) : (
          <RecipeStatus
            type={feedStatus === 'empty' ? 'empty' : 'unavailable'}
            title={
              feedStatus === 'empty'
                ? 'No featured dishes yet'
                : 'Featured feed unavailable'
            }
            message={feedMessage}
            onRetry={() => loadFeed(true)}
          />
        )}

        {/* Recently Viewed (local activity) */}
        {recentRecipes.length > 0 ? (
          <>
            <View style={styles.sectionHead}>
              <View>
                <Text style={styles.sectionTitle}>Recently Explored</Text>
                <Text style={styles.sectionNote}>Jump back to dishes you viewed</Text>
              </View>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carouselRow}
            >
              {recentRecipes.slice(0, 6).map((recipe) => (
                <RecipeCard
                  key={`recent-${recipe.id}`}
                  recipe={recipe}
                  compact
                  onPress={() => openRecipe(recipe)}
                />
              ))}
            </ScrollView>
          </>
        ) : null}

        {/* Vertical Explore by Cuisine */}
        <View style={styles.sectionHead}>
          <View>
            <Text style={styles.sectionTitle}>Browse by Cuisine</Text>
            <Text style={styles.sectionNote}>
              Explore African favourites &amp; world kitchens
            </Text>
          </View>
          <Pressable
            onPress={() => router.navigate('/(tabs)/explore')}
            accessibilityRole="button"
          >
            <Text style={styles.seeAll}>Explore</Text>
          </Pressable>
        </View>

        <View style={styles.cuisineGrid}>
          {CUISINE_SHORTCUTS.map((item) => (
            <Pressable
              key={item.name}
              onPress={() => openCuisine(item.name)}
              style={({ pressed }) => [
                styles.cuisineCard,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Browse ${item.name} recipes`}
            >
              <View style={styles.cuisineIconWrap}>
                <Ionicons name={item.icon} size={18} color={COLORS.primaryDark} />
              </View>
              <View style={styles.cuisineCopy}>
                <Text numberOfLines={1} style={styles.cuisineName}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={styles.cuisineSub}>
                  {item.subtitle}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 34,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  profileRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 12,
  },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    padding: 2,
    backgroundColor: COLORS.primaryLight,
    marginRight: 12,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 21,
  },
  avatarFallback: {
    flex: 1,
    borderRadius: 21,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  profileText: {
    flex: 1,
  },
  greetingSmall: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  userName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  searchBox: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    color: COLORS.text,
    fontSize: 14,
  },
  bannerSection: {
    marginTop: 18,
    marginHorizontal: -20,
  },
  snapHero: {
    marginTop: 16,
    padding: 18,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  snapCopy: {
    flex: 1,
    paddingRight: 12,
  },
  eyebrow: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  snapTitle: {
    marginTop: 5,
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  snapBody: {
    marginTop: 4,
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  snapIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sectionNote: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  seeAll: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '700',
  },
  carouselRow: {
    gap: 12,
    paddingRight: 4,
  },
  cuisineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cuisineCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  cuisineIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cuisineCopy: {
    flex: 1,
  },
  cuisineName: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  cuisineSub: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.85,
  },
});
