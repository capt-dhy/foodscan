import React, { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import ScreenHeader from '../components/ScreenHeader';
import InputField from '../components/InputField';
import Button from '../components/Button';
import { validateEmail } from '../utils/validation';
import { getInitials, isValidRemoteImage } from '../utils/format';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

export default function EditProfileScreen() {
  const { user, updateProfile, handleUnauthorized } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [selectedImageUri, setSelectedImageUri] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission Needed',
          'Please allow photo library access to update your profile picture.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        const manipulated = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [{ resize: { width: 512 } }],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );
        setSelectedImageUri(manipulated.uri);
      }
    } catch {
      Alert.alert('Error', 'Unable to pick profile image.');
    }
  };

  const handleSave = async () => {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Name is required.';
    const emailErr = validateEmail(email);
    if (emailErr) nextErrors.email = emailErr;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        ...(selectedImageUri ? { imageUri: selectedImageUri } : {}),
      });
      Alert.alert('Profile Updated', 'Your profile changes have been saved.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Alert.alert('Update Failed', err?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScreenHeader title="My Profile" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.avatarWrap}>
            <Pressable
              onPress={handlePickPhoto}
              accessibilityLabel="Change profile photo"
              style={styles.avatarBtn}
            >
              {isValidRemoteImage(selectedImageUri || user?.profileImage) ? (
                <Image
                  source={{ uri: selectedImageUri || user?.profileImage }}
                  style={styles.avatarImg}
                />
              ) : (
                <View style={styles.avatar}>
                  <Text style={styles.initials}>{getInitials(name, email)}</Text>
                </View>
              )}
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={14} color={COLORS.white} />
              </View>
            </Pressable>
            <Text style={styles.avatarHint}>Tap photo to change</Text>
          </View>

          <View style={styles.card}>
            <InputField
              label="Full Name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors((e) => ({ ...e, name: undefined }));
              }}
              placeholder="Your name"
              icon="person-outline"
              error={errors.name}
            />

            <InputField
              label="Email Address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
              }}
              placeholder="you@example.com"
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />

            <Button
              title="Save Changes"
              icon="checkmark-circle-outline"
              loading={saving}
              onPress={handleSave}
              style={styles.saveBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 18,
  },
  avatarWrap: {
    alignItems: 'center',
    marginVertical: 14,
  },
  avatarBtn: {
    position: 'relative',
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  avatarImg: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.surfaceMuted,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryDark,
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.white,
  },
  avatarHint: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 8,
    fontWeight: '600',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  saveBtn: {
    marginTop: 8,
  },
});
