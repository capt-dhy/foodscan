import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { createScanRecord, lookupBarcode } from '../services/scanService';
import Button from '../components/Button';
import { COLORS, RADIUS } from '../constants/theme';

const SUPPORTED_BARCODES = [
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code128',
  'code39',
  'qr',
];

export default function BarcodeScanScreen() {
  const { token, settings, triggerDashboardRefresh, handleUnauthorized } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [flashOn, setFlashOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const lockedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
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

  const handleLookup = async (rawCode) => {
    const barcode = String(rawCode || '').trim();
    if (!barcode || loading) return;
    if (!token) {
      Alert.alert('Sign in required', 'Please log in to look up barcodes.');
      router.replace('/(auth)/login');
      return;
    }

    lockedRef.current = true;
    setLoading(true);
    setErrorMsg('');

    try {
      const response = await lookupBarcode(token, barcode);
      const data = response?.data;

      if (!data?.found || !data?.product) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
          () => {}
        );

        if (settings?.autoSaveScans) {
          createScanRecord(token, {
            scanType: 'barcode',
            inputValue: barcode,
            source: 'open_food_facts',
            status: 'not_found',
            result: { name: `Barcode ${barcode}` },
          }).catch(() => {});
        }

        setErrorMsg(
          data?.message || `No product found for barcode "${barcode}".`
        );
        setTimeout(() => {
          lockedRef.current = false;
        }, 1200);
        return;
      }

      const product = data.product;

      if (settings?.autoSaveScans) {
        try {
          await createScanRecord(token, {
            scanType: 'barcode',
            inputValue: product.barcode || barcode,
            image: product.image || null,
            result: {
              name: product.name || 'Unknown product',
              brand: product.brand || null,
              description: product.ingredients || null,
              category: product.categories || null,
            },
            nutrition: product.nutrition || {},
            source: 'open_food_facts',
            status: 'successful',
          });
          triggerDashboardRefresh();
        } catch {
          // Non-fatal
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );

      router.push({
        pathname: '/recognition-result',
        params: {
          result: JSON.stringify({
            kind: 'barcode',
            source: 'open_food_facts',
            imageUri: product.image || null,
            data: product,
          }),
        },
      });

      setTimeout(() => {
        lockedRef.current = false;
      }, 1500);
    } catch (err) {
      if (await handleUnauthorized(err)) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      setErrorMsg(err?.message || 'Unable to look up barcode right now.');
      setTimeout(() => {
        lockedRef.current = false;
      }, 1200);
    } finally {
      setLoading(false);
    }
  };

  const onBarcodeScanned = ({ data }) => {
    if (lockedRef.current || loading || !data) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    handleLookup(data);
  };

  return (
    <View style={styles.container}>
      {permission?.granted && isFocused ? (
        <CameraView
          style={styles.camera}
          facing="back"
          active={isFocused}
          enableTorch={flashOn}
          barcodeScannerSettings={{ barcodeTypes: SUPPORTED_BARCODES }}
          onBarcodeScanned={loading ? undefined : onBarcodeScanned}
          onMountError={(event) => {
            setErrorMsg(
              event?.message || 'Camera failed to start on this device.'
            );
          }}
        />
      ) : null}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlayWrap}
      >
        <SafeAreaView style={styles.overlay}>
          {/* Top bar */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/(tabs)/home')
              }
              style={styles.circleBtn}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.white} />
            </Pressable>

            <Text style={styles.topTitle}>Scan Barcode</Text>

            <Pressable
              onPress={() => setFlashOn((prev) => !prev)}
              disabled={!permission?.granted}
              style={[styles.circleBtn, flashOn && styles.circleBtnActive]}
            >
              <Ionicons
                name={flashOn ? 'flash' : 'flash-outline'}
                size={21}
                color={flashOn ? COLORS.primaryDark : COLORS.white}
              />
            </Pressable>
          </View>

          {/* Center view */}
          <View style={styles.center}>
            {!permission?.granted ? (
              <View style={styles.permCard}>
                <Ionicons
                  name="barcode-outline"
                  size={44}
                  color={COLORS.primary}
                />
                <Text style={styles.permTitle}>Camera Permission Needed</Text>
                <Text style={styles.permText}>
                  Allow camera access to scan product barcodes automatically, or
                  enter a barcode number below.
                </Text>
                <Button
                  title={
                    permission && permission.canAskAgain === false
                      ? 'Open Device Settings'
                      : 'Enable Camera'
                  }
                  onPress={handleRequestCamera}
                  size="md"
                  style={styles.permBtn}
                />
              </View>
            ) : (
              <>
                <View style={styles.barcodeFrame}>
                  <View style={[styles.corner, styles.cTL]} />
                  <View style={[styles.corner, styles.cTR]} />
                  <View style={[styles.corner, styles.cBL]} />
                  <View style={[styles.corner, styles.cBR]} />
                  {loading ? (
                    <View style={styles.loadingPill}>
                      <ActivityIndicator size="small" color={COLORS.primary} />
                      <Text style={styles.loadingText}>Looking up product...</Text>
                    </View>
                  ) : (
                    <View style={styles.scanLine} />
                  )}
                </View>

                <Text style={styles.hint}>
                  Align the barcode inside the frame
                </Text>
              </>
            )}

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.white} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomArea}>
            {showManual || !permission?.granted ? (
              <View style={styles.manualCard}>
                <TextInput
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="Enter barcode (e.g., 3017620422003)"
                  placeholderTextColor={COLORS.textSubtle}
                  keyboardType="number-pad"
                  returnKeyType="search"
                  onSubmitEditing={() => handleLookup(manualCode)}
                  style={styles.manualInput}
                />
                <Pressable
                  onPress={() => handleLookup(manualCode)}
                  disabled={loading || !manualCode.trim()}
                  style={[
                    styles.lookupBtn,
                    (!manualCode.trim() || loading) && styles.lookupBtnDisabled,
                  ]}
                >
                  <Ionicons name="search" size={19} color={COLORS.white} />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => router.replace('/scan')}
                style={styles.modePill}
              >
                <Text style={styles.modeText}>Food Camera</Text>
              </Pressable>

              <Pressable
                onPress={() => setShowManual((prev) => !prev)}
                style={[styles.modePill, styles.modePillActive]}
              >
                <Text style={[styles.modeText, styles.modeTextActive]}>
                  {showManual ? 'Hide Input' : 'Type Barcode'}
                </Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  camera: { flex: 1 },
  overlayWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.cameraBg,
  },
  overlay: {
    flex: 1,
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
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnActive: {
    backgroundColor: COLORS.primaryLight,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  barcodeFrame: {
    width: 280,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderColor: '#4ADE80',
  },
  cTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 14,
  },
  cTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 14,
  },
  cBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 14,
  },
  cBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 14,
  },
  scanLine: {
    width: '86%',
    height: 2,
    backgroundColor: '#4ADE80',
    opacity: 0.85,
  },
  loadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.85)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  loadingText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },
  hint: {
    marginTop: 18,
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(220,38,38,0.9)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    maxWidth: '94%',
  },
  errorText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
    flexShrink: 1,
  },
  permCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  permText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
    marginBottom: 16,
  },
  permBtn: {
    marginTop: 2,
  },
  bottomArea: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  manualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: 6,
    paddingLeft: 14,
  },
  manualInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    height: 42,
  },
  lookupBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookupBtnDisabled: {
    opacity: 0.5,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderRadius: RADIUS.pill,
    padding: 4,
    alignSelf: 'center',
  },
  modePill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  modePillActive: {
    backgroundColor: COLORS.primary,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
  },
  modeTextActive: {
    color: COLORS.white,
  },
});
