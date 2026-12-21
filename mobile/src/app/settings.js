import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { checkApiHealth } from '../services/api';
import ScreenHeader from '../components/ScreenHeader';
import InputField from '../components/InputField';
import Button from '../components/Button';
import ConfirmModal from '../components/ConfirmModal';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

export default function SettingsScreen() {
  const {
    goals,
    settings,
    updateGoals,
    updateSettings,
    removeAccount,
    handleUnauthorized,
  } = useAuth();

  const [calories, setCalories] = useState(String(goals?.calories ?? 2000));
  const [protein, setProtein] = useState(String(goals?.protein ?? 100));
  const [carbohydrates, setCarbohydrates] = useState(
    String(goals?.carbohydrates ?? 250)
  );
  const [fat, setFat] = useState(String(goals?.fat ?? 65));
  const [savingGoals, setSavingGoals] = useState(false);

  const [checkingApi, setCheckingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveGoals = async () => {
    const nextGoals = {
      calories: Math.max(500, Math.round(Number(calories) || 2000)),
      protein: Math.max(10, Math.round(Number(protein) || 100)),
      carbohydrates: Math.max(20, Math.round(Number(carbohydrates) || 250)),
      fat: Math.max(10, Math.round(Number(fat) || 65)),
    };

    setSavingGoals(true);
    try {
      await updateGoals(nextGoals);
      setCalories(String(nextGoals.calories));
      setProtein(String(nextGoals.protein));
      setCarbohydrates(String(nextGoals.carbohydrates));
      setFat(String(nextGoals.fat));
      Alert.alert('Goals Saved', 'Your daily nutrition targets are updated.');
    } finally {
      setSavingGoals(false);
    }
  };

  const handleCheckHealth = async () => {
    setCheckingApi(true);
    setApiStatus(null);
    try {
      const res = await checkApiHealth();
      setApiStatus({ ok: true, message: res?.message || 'API is online.' });
    } catch (err) {
      setApiStatus({
        ok: false,
        message: err?.message || 'Unable to reach server.',
      });
    } finally {
      setCheckingApi(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await removeAccount();
      setShowDeleteModal(false);
      router.replace('/(auth)/login');
    } catch (err) {
      setShowDeleteModal(false);
      if (await handleUnauthorized(err)) return;
      Alert.alert('Error', err?.message || 'Unable to delete account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="App Settings" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily Nutrition Goals */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily Nutrition Targets</Text>
          <Text style={styles.cardSub}>
            Stored locally on your device to calculate dashboard progress rings.
          </Text>

          <View style={styles.row}>
            <View style={styles.half}>
              <InputField
                label="Calories (kcal)"
                value={calories}
                onChangeText={setCalories}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.half}>
              <InputField
                label="Protein (g)"
                value={protein}
                onChangeText={setProtein}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.half}>
              <InputField
                label="Carbs (g)"
                value={carbohydrates}
                onChangeText={setCarbohydrates}
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.half}>
              <InputField
                label="Fat (g)"
                value={fat}
                onChangeText={setFat}
                keyboardType="number-pad"
              />
            </View>
          </View>

          <Button
            title="Save Targets"
            icon="checkmark-outline"
            size="md"
            loading={savingGoals}
            onPress={handleSaveGoals}
          />
        </View>

        {/* Preferences */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Preferences</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={styles.switchLabel}>Auto-save scans to history</Text>
              <Text style={styles.switchDesc}>
                Automatically record recognized foods and barcodes in history.
              </Text>
            </View>
            <Switch
              value={Boolean(settings?.autoSaveScans)}
              onValueChange={(val) => updateSettings({ autoSaveScans: val })}
              trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
              thumbColor={settings?.autoSaveScans ? COLORS.primary : '#f4f3f4'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={styles.switchLabel}>Camera flash by default</Text>
              <Text style={styles.switchDesc}>
                Start the food scanner with torch enabled.
              </Text>
            </View>
            <Switch
              value={Boolean(settings?.useFlashByDefault)}
              onValueChange={(val) => updateSettings({ useFlashByDefault: val })}
              trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
              thumbColor={settings?.useFlashByDefault ? COLORS.primary : '#f4f3f4'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={styles.switchInfo}>
              <Text style={styles.switchLabel}>In-app daily tips</Text>
              <Text style={styles.switchDesc}>
                Show daily nutrition tips in your dashboard updates.
              </Text>
            </View>
            <Switch
              value={Boolean(settings?.notificationsEnabled)}
              onValueChange={(val) =>
                updateSettings({ notificationsEnabled: val })
              }
              trackColor={{ false: COLORS.border, true: COLORS.primaryBorder }}
              thumbColor={
                settings?.notificationsEnabled ? COLORS.primary : '#f4f3f4'
              }
            />
          </View>
        </View>

        {/* Server Status */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Connection & About</Text>
          <Text style={styles.cardSub}>
            FoodScan Mobile v1.0.0 · Connected to FoodScan Cloud API
          </Text>

          <Button
            title="Check API Connection"
            variant="outline"
            size="md"
            icon="pulse-outline"
            loading={checkingApi}
            onPress={handleCheckHealth}
          />

          {apiStatus ? (
            <View
              style={[
                styles.statusBox,
                apiStatus.ok ? styles.statusOk : styles.statusErr,
              ]}
            >
              <Ionicons
                name={apiStatus.ok ? 'checkmark-circle' : 'alert-circle'}
                size={17}
                color={apiStatus.ok ? COLORS.primaryDark : COLORS.error}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: apiStatus.ok ? COLORS.primaryDark : COLORS.error },
                ]}
              >
                {apiStatus.message}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Danger Zone */}
        <View style={styles.dangerCard}>
          <Text style={styles.dangerTitle}>Danger Zone</Text>
          <Text style={styles.dangerSub}>
            Deleting your account permanently removes your profile, scans, meals,
            and saved foods from FoodScan.
          </Text>
          <Button
            title="Delete Account"
            variant="dangerOutline"
            size="md"
            icon="trash-outline"
            onPress={() => setShowDeleteModal(true)}
          />
        </View>
      </ScrollView>

      <ConfirmModal
        visible={showDeleteModal}
        title="Delete your account?"
        message="This action cannot be undone. All your data will be permanently deleted."
        confirmLabel="Delete Forever"
        destructive
        icon="warning-outline"
        loading={deletingAccount}
        onConfirm={handleDeleteAccount}
        onCancel={() => setShowDeleteModal(false)}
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
    padding: 18,
    paddingBottom: 34,
    gap: 14,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
    marginBottom: 14,
    lineHeight: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  switchInfo: {
    flex: 1,
    paddingRight: 12,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  switchDesc: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 17,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.borderLight,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
  },
  statusOk: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  statusErr: {
    backgroundColor: COLORS.errorSoft,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 7,
    flex: 1,
  },
  dangerCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
  },
  dangerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.error,
  },
  dangerSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 18,
  },
});
