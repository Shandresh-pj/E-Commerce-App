import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { SvkLogo } from '../../../design-system/logo/SvkLogo';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  PulseAuraDot,
  ScalePressable,
  ShimmerButton,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';

interface OnboardingSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  accentColor: string;
  badgeIcon: SvkIconName;
  badgeText: string;
  statLabel: string;
  statValue: string;
  renderIllustration: (size: number, isDark: boolean) => React.ReactNode;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: '1',
    eyebrow: 'CURATED TREASURES',
    title: 'Handpicked With Love',
    subtitle: 'Timeless finds tailored to your taste',
    description:
      'Explore an artisanal collection of luxury essentials, daily favorites, and verified originals crafted to elevate your lifestyle.',
    accentColor: BRAND_COLORS.primary,
    badgeIcon: 'sparkles',
    badgeText: 'Atelier Edit',
    statLabel: 'Verified Originals',
    statValue: '2,400+ Picks',
    renderIllustration: (size, isDark) => (
      <Svg width={size} height={size * 0.72} viewBox="0 0 300 216" fill="none">
        <Defs>
          <SvgGradient id="discoverHalo" x1="0" y1="0" x2="300" y2="216">
            <Stop
              offset="0%"
              stopColor={BRAND_COLORS.primaryHover}
              stopOpacity={isDark ? '0.32' : '0.16'}
            />
            <Stop
              offset="100%"
              stopColor={BRAND_COLORS.rose}
              stopOpacity={isDark ? '0.18' : '0.09'}
            />
          </SvgGradient>
          <SvgGradient id="goldShine" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={BRAND_COLORS.goldChampagne} />
            <Stop offset="100%" stopColor={BRAND_COLORS.gold} />
          </SvgGradient>
        </Defs>
        <Circle cx="150" cy="108" r="90" fill="url(#discoverHalo)" />
        <Circle
          cx="150"
          cy="108"
          r="72"
          stroke={isDark ? 'rgba(245,196,81,0.34)' : 'rgba(37,99,235,0.22)'}
          strokeWidth="1.4"
          strokeDasharray="6 6"
        />
        <Rect
          x="58"
          y="40"
          width="112"
          height="112"
          rx="22"
          fill={isDark ? 'rgba(13, 23, 48, 0.88)' : 'rgba(255, 255, 255, 0.94)'}
          stroke={
            isDark ? 'rgba(96, 165, 250, 0.45)' : 'rgba(37, 99, 235, 0.25)'
          }
          strokeWidth="2"
        />
        <Rect
          x="128"
          y="66"
          width="112"
          height="112"
          rx="22"
          fill={isDark ? 'rgba(19, 32, 64, 0.94)' : 'rgba(255, 255, 255, 0.98)'}
          stroke="url(#goldShine)"
          strokeWidth="2.2"
        />
        <Circle
          cx="184"
          cy="122"
          r="30"
          stroke="url(#goldShine)"
          strokeWidth="3.8"
        />
        <Path
          d="M 205 143 L 224 162"
          stroke="url(#goldShine)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <Line
          x1="78"
          y1="72"
          x2="112"
          y2="72"
          stroke={isDark ? BRAND_COLORS.primaryLight : BRAND_COLORS.primary}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Line
          x1="78"
          y1="86"
          x2="104"
          y2="86"
          stroke={isDark ? 'rgba(203,213,225,0.45)' : 'rgba(100,116,139,0.4)'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <Path
          d="M110 88l3.5 7 7 3.5-7 3.5-3.5 7-3.5-7-7-3.5 7-3.5 3.5-7z"
          fill={BRAND_COLORS.gold}
        />
      </Svg>
    ),
  },
  {
    id: '2',
    eyebrow: 'CHAMPAGNE PRIVILEGES',
    title: 'Instant Rewards & Care',
    subtitle: 'Effortless perks & silky checkout',
    description:
      'Unlock curated member offers, instant SVK Wallet cashbacks, and silky one-tap checkout protected by enterprise security.',
    accentColor: BRAND_COLORS.gold,
    badgeIcon: 'crown',
    badgeText: 'VIP Tier',
    statLabel: 'Member Savings',
    statValue: 'Up to 20% Off',
    renderIllustration: (size, isDark) => (
      <Svg width={size} height={size * 0.72} viewBox="0 0 300 216" fill="none">
        <Defs>
          <SvgGradient id="shieldHalo" x1="0" y1="0" x2="300" y2="216">
            <Stop
              offset="0%"
              stopColor={BRAND_COLORS.gold}
              stopOpacity={isDark ? '0.26' : '0.20'}
            />
            <Stop
              offset="100%"
              stopColor={BRAND_COLORS.primaryHover}
              stopOpacity={isDark ? '0.22' : '0.12'}
            />
          </SvgGradient>
          <SvgGradient id="boltGold" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={BRAND_COLORS.goldChampagne} />
            <Stop offset="100%" stopColor={BRAND_COLORS.gold} />
          </SvgGradient>
        </Defs>
        <Circle cx="150" cy="108" r="90" fill="url(#shieldHalo)" />
        <Path
          d="M 150 32 L 216 60 V 114 C 216 156 150 184 150 184 C 150 184 84 156 84 114 V 60 Z"
          fill={isDark ? 'rgba(13, 23, 48, 0.94)' : 'rgba(255, 255, 255, 0.97)'}
          stroke={isDark ? BRAND_COLORS.gold : BRAND_COLORS.primary}
          strokeWidth="2.4"
        />
        <Path
          d="M 156 68 L 128 114 H 154 L 144 150 L 176 104 H 150 Z"
          fill="url(#boltGold)"
        />
        <Path
          d="M74 56l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z"
          fill={BRAND_COLORS.gold}
        />
        <Circle cx="230" cy="136" r="5" fill={BRAND_COLORS.rose} />
      </Svg>
    ),
  },
  {
    id: '3',
    eyebrow: 'DELIVERED WITH CARE',
    title: 'Magic at Your Door',
    subtitle: 'Live journey tracking & push updates',
    description:
      'Enable Location & Push alerts so your parcel glides seamlessly to your doorstep with real-time ETAs and arrival updates.',
    accentColor: BRAND_COLORS.rose,
    badgeIcon: 'navigationRider',
    badgeText: '10-Min Live',
    statLabel: 'Location + Push',
    statValue: 'Live Tracking',
    renderIllustration: (size, isDark) => (
      <Svg width={size} height={size * 0.72} viewBox="0 0 300 216" fill="none">
        <Defs>
          <SvgGradient id="routeGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={BRAND_COLORS.primaryHover} />
            <Stop offset="50%" stopColor={BRAND_COLORS.rose} />
            <Stop offset="100%" stopColor={BRAND_COLORS.gold} />
          </SvgGradient>
        </Defs>
        <Circle
          cx="150"
          cy="108"
          r="88"
          fill={isDark ? 'rgba(59, 130, 246, 0.16)' : 'rgba(37, 99, 235, 0.10)'}
        />
        <Rect
          x="50"
          y="40"
          width="200"
          height="136"
          rx="22"
          fill={isDark ? 'rgba(13, 23, 48, 0.94)' : 'rgba(255, 255, 255, 0.97)'}
          stroke={
            isDark ? 'rgba(148, 163, 184, 0.22)' : 'rgba(37, 99, 235, 0.18)'
          }
          strokeWidth="2"
        />
        <Path
          d="M 78 138 Q 136 68 222 98"
          stroke="url(#routeGrad)"
          strokeWidth="4.2"
          strokeDasharray="7 6"
          fill="none"
        />
        <Circle cx="222" cy="98" r="18" fill="rgba(245, 196, 81, 0.24)" />
        <Circle cx="222" cy="98" r="8" fill={BRAND_COLORS.gold} />
        <Rect
          x="72"
          y="124"
          width="26"
          height="26"
          rx="8"
          fill={BRAND_COLORS.primary}
        />
        <Path
          d="M168 54l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5 2.5-5z"
          fill={BRAND_COLORS.rose}
        />
      </Svg>
    ),
  },
  {
    id: '4',
    eyebrow: 'THOUGHTFUL GIFTING',
    title: 'Wrapped With Warmth',
    subtitle: 'Signature notes & effortless returns',
    description:
      'Every order arrives wrapped in bespoke care with instant wishlist sharing, seasonal coupon surprises, and 24/7 concierge assistance.',
    accentColor: BRAND_COLORS.auroraViolet,
    badgeIcon: 'gift',
    badgeText: 'Pure Promise',
    statLabel: 'Client Care',
    statValue: '24/7 Priority',
    renderIllustration: (size, isDark) => (
      <Svg width={size} height={size * 0.72} viewBox="0 0 300 216" fill="none">
        <Defs>
          <SvgGradient id="giftHalo" x1="0" y1="0" x2="300" y2="216">
            <Stop
              offset="0%"
              stopColor={BRAND_COLORS.auroraViolet}
              stopOpacity={isDark ? '0.32' : '0.18'}
            />
            <Stop
              offset="100%"
              stopColor={BRAND_COLORS.rose}
              stopOpacity={isDark ? '0.24' : '0.12'}
            />
          </SvgGradient>
          <SvgGradient id="ribbonSilk" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={BRAND_COLORS.rose} />
            <Stop offset="100%" stopColor={BRAND_COLORS.gold} />
          </SvgGradient>
        </Defs>
        <Circle cx="150" cy="108" r="88" fill="url(#giftHalo)" />
        <Rect
          x="86"
          y="88"
          width="128"
          height="88"
          rx="18"
          fill={isDark ? 'rgba(13, 23, 48, 0.94)' : 'rgba(255, 255, 255, 0.97)'}
          stroke="url(#ribbonSilk)"
          strokeWidth="2.4"
        />
        <Rect
          x="76"
          y="64"
          width="148"
          height="30"
          rx="12"
          fill={isDark ? 'rgba(19, 32, 64, 0.98)' : BRAND_COLORS.lightTintIce}
          stroke="url(#ribbonSilk)"
          strokeWidth="2.4"
        />
        <Path d="M 150 64 V 176" stroke="url(#ribbonSilk)" strokeWidth="6" />
        <Path
          d="M 150 64 C 128 36, 98 48, 124 64"
          stroke={BRAND_COLORS.gold}
          strokeWidth="3.8"
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M 150 64 C 172 36, 202 48, 176 64"
          stroke={BRAND_COLORS.rose}
          strokeWidth="3.8"
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx="230" cy="54" r="5" fill={BRAND_COLORS.gold} />
        <Path
          d="M68 112l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z"
          fill={BRAND_COLORS.rose}
        />
      </Svg>
    ),
  },
];

const ParallaxSlide: React.FC<{
  item: OnboardingSlide;
  index: number;
  width: number;
  height: number;
  isLandscape: boolean;
  isSmallPhone: boolean;
  isDark: boolean;
  scrollX: SharedValue<number>;
  floatOffset: SharedValue<number>;
}> = ({
  item,
  index,
  width,
  height,
  isLandscape,
  isSmallPhone,
  isDark,
  scrollX,
  floatOffset,
}) => {
  const { tokens } = useTheme();
  const { fs } = useResponsive();

  const inputRange = [(index - 1) * width, index * width, (index + 1) * width];

  const illustrationStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollX.value,
      inputRange,
      [0.88, 1, 0.88],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollX.value,
      inputRange,
      [22, 0, 22],
      Extrapolation.CLAMP,
    );
    const rotateY = interpolate(
      scrollX.value,
      inputRange,
      [-9, 0, 9],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.38, 1, 0.38],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [
        { perspective: 950 },
        { scale },
        { translateY: translateY + floatOffset.value * 0.45 },
        { rotateY: `${rotateY}deg` },
      ],
    };
  });

  const badgeParallaxStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      scrollX.value,
      inputRange,
      [44, 0, -44],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0, 1, 0],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateX }],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      scrollX.value,
      inputRange,
      [42, 0, -42],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.24, 1, 0.24],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateX }],
    };
  });

  const illustSize = isLandscape
    ? Math.min(height * 0.46, 236)
    : Math.min(width * 0.72, isSmallPhone ? 220 : 276);

  return (
    <View style={[styles.slidePage, { width }]}>
      <ScrollView
        contentContainerStyle={[
          styles.slideScroll,
          isLandscape && styles.slideScrollLandscape,
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Framed Gallery Card per Slide */}
        <Animated.View
          style={[
            styles.stageCard,
            {
              backgroundColor: isDark
                ? tokens.surface.card
                : BRAND_COLORS.white,
              borderColor: isDark
                ? tokens.border.default
                : tokens.surface.glassBorder,
              shadowColor: isDark
                ? BRAND_COLORS.navy
                : BRAND_COLORS.primaryDeep,
              maxWidth: isLandscape ? 320 : 380,
            },
            illustrationStyle,
          ]}
        >
          <View style={styles.stageTopBar}>
            <View
              style={[
                styles.floatingStoryBadge,
                {
                  backgroundColor: tokens.brand.accentSoft,
                  borderColor: tokens.brand.accentBorder,
                },
              ]}
            >
              <PulseAuraDot size={6} color={item.accentColor} />
              <SvkIcon
                name={item.badgeIcon}
                size={12}
                color={tokens.brand.accent}
              />
              <Text
                style={[
                  styles.floatingBadgeText,
                  { color: tokens.brand.accent },
                ]}
              >
                {item.badgeText}
              </Text>
            </View>
            <Animated.View style={badgeParallaxStyle}>
              <Text
                style={[
                  styles.stageIndexHint,
                  { color: tokens.content.tertiary },
                ]}
              >
                0{index + 1}
              </Text>
            </Animated.View>
          </View>

          <View style={styles.illustrationCenter}>
            {item.renderIllustration(illustSize, isDark)}
          </View>

          <View
            style={[
              styles.stageFooterStrip,
              {
                borderTopColor: tokens.border.subtle,
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.03)'
                  : tokens.surface.base,
              },
            ]}
          >
            <Text
              style={[styles.statLabel, { color: tokens.content.tertiary }]}
            >
              {item.statLabel}
            </Text>
            <Text style={[styles.statValue, { color: tokens.content.primary }]}>
              {item.statValue}
            </Text>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.textWrapper,
            isLandscape && styles.textWrapperLandscape,
            textStyle,
          ]}
        >
          <View
            style={[
              styles.eyebrowPill,
              {
                backgroundColor: tokens.brand.accentSoft,
                borderColor: tokens.brand.accentBorder,
              },
            ]}
          >
            <Text style={[styles.eyebrowText, { color: tokens.brand.accent }]}>
              {item.eyebrow}
            </Text>
          </View>

          <Text
            style={[
              styles.slideTitle,
              {
                color: tokens.content.primary,
                fontSize: fs(isSmallPhone ? 24 : 28),
                textAlign: isLandscape ? 'left' : 'center',
              },
            ]}
          >
            {item.title}
          </Text>

          <Text
            style={[
              styles.slideSubtitle,
              {
                color: tokens.brand.accent,
                fontSize: fs(14),
                textAlign: isLandscape ? 'left' : 'center',
              },
            ]}
          >
            {item.subtitle}
          </Text>

          <Text
            style={[
              styles.slideDescription,
              {
                color: tokens.content.secondary,
                fontSize: fs(13.5),
                lineHeight: fs(20.5),
                textAlign: isLandscape ? 'left' : 'center',
              },
            ]}
          >
            {item.description}
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const AnimatedDot: React.FC<{
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  accentColor: string;
  onPress: () => void;
}> = ({ index, width, scrollX, accentColor, onPress }) => {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * width,
      index * width,
      (index + 1) * width,
    ];
    const dotWidth = interpolate(
      scrollX.value,
      inputRange,
      [8, 28, 8],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.38, 1, 0.38],
      Extrapolation.CLAMP,
    );
    return {
      width: dotWidth,
      opacity,
    };
  });

  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.85}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      accessibilityRole="button"
      accessibilityLabel={`Go to slide ${index + 1}`}
    >
      <Animated.View
        style={[styles.dot, { backgroundColor: accentColor }, dotStyle]}
      />
    </ScalePressable>
  );
};

export const OnboardingScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { width, height, isLandscape, isSmallPhone, isTablet, contentPadding } =
    useResponsive();
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const floatOffset = useSharedValue(0);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        floatOffset.value = withRepeat(
          withSequence(
            withTiming(-7, {
              duration: 2200,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(7, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          true,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [floatOffset]);

  const onScroll = useAnimatedScrollHandler({
    onScroll: event => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const ambientHaloStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      scrollX.value,
      SLIDES.map((_, idx) => idx * Math.max(1, width)),
      SLIDES.map(slide => slide.accentColor),
    );
    return {
      borderColor: color,
    };
  });

  const progressFillWidth = `${
    ((currentIndex + 1) / SLIDES.length) * 100
  }%` as const;

  const scrollToSlide = (idx: number) => {
    const bounded = Math.max(0, Math.min(idx, SLIDES.length - 1));
    setCurrentIndex(bounded);
    scrollRef.current?.scrollTo({ x: bounded * width, animated: true });
  };

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      scrollToSlide(currentIndex + 1);
    } else {
      navigation.replace('Login');
    }
  };

  const handleSkip = () => {
    navigation.replace('Login');
  };

  return (
    <MovingBackground style={styles.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      {/* Top Bar */}
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: Math.max(insets.top + 8, 16),
            paddingHorizontal: contentPadding,
            maxWidth: isTablet ? 960 : width,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        <SvkLogo
          variant="compact"
          size="sm"
          mode={isDark ? 'dark' : 'light'}
          showTagline={false}
        />

        <View style={styles.headerActions}>
          <Animated.View
            style={[
              styles.stepPill,
              { backgroundColor: tokens.surface.glassStrong },
              ambientHaloStyle,
            ]}
          >
            <Text
              style={[styles.stepPillText, { color: tokens.content.secondary }]}
            >
              0{currentIndex + 1} / 0{SLIDES.length}
            </Text>
          </Animated.View>
          <ThemeTogglePill compact />
          <TouchableOpacity
            onPress={handleSkip}
            style={[
              styles.skipButton,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
          >
            <Text
              style={[styles.skipText, { color: tokens.content.secondary }]}
            >
              Skip
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Hairline */}
      <View
        style={[
          styles.topProgressWrap,
          {
            marginHorizontal: contentPadding,
            backgroundColor: tokens.border.subtle,
            maxWidth: isTablet ? 960 - contentPadding * 2 : undefined,
            alignSelf: isTablet ? 'center' : undefined,
            width: isTablet ? '94%' : undefined,
          },
        ]}
      >
        <LinearGradient
          colors={tokens.gradients.accent}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.topProgressFill, { width: progressFillWidth }]}
        />
      </View>

      {/* Parallax Carousel */}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        onMomentumScrollEnd={e => {
          const idx = Math.round(
            e.nativeEvent.contentOffset.x / Math.max(1, width),
          );
          setCurrentIndex(idx);
        }}
        style={{ flex: 1 }}
      >
        {SLIDES.map((item, idx) => (
          <ParallaxSlide
            key={item.id}
            item={item}
            index={idx}
            width={width}
            height={height}
            isLandscape={isLandscape}
            isSmallPhone={isSmallPhone}
            isDark={isDark}
            scrollX={scrollX}
            floatOffset={floatOffset}
          />
        ))}
      </Animated.ScrollView>

      {/* Footer Bar */}
      <View
        style={[
          styles.footerBar,
          {
            paddingBottom: Math.max(insets.bottom + 18, 26),
            paddingHorizontal: contentPadding,
            maxWidth: isTablet ? 640 : width,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        <View style={styles.dotsRow}>
          {SLIDES.map((_, idx) => (
            <AnimatedDot
              key={idx}
              index={idx}
              width={width}
              scrollX={scrollX}
              accentColor={tokens.brand.accent}
              onPress={() => scrollToSlide(idx)}
            />
          ))}
        </View>

        <View style={styles.nextWrapper}>
          <ShimmerButton
            title={
              currentIndex === SLIDES.length - 1
                ? 'Enter SVK E-COM'
                : 'Continue'
            }
            variant="accent"
            onPress={handleNext}
            style={styles.nextButton}
            rightIcon={
              <SvkIcon
                name="arrowUpRight"
                size={17}
                color={tokens.brand.accentContrast}
              />
            }
          />
        </View>
      </View>
    </MovingBackground>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepPill: {
    height: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPillText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  skipButton: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  topProgressWrap: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  topProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  slidePage: {
    flex: 1,
  },
  slideScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  slideScrollLandscape: {
    flexDirection: 'row',
    gap: 28,
    paddingHorizontal: 36,
  },
  stageCard: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.2,
    overflow: 'hidden',
    marginBottom: 18,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
  stageTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  floatingStoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  floatingBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  stageIndexHint: {
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  illustrationCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  stageFooterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  textWrapper: {
    alignItems: 'center',
    maxWidth: 380,
  },
  textWrapperLandscape: {
    alignItems: 'flex-start',
    flex: 1,
  },
  eyebrowPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  eyebrowText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  slideTitle: {
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  slideSubtitle: {
    fontWeight: '700',
    marginTop: 5,
  },
  slideDescription: {
    marginTop: 10,
    fontWeight: '500',
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    gap: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  nextWrapper: {
    flex: 1,
    maxWidth: 220,
  },
  nextButton: {
    height: 52,
    borderRadius: 26,
  },
});
