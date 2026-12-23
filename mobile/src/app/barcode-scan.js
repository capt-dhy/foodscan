import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

const ZOOM_PRESETS = [
  { label: '1×', value: 0 },
  { label: '1.5×', value: 0.15 },
  { label: '2×', value: 0.35 },
];

const DUPLICATE_COOLDOWN_MS = 4000;

export default function BarcodeScanScreen() {
  const { token, settings, triggerDashboardRefresh, handleUnauthorized } =
    useAuth();
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const frameWidth = Math.round(Math.min(screenW * 0.84, 330));
  const frameHeight = Math.round(Math.min(screenH * 0.18, 150));
  const [permission, requestPermission] = useCameraPermissions();

  const [flashOn, setFlashOn] = useState(Boolean(settings?.useFlashByDefault));
  const [zoom, setZoom] = useState(0);
  const [manualCode, setManualCode] = useState('');
  const [showManual, setShowManual] = useState(false);

  const [scanState, setScanState] = useState('scanning'); // 'scanning' | 'detected' | 'loading' | 'error' | 'not_found'
  const [activeBarcode, setActiveBarcode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [guidanceText, setGuidanceText] = useState(
    'Centre the barcode inside the frame'
  );
  const [isFocused, setIsFocused] = useState(true);

  const lockedRef = useRef(false);
  const lastScannedRef = useRef({ code: '', at: 0 });
  const lookupTimeoutRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      setCameraReady(false);
      lockedRef.current = false;
      setScanState('scanning');
      setErrorMsg('');
      return () => {
        setIsFocused(false);
        if (lookupTimeoutRef.current) {
          clearTimeout(lookupTimeoutRef.current);
          lookupTimeoutRef.current = null;
        }
      };
    }, [])
  );

  // Contextual positioning guidance while searching
  useEffect(() => {
    if (
      !isFocused ||
      !permission?.granted ||
      !cameraReady ||
      scanState !== 'scanning'
    ) {
      return;
    }

    let seconds = 0;
    setGuidanceText('Centre the barcode inside the frame');

    const timer = setInterval(() => {
      seconds += 1;
      if (seconds === 3) {
        setGuidanceText('Move closer or try 1.5× zoom for small barcodes');
      } else if (seconds === 6) {
        setGuidanceText('Hold your phone steady to focus');
      } else if (seconds === 9) {
        setGuidanceText(
          flashOn
            ? 'Move slightly back or angle away from glare'
            : 'Improve lighting or tap the flash icon'
        );
      } else if (seconds >= 13) {
        seconds = 0;
        setGuidanceText('Centre the barcode inside the frame');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isFocused, permission?.granted, cameraReady, scanState, flashOn]);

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

  const resetScanner = useCallback(() => {
    lockedRef.current = false;
    setScanState('scanning');
    setErrorMsg('');
    setActiveBarcode('');
  }, []);

  const handleLookup = useCallback(
    async (rawCode, { isRetry = false } = {}) => {
      const barcode = String(rawCode || '').trim();
      if (!barcode) return;
      if (lockedRef.current && !isRetry) return;

      if (!token) {
        Alert.alert('Sign in required', 'Please log in to look up barcodes.');
        router.replace('/(auth)/login');
        return;
      }

      lockedRef.current = true;
      lastScannedRef.current = { code: barcode, at: Date.now() };
      setActiveBarcode(barcode);
      setErrorMsg('');
      setScanState('loading');

      try {
        const response = await lookupBarcode(token, barcode);
        const data = response?.data;

        if (!data?.found || !data?.product) {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Warning
          ).catch(() => {});

          if (settings?.autoSaveScans) {
            createScanRecord(token, {
              scanType: 'barcode',
              inputValue: barcode,
              source: 'open_food_facts',
              status: 'not_found',
              result: { name: `Barcode ${barcode}` },
            }).catch(() => {});
          }

          setScanState('not_found');
          setErrorMsg(
            data?.message || `No product found for barcode "${barcode}".`
          );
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
            // Non-fatal: still show product result
          }
        }

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});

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
      } catch (err) {
        if (await handleUnauthorized(err)) return;
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error
        ).catch(() => {});
        setScanState('error');
        setErrorMsg(err?.message || 'Unable to look up barcode right now.');
      }
    },
    [token, settings, triggerDashboardRefresh, handleUnauthorized]
  );

  const onBarcodeScanned = ({ data, bounds }) => {
    if (lockedRef.current || scanState !== 'scanning') return;
    const code = String(data || '').trim();
    if (!code) return;

    const now = Date.now();
    if (
      lastScannedRef.current.code === code &&
      now - lastScannedRef.current.at < DUPLICATE_COOLDOWN_MS
    ) {
      return;
    }

    lockedRef.current = true;
    lastScannedRef.current = { code, at: now };

    if (bounds?.size?.width && bounds.size.width < 36) {
      setGuidanceText('Barcode detected — hold steady');
    }

    setScanState('detected');
    setActiveBarcode(code);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    lookupTimeoutRef.current = setTimeout(() => {
      lookupTimeoutRef.current = null;
      handleLookup(code, { isRetry: true });
    }, 180);
  };

  const isBusy = scanState === 'detected' || scanState === 'loading';
  const showScanCallback =
    Boolean(permission?.granted) && isFocused && scanState === 'scanning';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {permission?.granted && isFocused ? (
        <CameraView
          style={styles.camera}
          facing="back"
          zoom={zoom}
          enableTorch={flashOn}
          barcodeScannerSettings={{ barcodeTypes: SUPPORTED_BARCODES }}
          onCameraReady={() => {
            setCameraReady(true);
            setErrorMsg('');
            setScanState('scanning');
          }}
          onBarcodeScanned={
            showScanCallback && cameraReady ? onBarcodeScanned : undefined
          }
          onMountError={(event) => {
            setCameraReady(false);
            setScanState('error');
            setErrorMsg(
              event?.message || 'Camera failed to start on this device.'
            );
          }}
        />
      ) : null}

      <View
        style={[
          styles.overlay,
          {
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
        pointerEvents="box-none"
      >
          {/* Top section */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() =>
                router.canGoBack()
                  ? router.back()
                  : router.replace('/(tabs)/home')
              }
              accessibilityLabel="Close barcode scanner"
              style={styles.circleBtn}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.white} />
            </Pressable>

            <Text style={styles.topTitle}>Scan Barcode</Text>

            <Pressable
              onPress={() => setFlashOn((prev) => !prev)}
              disabled={!permission?.granted}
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

          {/* Middle section */}
          <View style={styles.center} pointerEvents="box-none">
            {!permission ? (
              <View style={styles.permissionLoading}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.permissionLoadingText}>
                  Starting camera…
                </Text>
              </View>
            ) : !permission.granted ? (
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
                <View
                  style={[
                    styles.barcodeFrame,
                    { width: frameWidth, height: frameHeight },
                  ]}
                >
                  {scanState === 'detected' ? (
                    <View style={styles.statusPill}>
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color="#4ADE80"
                      />
                      <Text style={styles.statusText}>
                        Detected {activeBarcode}
                      </Text>
                    </View>
                  ) : null}

                  {scanState === 'loading' ? (
                    <View style={styles.statusPill}>
                      <ActivityIndicator size="small" color="#4ADE80" />
                      <Text style={styles.statusText}>
                        Looking up {activeBarcode}...
                      </Text>
                    </View>
                  ) : null}
                </View>

                {scanState === 'scanning' && cameraReady ? (
                  <View style={styles.guidancePill}>
                    <Ionicons name="scan-outline" size={14} color="#4ADE80" />
                    <Text style={styles.guidanceText}>{guidanceText}</Text>
                  </View>
                ) : null}

                {scanState === 'scanning' && !cameraReady ? (
                  <View style={styles.guidancePill}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                    <Text style={styles.guidanceText}>
                      Waiting for camera preview…
                    </Text>
                  </View>
                ) : null}

                {scanState === 'error' || scanState === 'not_found' ? (
                  <View style={styles.feedbackCard}>
                    <View style={styles.feedbackHeader}>
                      <Ionicons
                        name={
                          scanState === 'not_found'
                            ? 'help-circle'
                            : 'alert-circle'
                        }
                        size={18}
                        color={
                          scanState === 'not_found' ? COLORS.fat : COLORS.error
                        }
                      />
                      <Text style={styles.feedbackTitle}>
                        {scanState === 'not_found'
                          ? 'Product Not Found'
                          : 'Lookup Failed'}
                      </Text>
                    </View>
                    <Text style={styles.feedbackMsg}>{errorMsg}</Text>
                    <View style={styles.feedbackActions}>
                      {scanState === 'error' && activeBarcode ? (
                        <Pressable
                          onPress={() =>
                            handleLookup(activeBarcode, { isRetry: true })
                          }
                          style={styles.retryBtn}
                        >
                          <Ionicons
                            name="refresh"
                            size={15}
                            color={COLORS.white}
                          />
                          <Text style={styles.retryBtnText}>Retry</Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        onPress={resetScanner}
                        style={styles.scanAgainBtn}
                      >
                        <Text style={styles.scanAgainText}>Scan Another</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </View>

          {/* Bottom section */}
          <View style={styles.bottomArea}>
            {permission?.granted && cameraReady && scanState === 'scanning' ? (
              <View style={styles.zoomRow}>
                {ZOOM_PRESETS.map((preset) => {
                  const selected = zoom === preset.value;
                  return (
                    <Pressable
                      key={preset.label}
                      onPress={() => setZoom(preset.value)}
                      style={[
                        styles.zoomPill,
                        selected && styles.zoomPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.zoomText,
                          selected && styles.zoomTextActive,
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            {showManual || (permission && !permission.granted) ? (
              <View style={styles.manualCard}>
                <TextInput
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="Enter barcode (e.g., 3017620422003)"
                  placeholderTextColor={COLORS.textSubtle}
                  keyboardType="number-pad"
                  returnKeyType="search"
                  onSubmitEditing={() =>
                    handleLookup(manualCode, { isRetry: true })
                  }
                  style={styles.manualInput}
                />
                <Pressable
                  onPress={() => handleLookup(manualCode, { isRetry: true })}
                  disabled={isBusy || !manualCode.trim()}
                  style={[
                    styles.lookupBtn,
                    (!manualCode.trim() || isBusy) && styles.lookupBtnDisabled,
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
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.cameraBg,
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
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
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
    minHeight: 0,
  },
  barcodeFrame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.88)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  statusText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 8,
  },
  guidancePill: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  guidanceText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 7,
  },
  feedbackCard: {
    marginTop: 16,
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 16,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedbackTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
    marginLeft: 7,
  },
  feedbackMsg: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 6,
    lineHeight: 18,
  },
  feedbackActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  retryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  scanAgainBtn: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  scanAgainText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  permCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    maxWidth: 340,
  },
  permissionLoading: {
    alignItems: 'center',
    gap: 12,
  },
  permissionLoadingText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '600',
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
    paddingTop: 8,
    gap: 12,
    alignItems: 'stretch',
  },
  zoomRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: RADIUS.pill,
    padding: 3,
    gap: 4,
  },
  zoomPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  zoomPillActive: {
    backgroundColor: COLORS.white,
  },
  zoomText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  zoomTextActive: {
    color: COLORS.text,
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
