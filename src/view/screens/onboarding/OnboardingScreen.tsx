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
  LinearGradient as SvgGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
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
  gradientColors: readonly [string, string, string];
  renderPreviewScene: (size: number, isDark: boolean) => React.ReactNode;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: '1',
    eyebrow: 'CURATED TREASURES',
    title: 'Handpicked With Love',
    subtitle: 'Verified originals & instant cart sync',
    description:
      'Browse multi-gallery collections, tap Add for zero-blink stepper controls, and save your wishlist favorites across every device.',
    accentColor: '#3B82F6',
    badgeIcon: 'sparkles',
    badgeText: 'Curated Store',
    statLabel: 'Verified Originals',
    statValue: '2,400+ Picks',
    gradientColors: ['#070F29', '#142B66', '#2563EB'],
    renderPreviewScene: size => (
      <Svg width={size} height={size * 0.62} viewBox="0 0 300 186" fill="none">
        <Defs>
          <SvgGradient id="obGlassCard" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
          </SvgGradient>
          <SvgGradient id="obAccent" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#60A5FA" />
            <Stop offset="100%" stopColor="#38BDF8" />
          </SvgGradient>
        </Defs>
        {/* Ambient spotlight circle */}
        <Circle cx="150" cy="93" r="76" fill="rgba(56, 189, 248, 0.14)" />
        {/* Left mini product showcase card */}
        <Rect
          x="36"
          y="24"
          width="112"
          height="136"
          rx="18"
          fill="url(#obGlassCard)"
          stroke="rgba(191, 219, 254, 0.36)"
          strokeWidth="1.4"
        />
        <Rect
          x="48"
          y="36"
          width="88"
          height="64"
          rx="12"
          fill="rgba(255, 255, 255, 0.16)"
        />
        {/* Heart chip inside card */}
        <Circle cx="122" cy="49" r="10" fill="rgba(255, 255, 255, 0.92)" />
        <Path
          d="M122 53.5 L118 49.6 C116.8 48.4 117.2 46.2 119 46 C120.4 45.8 121.4 46.8 122 47.6 C122.6 46.8 123.6 45.8 125 46 C126.8 46.2 127.2 48.4 126 49.6 Z"
          fill="#F43F5E"
        />
        <Rect
          x="48"
          y="110"
          width="66"
          height="8"
          rx="4"
          fill="rgba(255, 255, 255, 0.85)"
        />
        <Rect
          x="48"
          y="124"
          width="42"
          height="7"
          rx="3.5"
          fill="#93C5FD"
        />
        <Rect
          x="48"
          y="138"
          width="40"
          height="14"
          rx="6"
          fill="url(#obAccent)"
        />
        <Rect
          x="94"
          y="138"
          width="42"
          height="14"
          rx="6"
          fill="#FFFFFF"
        />

        {/* Overlapping elevated floating quality badge card */}
        <Rect
          x="140"
          y="46"
          width="126"
          height="98"
          rx="18"
          fill="rgba(11, 22, 51, 0.88)"
          stroke="rgba(147, 197, 253, 0.55)"
          strokeWidth="1.6"
        />
        <Circle cx="176" cy="84" r="20" fill="rgba(59, 130, 246, 0.25)" />
        <Circle
          cx="176"
          cy="84"
          r="13"
          stroke="#60A5FA"
          strokeWidth="2.4"
        />
        <Path
          d="M185 93 L195 103"
          stroke="#60A5FA"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <Rect
          x="204"
          y="70"
          width="46"
          height="8"
          rx="4"
          fill="#FFFFFF"
        />
        <Rect
          x="204"
          y="85"
          width="34"
          height="6"
          rx="3"
          fill="rgba(191, 219, 254, 0.72)"
        />
        <Rect
          x="156"
          y="114"
          width="94"
          height="16"
          rx="8"
          fill="rgba(16, 185, 129, 0.22)"
          stroke="rgba(52, 211, 153, 0.45)"
          strokeWidth="1"
        />
      </Svg>
    ),
  },
  {
    id: '2',
    eyebrow: 'REWARDS & VOUCHERS',
    title: 'Instant Rewards & Care',
    subtitle: 'Perforated coupons & SVK Wallet savings',
    description:
      'Unlock one-tap perforated voucher tickets, instant SVK Wallet perks, and apply member promo discounts right in your bag.',
    accentColor: '#4F46E5',
    badgeIcon: 'crown',
    badgeText: 'Member Perks',
    statLabel: 'Instant Savings',
    statValue: 'Up to 20% Off',
    gradientColors: ['#0B1333', '#23286B', '#4F46E5'],
    renderPreviewScene: size => (
      <Svg width={size} height={size * 0.62} viewBox="0 0 300 186" fill="none">
        <Defs>
          <SvgGradient id="obTicketStub" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#38BDF8" />
            <Stop offset="100%" stopColor="#2563EB" />
          </SvgGradient>
        </Defs>
        <Circle cx="150" cy="93" r="76" fill="rgba(129, 140, 248, 0.16)" />
        {/* Elevated Perforated Voucher Pass */}
        <Rect
          x="36"
          y="42"
          width="228"
          height="92"
          rx="18"
          fill="rgba(255, 255, 255, 0.96)"
        />
        <Rect
          x="36"
          y="42"
          width="74"
          height="92"
          rx="18"
          fill="url(#obTicketStub)"
        />
        {/* Ticket center notch line */}
        <Path
          d="M112 52 V124"
          stroke="#CBD5E1"
          strokeWidth="1.8"
          strokeDasharray="4 4"
        />
        {/* Percentage graphic inside stub */}
        <Circle cx="64" cy="78" r="7" stroke="#FFFFFF" strokeWidth="2.5" />
        <Circle cx="82" cy="98" r="7" stroke="#FFFFFF" strokeWidth="2.5" />
        <Path
          d="M64 100 L82 76"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Copy lines & APPLY pill inside white voucher body */}
        <Rect x="128" y="60" width="64" height="16" rx="6" fill="#EFF6FF" />
        <Rect x="136" y="66" width="48" height="4" rx="2" fill="#2563EB" />
        <Rect x="128" y="84" width="112" height="8" rx="4" fill="#1E293B" />
        <Rect x="128" y="99" width="84" height="6" rx="3" fill="#64748B" />
        <Rect x="202" y="58" width="48" height="20" rx="10" fill="#10B981" />

        {/* Security & Cashback Floating Badge */}
        <Rect
          x="166"
          y="114"
          width="112"
          height="42"
          rx="14"
          fill="#0F172A"
          stroke="rgba(56, 189, 248, 0.55)"
          strokeWidth="1.4"
        />
        <Circle cx="188" cy="135" r="10" fill="#2563EB" />
        <Path
          d="M184 135 L187 138 L193 132"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x="206" y="128" width="56" height="6" rx="3" fill="#FFFFFF" />
        <Rect x="206" y="138" width="40" height="5" rx="2.5" fill="#93C5FD" />
      </Svg>
    ),
  },
  {
    id: '3',
    eyebrow: 'LIVE 10-MIN DISPATCH',
    title: 'Magic at Your Door',
    subtitle: 'Mini scooter rider & live Google Maps pin',
    description:
      'Watch your delivery scooter glide through each milestone with live Google Maps pin precision and instant push arrival alerts.',
    accentColor: '#0EA5E9',
    badgeIcon: 'navigationRider',
    badgeText: '10-Min Live',
    statLabel: 'Google Map + GPS',
    statValue: 'Live Rider Tracking',
    gradientColors: ['#061530', '#0F2E68', '#0284C7'],
    renderPreviewScene: size => (
      <Svg width={size} height={size * 0.62} viewBox="0 0 300 186" fill="none">
        <Defs>
          <SvgGradient id="obRouteLine" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor="#38BDF8" />
            <Stop offset="100%" stopColor="#10B981" />
          </SvgGradient>
          <SvgGradient id="obRiderHeadBeam" x1="0" y1="0.5" x2="1" y2="0.5">
            <Stop offset="0%" stopColor="#93C5FD" stopOpacity="0.7" />
            <Stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </SvgGradient>
        </Defs>
        {/* Frosted Map Container */}
        <Rect
          x="26"
          y="22"
          width="248"
          height="142"
          rx="20"
          fill="rgba(255, 255, 255, 0.12)"
          stroke="rgba(147, 197, 253, 0.36)"
          strokeWidth="1.4"
        />
        {/* Subtle map grid lines */}
        <Path
          d="M26 70 H274 M26 118 H274 M102 22 V164 M198 22 V164"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="1"
        />
        {/* Curved route between Hub and Home Pin */}
        <Path
          d="M 60 128 Q 145 78 236 82"
          stroke="url(#obRouteLine)"
          strokeWidth="4.5"
          strokeDasharray="6 5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Store Hub Origin Node */}
        <Circle cx="60" cy="128" r="10" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.5" />
        {/* Customer Destination Pulse Pin */}
        <Circle cx="236" cy="82" r="18" fill="rgba(16, 185, 129, 0.24)" />
        <Circle cx="236" cy="82" r="9" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />

        {/* Miniature Realistic Scooter Courier along Route */}
        <Polygon points="168,85 186,79 186,93 168,89" fill="url(#obRiderHeadBeam)" />
        <Rect x="122" y="72" width="16" height="12" rx="3" fill="#2563EB" />
        <Path d="M139 74 C140 71, 145 71, 148 74 L152 84 L142 84 Z" fill="#60A5FA" />
        <Circle cx="146" cy="67" r="5" fill="#0F172A" />
        <Path d="M147 65 C149.5 65, 151.5 66.5, 151 68.5 L147 68 Z" fill="#38BDF8" />
        <Path
          d="M126 91 C128 86, 134 85, 142 86 L154 86 L159 76 L165 77 L162 88 C165 89, 167 92, 168 95 L129 95 Z"
          fill="#FFFFFF"
        />
        <Circle cx="134" cy="98" r="6" fill="#0F172A" />
        <Circle cx="134" cy="98" r="2.8" fill="#E2E8F0" />
        <Circle cx="163" cy="98" r="6" fill="#0F172A" />
        <Circle cx="163" cy="98" r="2.8" fill="#E2E8F0" />

        {/* ETA Telemetry Pill */}
        <Rect x="42" y="34" width="108" height="22" rx="11" fill="#0F172A" />
        <Circle cx="55" cy="45" r="3.5" fill="#10B981" />
        <Rect x="64" y="42" width="74" height="6" rx="3" fill="#E2E8F0" />
      </Svg>
    ),
  },
  {
    id: '4',
    eyebrow: 'RAZORPAY & CONCIERGE',
    title: 'Wrapped With Warmth',
    subtitle: 'Razorpay Checkout, UPI apps & priority care',
    description:
      'Complete orders using Razorpay Signature-Verified Checkout or installed UPI apps, with selective item control and 24/7 concierge care.',
    accentColor: '#10B981',
    badgeIcon: 'gift',
    badgeText: 'Pure Promise',
    statLabel: 'Checkout Security',
    statValue: 'Razorpay · 24/7',
    gradientColors: ['#08142B', '#14335E', '#0F766E'],
    renderPreviewScene: size => (
      <Svg width={size} height={size * 0.62} viewBox="0 0 300 186" fill="none">
        <Defs>
          <SvgGradient id="obRibbon" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#38BDF8" />
            <Stop offset="100%" stopColor="#10B981" />
          </SvgGradient>
        </Defs>
        <Circle cx="150" cy="93" r="76" fill="rgba(16, 185, 129, 0.14)" />
        {/* Artisan Gift Box */}
        <Rect
          x="52"
          y="72"
          width="110"
          height="78"
          rx="16"
          fill="rgba(255, 255, 255, 0.96)"
        />
        <Rect
          x="44"
          y="52"
          width="126"
          height="26"
          rx="10"
          fill="#EFF6FF"
          stroke="rgba(37, 99, 235, 0.3)"
          strokeWidth="1.4"
        />
        <Path d="M107 52 V150" stroke="url(#obRibbon)" strokeWidth="7" />
        <Path
          d="M107 52 C88 28, 62 38, 84 52"
          stroke="#38BDF8"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M107 52 C126 28, 152 38, 130 52"
          stroke="#10B981"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />

        {/* Overlapping Encrypted Razorpay Checkout Card */}
        <Rect
          x="136"
          y="42"
          width="132"
          height="100"
          rx="18"
          fill="rgba(9, 17, 36, 0.94)"
          stroke="rgba(52, 211, 153, 0.55)"
          strokeWidth="1.5"
        />
        <Circle cx="164" cy="68" r="12" fill="#2563EB" />
        <Path
          d="M160 68 L163 71 L169 65"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Rect x="184" y="61" width="66" height="6" rx="3" fill="#FFFFFF" />
        <Rect x="184" y="72" width="44" height="5" rx="2.5" fill="#93C5FD" />
        {/* Method pills */}
        <Rect x="150" y="94" width="32" height="14" rx="6" fill="rgba(59, 130, 246, 0.25)" />
        <Rect x="187" y="94" width="32" height="14" rx="6" fill="rgba(59, 130, 246, 0.25)" />
        <Rect x="224" y="94" width="32" height="14" rx="6" fill="rgba(59, 130, 246, 0.25)" />
        <Rect x="150" y="116" width="104" height="16" rx="8" fill="#10B981" />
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
      [0.9, 1, 0.9],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollX.value,
      inputRange,
      [18, 0, 18],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.45, 1, 0.45],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [
        { scale },
        { translateY: translateY + floatOffset.value * 0.45 },
      ],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      scrollX.value,
      inputRange,
      [34, 0, -34],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.3, 1, 0.3],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateX }],
    };
  });

  const illustSize = isLandscape
    ? Math.min(height * 0.48, 250)
    : Math.min(width * 0.76, isSmallPhone ? 236 : 292);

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
        {/* Flagship Sapphire Showcase Stage Card */}
        <Animated.View
          style={[
            styles.stageShadowWrap,
            {
              maxWidth: isLandscape ? 340 : 400,
              shadowColor: isDark ? '#020617' : '#1E3A8A',
            },
            illustrationStyle,
          ]}
        >
          <LinearGradient
            colors={[...item.gradientColors]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.stageCard,
              {
                borderColor: 'rgba(245, 196, 81, 0.36)',
              },
            ]}
          >
            <View style={styles.stageTopBar}>
              <View style={styles.floatingStoryBadge}>
                <PulseAuraDot size={6} color="#F5C451" />
                <SvkIcon name={item.badgeIcon} size={12} color="#FDE68A" />
                <Text style={styles.floatingBadgeText}>{item.badgeText}</Text>
              </View>
              <Text style={[styles.stageIndexHint, { color: 'rgba(253, 230, 138, 0.85)' }]}>
                0{index + 1}
              </Text>
            </View>

            <View style={styles.illustrationCenter}>
              {item.renderPreviewScene(illustSize, isDark)}
            </View>

            <View style={styles.stageFooterStrip}>
              <Text style={styles.statLabel}>{item.statLabel}</Text>
              <Text style={styles.statValue}>{item.statValue}</Text>
            </View>
          </LinearGradient>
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
                backgroundColor: isDark
                  ? 'rgba(59, 130, 246, 0.16)'
                  : 'rgba(37, 99, 235, 0.09)',
                borderColor: isDark
                  ? 'rgba(96, 165, 250, 0.34)'
                  : 'rgba(37, 99, 235, 0.22)',
              },
            ]}
          >
            <Text style={[styles.eyebrowText, { color: tokens.brand.primary }]}>
              {item.eyebrow}
            </Text>
          </View>

          <Text
            style={[
              styles.slideTitle,
              {
                color: tokens.content.primary,
                fontSize: fs(isSmallPhone ? 23 : 27),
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
                color: tokens.brand.primary,
                fontSize: fs(isSmallPhone ? 13 : 14),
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
                fontSize: fs(isSmallPhone ? 12.5 : 13.5),
                lineHeight: fs(isSmallPhone ? 18.5 : 20),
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
      [8, 26, 8],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.32, 1, 0.32],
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
            withTiming(-6, {
              duration: 2100,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(6, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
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
      navigation.replace('Home');
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      scrollToSlide(currentIndex - 1);
    }
  };

  const handleSkip = () => {
    navigation.replace('Home');
  };

  const topSafe = Math.max(insets.top + 8, StatusBar.currentHeight || 16);

  return (
    <MovingBackground style={styles.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      {/* Top Navigation & Progress Header */}
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: topSafe,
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
          <View
            style={[
              styles.stepPill,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.brand.primary,
              },
            ]}
          >
            <Text style={[styles.stepPillText, { color: tokens.brand.primary }]}>
              0{currentIndex + 1} / 0{SLIDES.length}
            </Text>
          </View>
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
              Skip →
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Sapphire Gradient Progress Rail */}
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
          colors={['#2563EB', '#F5C451', '#10B981']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.topProgressFill, { width: progressFillWidth }]}
        />
      </View>

      {/* Parallax Feature Carousel */}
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

      {/* Footer Navigation Bar */}
      <View
        style={[
          styles.footerBar,
          {
            paddingBottom: Math.max(insets.bottom + 16, 24),
            paddingHorizontal: contentPadding,
            maxWidth: isTablet ? 680 : width,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        <View style={styles.footerLeftGroup}>
          {currentIndex > 0 && (
            <ScalePressable
              onPress={handleBack}
              style={[
                styles.prevCircleBtn,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Previous slide"
            >
              <SvkIcon name="back" size={16} color={tokens.content.primary} />
            </ScalePressable>
          )}
          <View style={styles.dotsRow}>
            {SLIDES.map((_, idx) => (
              <AnimatedDot
                key={idx}
                index={idx}
                width={width}
                scrollX={scrollX}
                accentColor={tokens.brand.primary}
                onPress={() => scrollToSlide(idx)}
              />
            ))}
          </View>
        </View>

        <View style={styles.nextWrapper}>
          <ShimmerButton
            title={
              currentIndex === SLIDES.length - 1
                ? 'Enter SVK MART'
                : 'Continue'
            }
            variant="sapphire"
            onPress={handleNext}
            accessibilityLabel="Continue"
            style={styles.nextButton}
            rightIcon={<SvkIcon name="arrowUpRight" size={17} color="#FFFFFF" />}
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
    gap: 7,
  },
  stepPill: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 17,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPillText: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  skipButton: {
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  topProgressWrap: {
    height: 3.5,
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
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  slideScrollLandscape: {
    flexDirection: 'row',
    gap: 28,
    paddingHorizontal: 36,
  },
  stageShadowWrap: {
    width: '100%',
    borderRadius: 26,
    marginBottom: 18,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 22,
    elevation: 10,
  },
  stageCard: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  stageTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 13,
  },
  floatingStoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245, 196, 81, 0.14)',
    borderColor: 'rgba(245, 196, 81, 0.38)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 13,
    borderWidth: 1,
  },
  floatingBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  stageIndexHint: {
    color: 'rgba(226, 232, 240, 0.72)',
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
    borderTopColor: 'rgba(245, 196, 81, 0.2)',
    backgroundColor: 'rgba(4, 10, 26, 0.34)',
  },
  statLabel: {
    color: 'rgba(226, 232, 240, 0.82)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  statValue: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '900',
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
    marginBottom: 9,
  },
  eyebrowText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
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
    marginTop: 9,
    fontWeight: '500',
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 12,
  },
  footerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  prevCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    maxWidth: 215,
  },
  nextButton: {
    height: 50,
    borderRadius: 25,
  },
});
