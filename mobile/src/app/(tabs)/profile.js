import React, { useCallback, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { getSavedRecipes } from '../../services/savedRecipeService';
import ConfirmModal from '../../components/ConfirmModal';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { getInitials, isValidRemoteImage } from '../../utils/format';

export default function ProfileScreen() {
  const { user, token, logout, cuisinePreferences, recentRecipes } = useAuth();
  const [savedCount, setSavedCount] = useState(0);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const loadStats = useCallback(async () => {
    if (!token) return;
    try {
      const res = await getSavedRecipes(token);
      const count = res?.count ?? (Array.isArray(res?.data) ? res.data.length : 0);
      setSavedCount(count);
    } catch {
      // Saved-recipes endpoint may not be deployed yet
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
    router.replace('/(auth)/login');
  };

  const menuItems = [
    {
      key: 'edit-profile',
      label: 'My Profile',
      icon: 'person-outline',
      onPress: () => router.push('/edit-profile'),
    },
    {
      key: 'saved',
      label: 'Saved Recipes',
      icon: 'bookmark-outline',
      onPress: () => router.navigate('/(tabs)/saved'),
    },
    {
      key: 'cuisines',
      label: 'Cuisine Preferences',
      icon: 'restaurant-outline',
      onPress: () => router.push('/settings'),
    },
    {
      key: 'feedback',
      label: 'Feedback',
      icon: 'chatbox-ellipses-outline',
      onPress: () => router.push('/feedback'),
    },
    {
      key: 'settings',
      label: 'App Settings',
      icon: 'settings-outline',
      onPress: () => router.push('/settings'),
    },
    {
      key: 'help',
      label: 'Help & Support',
      icon: 'help-circle-outline',
      onPress: () =>
        router.push({
          pathname: '/feedback',
          params: { defaultType: 'bug_report' },
        }),
    },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Text style={styles.screenTitle}>Profile</Text>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Open Settings"
            style={styles.settingsBtn}
          >
            <Ionicons name="settings-outline" size={21} color={COLORS.text} />
          </Pressable>
        </View>

        <View style={styles.profileCard}>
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

          <Text style={styles.name}>{user?.name || 'FoodScan Member'}</Text>
          <Text style={styles.email}>{user?.email || ''}</Text>

          {cuisinePreferences.length > 0 ? (
            <View style={styles.statusBadge}>
              <Ionicons name="restaurant" size={12} color={COLORS.primary} />
              <Text style={styles.statusText}>
                {cuisinePreferences.slice(0, 3).join(' · ')}
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/settings')}
              style={styles.statusBadge}
            >
              <Ionicons name="add-circle-outline" size={13} color={COLORS.primary} />
              <Text style={styles.statusText}>Choose favourite cuisines</Text>
            </Pressable>
          )}

          <View style={styles.statsRow}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{savedCount}</Text>
              <Text style={styles.statLabel}>Saved</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{cuisinePreferences.length}</Text>
              <Text style={styles.statLabel}>Cuisines</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{recentRecipes.length}</Text>
              <Text style={styles.statLabel}>Explored</Text>
            </View>
          </View>
        </View>

        <View style={styles.menuCard}>
          {menuItems.map((item, idx) => (
            <Pressable
              key={item.key}
              onPress={item.onPress}
              style={({ pressed }) => [
                styles.menuRow,
                idx < menuItems.length - 1 && styles.menuBorder,
                pressed && styles.menuPressed,
              ]}
            >
              <View style={styles.menuIconWrap}>
                <Ionicons
                  name={item.icon}
                  size={20}
                  color={COLORS.primaryDark}
                />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textSubtle}
              />
            </Pressable>
          ))}

          <Pressable
            onPress={() => setShowLogoutConfirm(true)}
            style={({ pressed }) => [
              styles.menuRow,
              styles.logoutRow,
              pressed && styles.menuPressed,
            ]}
          >
            <View style={styles.logoutIconWrap}>
              <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
            </View>
            <Text style={styles.logoutLabel}>Log Out</Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSubtle}
            />
          </Pressable>
        </View>

        <Text style={styles.versionText}>FoodScan · Recipe Discovery v1.0</Text>
      </ScrollView>

      <ConfirmModal
        visible={showLogoutConfirm}
        title="Log out?"
        message="You will need to sign in again to access your saved recipes."
        confirmLabel="Log Out"
        destructive
        icon="log-out-outline"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 30,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  screenTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  settingsBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  avatarRing: {
    width: 92,
    height: 92,
    borderRadius: 46,
    padding: 3,
    backgroundColor: COLORS.primaryLight,
    marginBottom: 12,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 43,
  },
  avatarFallback: {
    flex: 1,
    borderRadius: 43,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.white,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  email: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
    marginLeft: 5,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    width: '100%',
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: COLORS.borderLight,
  },
  menuCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    marginTop: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  logoutRow: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderLight,
  },
  menuPressed: {
    backgroundColor: COLORS.primarySoft,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  logoutIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
  },
  logoutLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.error,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textSubtle,
    marginTop: 20,
  },
});
