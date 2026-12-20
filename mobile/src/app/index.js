import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import FoodScanLogo from '../components/FoodScanLogo';
import { COLORS } from '../constants/theme';

const { width } = Dimensions.get('window');

export default function SplashScreen() {
  const { isHydrated, isAuthenticated, hasCompletedOnboarding } = useAuth();
  const insets = useSafeAreaInsets();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const navigatedRef = useRef(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    if (!isHydrated || navigatedRef.current) return;

    const timer = setTimeout(() => {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      if (isAuthenticated) {
        router.replace('/(tabs)/home');
      } else if (hasCompletedOnboarding) {
        router.replace('/(auth)/login');
      } else {
        router.replace('/onboarding');
      }
    }, 1150);

    return () => clearTimeout(timer);
  }, [isHydrated, isAuthenticated, hasCompletedOnboarding]);

  return (
    <View style={styles.root}>
      {/* Subtle organic background shapes matching FoodScan design reference */}
      <View style={styles.topAccentBlob} />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Animated.View
          style={[
            styles.brandSection,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <FoodScanLogo
            size={84}
            showWordmark
            subtitle="Scan · Know · Eat Healthy"
          />
          <Text style={styles.tagline}>
            Smarter food choices{'\n'}for a healthier you
          </Text>
        </Animated.View>

        <View style={styles.heroWrap}>
          <Image
            source={require('../../assets/images/splash-bowl.jpg')}
            style={styles.bowlImage}
            resizeMode="contain"
          />

          <Svg
            width={width}
            height={78}
            viewBox={`0 0 ${width} 78`}
            style={styles.waveBg}
          >
            <Path
              d={`M0 28 Q ${width * 0.5} -18, ${width} 32 L ${width} 78 L 0 78 Z`}
              fill="#F0FDF4"
            />
            <Path
              d={`M0 54 Q ${width * 0.5} 18, ${width} 56 L ${width} 78 L 0 78 Z`}
              fill="#DCFCE7"
              opacity="0.7"
            />
          </Svg>
        </View>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 24) }]}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Getting started...</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  topAccentBlob: {
    position: 'absolute',
    top: -90,
    right: -80,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: COLORS.primarySoft,
  },
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 32,
  },
  tagline: {
    marginTop: 22,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 23,
  },
  heroWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  waveBg: {
    marginTop: -6,
  },
  bowlImage: {
    width: Math.min(width * 0.72, 270),
    height: Math.min(width * 0.62, 230),
  },
  footer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DCFCE7',
    paddingBottom: 26,
    paddingTop: 10,
  },
  loadingText: {
    marginLeft: 10,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
});
