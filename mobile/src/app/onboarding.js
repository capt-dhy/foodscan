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
import { COLORS, RADIUS } from '../constants/theme';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'scan',
    title: 'Scan Your Food',
    description:
      'Use your camera or barcode scanner to identify foods and look up nutrition details in seconds.',
    image: require('../../assets/images/onboarding-scan.jpg'),
    buttonLabel: 'Next',
    showArrow: true,
    secondaryLabel: 'Skip for now',
  },
  {
    key: 'nutrition',
    title: 'Know the Nutrition',
    description:
      'Track calories, protein, carbs, fat, and key micronutrients clearly with verified database info.',
    image: require('../../assets/images/onboarding-nutrition.jpg'),
    buttonLabel: 'Next',
    showArrow: true,
    secondaryLabel: 'Skip for now',
  },
  {
    key: 'healthy',
    title: 'Eat Healthier',
    description:
      'Build lasting habits, save favorite foods, log daily meals, and make smarter choices every day.',
    image: require('../../assets/images/onboarding-healthy.jpg'),
    buttonLabel: 'Get Started',
    showArrow: false,
    secondaryLabel: 'Sign In',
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

  const onMomentumEnd = (e) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    if (idx !== activeIndex && idx >= 0 && idx < SLIDES.length) {
      setActiveIndex(idx);
    }
  };

  const currentSlide = SLIDES[activeIndex];

  return (
    <SafeAreaView style={styles.container}>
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
            <View style={styles.imageContainer}>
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

        <Pressable
          onPress={handleSecondaryPress}
          style={styles.secondaryLink}
          hitSlop={10}
        >
          <Text style={styles.secondaryText}>{currentSlide.secondaryLabel}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  imageContainer: {
    width: '100%',
    height: 310,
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
    paddingBottom: 24,
    paddingTop: 8,
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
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
  secondaryLink: {
    marginTop: 14,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primaryDark,
    textDecorationLine: 'underline',
  },
});
