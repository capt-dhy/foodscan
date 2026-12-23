import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import FoodScanLogo from '../components/FoodScanLogo';
import { COLORS, RADIUS } from '../constants/theme';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'discover',
    title: 'Discover Delicious Meals',
    description: 'Your next favourite meal is just a picture away.',
    image: require('../../assets/images/onboarding-nutrition.jpg'),
    buttonLabel: 'Next',
    showArrow: true,
  },
  {
    key: 'snap',
    title: 'Snap to Discover',
    description: "Take a photo of any dish, and we'll find its recipe.",
    image: require('../../assets/images/onboarding-scan.jpg'),
    buttonLabel: 'Next',
    showArrow: true,
  },
  {
    key: 'cook',
    title: 'Get Cooking',
    description: 'Find ingredients and step-by-step instructions.',
    image: require('../../assets/images/onboarding-healthy.jpg'),
    buttonLabel: 'Get Started',
    showArrow: false,
  },
];

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const listRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const finishTo = async (targetPath) => {
    await completeOnboarding();
    router.replace(targetPath);
  };

  const handlePrimaryPress = () => {
    if (activeIndex < SLIDES.length - 1) {
      const next = activeIndex + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setActiveIndex(next);
    } else {
      finishTo('/(auth)/register');
    }
  };

  const handleSecondaryPress = () => {
    finishTo('/(auth)/login');
  };

  const handleSkip = () => {
    finishTo('/(auth)/login');
  };

  const onMomentumEnd = (e) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    if (idx !== activeIndex && idx >= 0 && idx < SLIDES.length) {
      setActiveIndex(idx);
    }
  };

  const currentSlide = SLIDES[activeIndex];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <FoodScanLogo size={32} subtitle="See a dish. Discover how to make it." />
        {activeIndex < SLIDES.length - 1 ? (
          <Pressable onPress={handleSkip} hitSlop={10} style={styles.skipButton}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <Pressable onPress={handleSecondaryPress} hitSlop={10} style={styles.skipButton}>
            <Text style={styles.skipText}>Sign in</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={onMomentumEnd}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.imageContainer, { height: Math.min(height * 0.42, 300) }]}>
              <Image
                source={item.image}
                style={styles.image}
                resizeMode="contain"
              />
            </View>
            <View style={styles.textBlock}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          </View>
        )}
      />

      <View style={styles.controls}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.key}
              style={[
                styles.dot,
                idx === activeIndex && styles.dotActive,
              ]}
            />
          ))}
        </View>

        <Button
          title={currentSlide.buttonLabel}
          iconRight={currentSlide.showArrow ? 'arrow-forward' : undefined}
          onPress={handlePrimaryPress}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    minHeight: 72,
    paddingHorizontal: 20,
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipButton: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  skipText: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '700',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  imageContainer: {
    width: '100%',
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  description: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 22,
  },
  controls: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 0,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
});
