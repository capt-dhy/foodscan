import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import {
  clearAuthToken,
  clearUserCache,
  getAppSettings,
  getAuthToken,
  getDailyGoals,
  getOnboardingDone,
  getUserCache,
  saveAppSettings,
  saveAuthToken,
  saveDailyGoals,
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
import { DEFAULT_GOALS, DEFAULT_SETTINGS } from '../constants/theme';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [isHydrated, setIsHydrated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);

  const triggerDashboardRefresh = useCallback(() => {
    setDashboardRefreshKey((prev) => prev + 1);
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await Promise.all([clearAuthToken(), clearUserCache()]);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function hydrate() {
      try {
        const [storedToken, cachedUser, onboarded, storedGoals, storedSettings] =
          await Promise.all([
            getAuthToken(),
            getUserCache(),
            getOnboardingDone(),
            getDailyGoals(),
            getAppSettings(),
          ]);

        if (!mounted) return;

        setHasCompletedOnboarding(onboarded);
        setGoals(storedGoals);
        setSettings(storedSettings);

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
              };
              setUser(merged);
              await saveUserCache(merged);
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

  const updateGoals = useCallback(async (nextGoals) => {
    const saved = await saveDailyGoals(nextGoals);
    setGoals(saved);
    return saved;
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
      goals,
      settings,
      dashboardRefreshKey,
      login,
      register,
      logout,
      handleUnauthorized,
      updateProfile,
      removeAccount,
      completeOnboarding,
      updateGoals,
      updateSettings,
      triggerDashboardRefresh,
    }),
    [
      token,
      user,
      isHydrated,
      hasCompletedOnboarding,
      goals,
      settings,
      dashboardRefreshKey,
      login,
      register,
      logout,
      handleUnauthorized,
      updateProfile,
      removeAccount,
      completeOnboarding,
      updateGoals,
      updateSettings,
      triggerDashboardRefresh,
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
