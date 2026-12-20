import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import {
  createScanRecord,
  recognizeFoodImage,
  recognizeMealImage,
} from '../services/scanService';
import Button from '../components/Button';
import { COLORS, RADIUS } from '../constants/theme';

export default function FoodScanScreen() {
  const { token, settings, triggerDashboardRefresh, handleUnauthorized } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState('food'); // 'food' | 'meal'
  const [flashOn, setFlashOn] = useState(Boolean(settings?.useFlashByDefault));
  const [analyzing, setAnalyzing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const cameraRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
        setCameraReady(false);
      };
    }, [])
  );

  const handleRequestCamera = async () => {
    if (permission && !permission.canAskAgain) {
      await Linking.openSettings();
      return;
    }
    const res = await requestPermission();
    if (!res?.granted && res?.canAskAgain === false) {
      Alert.alert(
        'Camera Permission Required',
        'Please enable Camera permission for FoodScan in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
    }
  };

  const normalizeImageToJpeg = async (uri) => {
    try {
      const manipulated = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1024 } }],
        {
          compress: 0.78,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      return manipulated.uri;
    } catch {
      return uri;
    }
  };

  const runRecognition = async (rawUri) => {
    if (!token) {
      Alert.alert('Sign in required', 'Please log in to scan foods.');
      router.replace('/(auth)/login');
      return;
    }

    setErrorMsg('');
    setAnalyzing(true);
    try {
      const jpegUri = await normalizeImageToJpeg(rawUri);
      const response =
        mode === 'meal'
          ? await recognizeMealImage(token, jpegUri)
          : await recognizeFoodImage(token, jpegUri);

      const data = response?.data;
      if (!data) {
        throw new Error('No recognition result returned by the server.');
      }

      const remoteImage =
        typeof (data.imageUrl || data.image) === 'string' &&
        (data.imageUrl || data.image).startsWith('http')
          ? data.imageUrl || data.image
          : null;

      if (settings?.autoSaveScans) {
        try {
          await createScanRecord(token, {
            scanType: mode === 'meal' ? 'meal' : 'food',
            inputValue: null,
            image: remoteImage,
            result: {
              name: mode === 'meal' ? data.mealName : data.name,
              brand: null,
              description: data.description || null,
              category:
                mode === 'meal'
                  ? data.mealType || 'meal'
                  : data.category || null,
            },
            source: 'ai',
            status: 'successful',
          });
          triggerDashboardRefresh();
        } catch {
          // Non-fatal: still display recognition result even if history save fails
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );

      router.push({
        pathname: '/recognition-result',
        params: {
          result: JSON.stringify({
            kind: mode === 'meal' ? 'ai_meal' : 'ai_food',
            source: 'ai',
            imageUri: remoteImage || jpegUri,
            data,
          }),
        },
      });
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      setErrorMsg(
        err?.message || 'Unable to recognize this image. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCapture = async () => {
    if (!cameraRef.current || analyzing) return;
    if (!cameraReady) {
      setErrorMsg('Camera is still starting up. Please wait a moment.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });
      if (photo?.uri) {
        await runRecognition(photo.uri);
      }
    } catch {
      setErrorMsg('Failed to capture photo. Please try again.');
    }
  };

  const handlePickGallery = async () => {
    if (analyzing) return;
    setErrorMsg('');

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Gallery Access Needed',
          'Please allow photo library access in your device settings to select a food photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        await runRecognition(result.assets[0].uri);
      }
    } catch {
      setErrorMsg('Unable to open your photo library.');
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.permissionScreen}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionScreen}>
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(tabs)/home')
          }
          style={styles.permClose}
        >
          <Ionicons name="close" size={24} color={COLORS.text} />
        </Pressable>

        <View style={styles.permCard}>
          <View style={styles.permIconCircle}>
            <Ionicons name="camera-outline" size={38} color={COLORS.primary} />
          </View>
          <Text style={styles.permTitle}>Camera Access Needed</Text>
          <Text style={styles.permMessage}>
            FoodScan uses your camera to identify foods and scan product barcodes.
            You can also choose an existing photo from your gallery.
          </Text>
          <Button
            title={
              permission.canAskAgain === false
                ? 'Open Device Settings'
                : 'Enable Camera'
            }
            icon="camera"
            onPress={handleRequestCamera}
            style={styles.permBtn}
          />
          <Button
            title="Choose from Gallery"
            variant="outline"
            icon="images-outline"
            onPress={handlePickGallery}
            style={styles.permBtnSecondary}
          />
          <Button
            title="Enter Barcode Manually"
            variant="ghost"
            icon="barcode-outline"
            onPress={() => router.replace('/barcode-scan')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {isFocused ? (
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
          active={isFocused}
          enableTorch={flashOn}
          onCameraReady={() => {
            setCameraReady(true);
            setErrorMsg('');
          }}
          onMountError={(event) => {
            setCameraReady(false);
            setErrorMsg(
              event?.message || 'Camera failed to start on this device.'
            );
          }}
        />
      ) : null}

      {/* Dim Overlay + Top/Bottom Controls */}
      <SafeAreaView style={styles.overlay}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)/home')
            }
            accessibilityLabel="Close scanner"
            style={styles.circleBtn}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </Pressable>

          <Text style={styles.topTitle}>
            {mode === 'meal' ? 'Scan Meal' : 'Scan Food'}
          </Text>

          <Pressable
            onPress={() => setFlashOn((prev) => !prev)}
            accessibilityLabel={flashOn ? 'Turn off flash' : 'Turn on flash'}
            style={[styles.circleBtn, flashOn && styles.circleBtnActive]}
          >
            <Ionicons
              name={flashOn ? 'flash' : 'flash-outline'}
              size={21}
              color={flashOn ? COLORS.primaryDark : COLORS.white}
            />
          </Pressable>
        </View>

        {/* Center Frame */}
        <View style={styles.frameContainer}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {analyzing ? (
              <View style={styles.analyzingBox}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.analyzingTitle}>
                  Analyzing {mode === 'meal' ? 'meal' : 'food'}...
                </Text>
                <Text style={styles.analyzingSub}>
                  Identifying visible items & portions
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.hintText}>
            {mode === 'meal'
              ? 'Frame the entire plate for best meal detection'
              : 'Center the food inside the green frame'}
          </Text>

          {errorMsg ? (
            <View style={styles.errorPill}>
              <Ionicons name="alert-circle" size={16} color={COLORS.white} />
              <Text style={styles.errorPillText}>{errorMsg}</Text>
            </View>
          ) : null}
        </View>

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          <View style={styles.shutterRow}>
            <Pressable
              onPress={handlePickGallery}
              disabled={analyzing}
              accessibilityLabel="Pick photo from gallery"
              style={styles.sideAction}
            >
              <Ionicons name="images-outline" size={24} color={COLORS.white} />
            </Pressable>

            <Pressable
              onPress={handleCapture}
              disabled={analyzing}
              accessibilityLabel="Capture photo"
              style={({ pressed }) => [
                styles.shutterOuter,
                pressed && styles.shutterPressed,
                analyzing && styles.shutterDisabled,
              ]}
            >
              <View style={styles.shutterInner} />
            </Pressable>

            <Pressable
              onPress={() => router.replace('/barcode-scan')}
              disabled={analyzing}
              accessibilityLabel="Switch to barcode scanner"
              style={styles.sideAction}
            >
              <Ionicons name="barcode-outline" size={24} color={COLORS.white} />
            </Pressable>
          </View>

          {/* Mode Segmented Toggle */}
          <View style={styles.modeToggle}>
            <Pressable
              onPress={() => setMode('food')}
              style={[styles.modePill, mode === 'food' && styles.modePillActive]}
            >
              <Text
                style={[styles.modeText, mode === 'food' && styles.modeTextActive]}
              >
                Food
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setMode('meal')}
              style={[styles.modePill, mode === 'meal' && styles.modePillActive]}
            >
              <Text
                style={[styles.modeText, mode === 'meal' && styles.modeTextActive]}
              >
                Meal
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.replace('/barcode-scan')}
              style={styles.modePill}
            >
              <Text style={styles.modeText}>Barcode</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const CORNER_SIZE = 34;
const CORNER_THICKNESS = 4;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.cameraBg,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnActive: {
    backgroundColor: COLORS.primaryLight,
  },
  frameContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  scanFrame: {
    width: 268,
    height: 268,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: '#4ADE80',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: 18,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: 18,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: 18,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: 18,
  },
  analyzingBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    borderRadius: RADIUS.lg,
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: 'center',
  },
  analyzingTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 12,
  },
  analyzingSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    marginTop: 4,
  },
  hintText: {
    marginTop: 22,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  errorPill: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(220, 38, 38, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    maxWidth: '95%',
  },
  errorPillText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
    flexShrink: 1,
  },
  bottomControls: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  shutterRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  sideAction: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  shutterInner: {
    width: '100%',
    height: '100%',
    borderRadius: 34,
    backgroundColor: COLORS.white,
  },
  shutterPressed: {
    transform: [{ scale: 0.92 }],
  },
  shutterDisabled: {
    opacity: 0.5,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderRadius: RADIUS.pill,
    padding: 4,
  },
  modePill: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  modePillActive: {
    backgroundColor: COLORS.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.82)',
  },
  modeTextActive: {
    color: COLORS.white,
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  permClose: {
    position: 'absolute',
    top: 52,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permCard: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  permIconCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  permTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
  },
  permMessage: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
    marginBottom: 24,
  },
  permBtn: {
    marginBottom: 10,
  },
  permBtnSecondary: {
    marginBottom: 6,
  },
});
