import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { router } from 'expo-router';
import {
  addRecentRecipe,
  clearAuthToken,
  clearRecentRecipes,
  clearUserCache,
  getAppSettings,
  getAuthToken,
  getCuisinePreferences,
  getOnboardingDone,
  getRecentRecipes,
  getUserCache,
  saveAppSettings,
  saveAuthToken,
  saveCuisinePreferences,
  saveUserCache,
  setOnboardingDone,
} from '../services/storage';
import {
  deleteUserAccount,
  fetchCurrentUser,
  loginAccount,
  registerAccount,
  updateUserProfile,
} from '../services/authService';
import { DEFAULT_SETTINGS } from '../constants/theme';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [cuisinePreferences, setCuisinePreferences] = useState([]);
  const [recentRecipes, setRecentRecipes] = useState([]);
  const [recipesRefreshKey, setRecipesRefreshKey] = useState(0);

  const triggerRecipesRefresh = useCallback(() => {
    setRecipesRefreshKey((prev) => prev + 1);
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    setRecentRecipes([]);
    await Promise.all([
      clearAuthToken(),
      clearUserCache(),
      clearRecentRecipes(),
    ]);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const [
          storedToken,
          cachedUser,
          onboarded,
          storedSettings,
          storedCuisines,
          storedRecent,
        ] = await Promise.all([
          getAuthToken(),
          getUserCache(),
          getOnboardingDone(),
          getAppSettings(),
          getCuisinePreferences(),
          getRecentRecipes(),
        ]);

        if (!mounted) return;

        setHasCompletedOnboarding(onboarded);
        setSettings(storedSettings);
        setCuisinePreferences(storedCuisines);
        setRecentRecipes(storedRecent);

        if (storedToken) {
          setToken(storedToken);
          if (cachedUser) {
            setUser(cachedUser);
          }

          try {
            const meResponse = await fetchCurrentUser(storedToken);
            const meUser = meResponse?.data?.user;
            if (mounted && meUser) {
              const merged = {
                ...(cachedUser || {}),
                id: meUser.id || cachedUser?.id,
                email: meUser.email || cachedUser?.email,
                ...(meUser.name ? { name: meUser.name } : {}),
                ...(meUser.profileImage !== undefined
                  ? { profileImage: meUser.profileImage }
                  : {}),
                ...(Array.isArray(meUser.cuisinePreferences)
                  ? { cuisinePreferences: meUser.cuisinePreferences }
                  : {}),
              };
              setUser(merged);
              await saveUserCache(merged);

              if (
                Array.isArray(meUser.cuisinePreferences) &&
                meUser.cuisinePreferences.length > 0
              ) {
                setCuisinePreferences(meUser.cuisinePreferences);
                await saveCuisinePreferences(meUser.cuisinePreferences);
              }
            }
          } catch (err) {
            if (mounted && err?.status === 401) {
              await logout();
            }
          }
        }
      } finally {
        if (mounted) {
          setIsHydrated(true);
        }
      }
    }

    hydrate();

    return () => {
      mounted = false;
    };
  }, [logout]);

  const login = useCallback(async ({ email, password }) => {
    const response = await loginAccount({ email, password });
    const nextToken = response?.data?.token;
    const nextUser = response?.data?.user;

    if (!nextToken || !nextUser) {
      throw new Error('Invalid login response from FoodScan server.');
    }

    setToken(nextToken);
    setUser(nextUser);
    await Promise.all([saveAuthToken(nextToken), saveUserCache(nextUser)]);

    if (Array.isArray(nextUser.cuisinePreferences)) {
      setCuisinePreferences(nextUser.cuisinePreferences);
      await saveCuisinePreferences(nextUser.cuisinePreferences);
    }

    return nextUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    const response = await registerAccount({ name, email, password });
    const nextToken = response?.data?.token;
    const nextUser = response?.data?.user;

    if (!nextToken || !nextUser) {
      throw new Error('Invalid registration response from FoodScan server.');
    }

    setToken(nextToken);
    setUser(nextUser);
    await Promise.all([saveAuthToken(nextToken), saveUserCache(nextUser)]);
    return nextUser;
  }, []);

  const updateProfile = useCallback(
    async (updates) => {
      if (!token) {
        throw new Error('You must be signed in to update your profile.');
      }
      const response = await updateUserProfile(token, updates);
      const updated = response?.data;
      const merged = {
        ...(user || {}),
        ...(updated || {}),
        id: updated?._id || updated?.id || user?.id,
      };
      setUser(merged);
      await saveUserCache(merged);
      return merged;
    },
    [token, user]
  );

  const removeAccount = useCallback(async () => {
    if (!token) {
      throw new Error('You must be signed in to delete your account.');
    }
    await deleteUserAccount(token);
    await logout();
  }, [token, logout]);

  const completeOnboarding = useCallback(async () => {
    setHasCompletedOnboarding(true);
    await setOnboardingDone(true);
  }, []);

  const updateSettings = useCallback(
    async (partial) => {
      const merged = { ...settings, ...partial };
      const saved = await saveAppSettings(merged);
      setSettings(saved);
      return saved;
    },
    [settings]
  );

  const updateCuisinePreferences = useCallback(
    async (nextCuisines) => {
      const saved = await saveCuisinePreferences(nextCuisines);
      setCuisinePreferences(saved);
      if (token) {
        try {
          const response = await updateUserProfile(token, {
            cuisinePreferences: saved,
          });
          const updated = response?.data;
          if (updated) {
            const merged = {
              ...(user || {}),
              ...(updated || {}),
              id: updated?._id || updated?.id || user?.id,
            };
            setUser(merged);
            await saveUserCache(merged);
          }
        } catch {
          // Keep local preference if server is temporarily unavailable or not yet deployed
        }
      }
      return saved;
    },
    [token, user]
  );

  const recordRecentRecipe = useCallback(async (recipe) => {
    const next = await addRecentRecipe(recipe);
    setRecentRecipes(next);
    return next;
  }, []);

  const handleUnauthorized = useCallback(
    async (err) => {
      if (err?.status === 401) {
        await logout();
        router.replace('/(auth)/login');
        return true;
      }
      return false;
    },
    [logout]
  );

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token),
      isHydrated,
      hasCompletedOnboarding,
      settings,
      cuisinePreferences,
      recentRecipes,
      recipesRefreshKey,
      login,
      register,
      logout,
      handleUnauthorized,
      updateProfile,
      removeAccount,
      completeOnboarding,
      updateSettings,
      updateCuisinePreferences,
      recordRecentRecipe,
      triggerRecipesRefresh,
      // Kept as a no-op alias during parallel transition
      triggerDashboardRefresh: triggerRecipesRefresh,
    }),
    [
      token,
      user,
      isHydrated,
      hasCompletedOnboarding,
      settings,
      cuisinePreferences,
      recentRecipes,
      recipesRefreshKey,
      login,
      register,
      logout,
      handleUnauthorized,
      updateProfile,
      removeAccount,
      completeOnboarding,
      updateSettings,
      updateCuisinePreferences,
      recordRecentRecipe,
      triggerRecipesRefresh,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
