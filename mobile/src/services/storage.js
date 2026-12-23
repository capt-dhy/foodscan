import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_SETTINGS } from '../constants/theme';

const KEYS = {
  AUTH_TOKEN: 'foodscan_auth_token',
  USER_CACHE: 'foodscan_user_cache',
  ONBOARDING_DONE: 'foodscan_onboarding_done',
  APP_SETTINGS: 'foodscan_app_settings',
  CUISINE_PREFS: 'foodscan_cuisine_preferences',
  RECENT_RECIPES: 'foodscan_recent_recipes',
};

const MAX_RECENT_RECIPES = 12;
const isWeb = Platform.OS === 'web';

async function setSecureItem(key, value) {
  if (isWeb) {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getSecureItem(key) {
  if (isWeb) {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key) {
  if (isWeb) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveAuthToken(token) {
  if (!token) {
    await deleteSecureItem(KEYS.AUTH_TOKEN);
    return;
  }
  await setSecureItem(KEYS.AUTH_TOKEN, token);
}

export async function getAuthToken() {
  try {
    return await getSecureItem(KEYS.AUTH_TOKEN);
  } catch {
    return null;
  }
}

export async function clearAuthToken() {
  try {
    await deleteSecureItem(KEYS.AUTH_TOKEN);
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function saveUserCache(user) {
  if (!user) {
    await AsyncStorage.removeItem(KEYS.USER_CACHE);
    return;
  }
  await AsyncStorage.setItem(KEYS.USER_CACHE, JSON.stringify(user));
}

export async function getUserCache() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.USER_CACHE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function clearUserCache() {
  try {
    await AsyncStorage.removeItem(KEYS.USER_CACHE);
  } catch {
    // Ignore cleanup errors
  }
}

export async function setOnboardingDone(done = true) {
  await AsyncStorage.setItem(KEYS.ONBOARDING_DONE, done ? 'true' : 'false');
}

export async function getOnboardingDone() {
  try {
    const val = await AsyncStorage.getItem(KEYS.ONBOARDING_DONE);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function saveAppSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  await AsyncStorage.setItem(KEYS.APP_SETTINGS, JSON.stringify(merged));
  return merged;
}

export async function getAppSettings() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.APP_SETTINGS);
    return raw
      ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
      : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveCuisinePreferences(cuisines = []) {
  const clean = Array.isArray(cuisines)
    ? [...new Set(cuisines.map((c) => String(c || '').trim()).filter(Boolean))]
    : [];
  await AsyncStorage.setItem(KEYS.CUISINE_PREFS, JSON.stringify(clean));
  return clean;
}

export async function getCuisinePreferences() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.CUISINE_PREFS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getRecentRecipes() {
  try {
    const raw = await AsyncStorage.getItem(KEYS.RECENT_RECIPES);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addRecentRecipe(recipe) {
  if (!recipe?.id) return getRecentRecipes();
  const entry = {
    id: recipe.id,
    title: recipe.title || 'Recipe',
    imageUrl: recipe.imageUrl || recipe.image || null,
    cuisine: recipe.cuisine || null,
    category: recipe.category || null,
    viewedAt: new Date().toISOString(),
  };

  try {
    const existing = await getRecentRecipes();
    const next = [entry, ...existing.filter((r) => r.id !== entry.id)].slice(
      0,
      MAX_RECENT_RECIPES
    );
    await AsyncStorage.setItem(KEYS.RECENT_RECIPES, JSON.stringify(next));
    return next;
  } catch {
    return [entry];
  }
}

export async function clearRecentRecipes() {
  try {
    await AsyncStorage.removeItem(KEYS.RECENT_RECIPES);
  } catch {
    // Ignore cleanup errors
  }
}
