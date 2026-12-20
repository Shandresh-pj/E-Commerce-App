import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Line,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { SvkLogo } from '../../../design-system/logo/SvkLogo';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  PulseAuraDot,
  ScalePressable,
  ShimmerButton,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';

export interface WelcomeScreenProps {
  navigation: any;
}

interface FlagshipPillar {
  id: string;
  shortTab: string;
  tag: string;
  title: string;
  sub: string;
  metric: string;
  icon: SvkIconName;
  chipColor: string;
}

const FLAGSHIP_PILLARS: FlagshipPillar[] = [
  {
    id: 'curated',
    shortTab: 'Catalog',
    tag: 'LIVE CATALOG',
    title: 'Curated Originals',
    sub: 'Instant cart sync & smart gallery',
    metric: '2,400+ Picks · 4.9 ★',
    icon: 'sparkles',
    chipColor: '#F5C451',
  },
  {
    id: 'express',
    shortTab: 'Dispatch',
    tag: 'EXPRESS RIDER',
    title: '10-Min Doorstep ETA',
    sub: 'Live Google Map pin & GPS tracking',
    metric: 'Real-Time Rider Route',
    icon: 'navigationRider',
    chipColor: '#34D399',
  },
  {
    id: 'checkout',
    shortTab: 'Pay',
    tag: 'RAZORPAY & UPI',
    title: 'One-Tap Checkout',
    sub: 'Cards, GPay, PhonePe & Coupons',
    metric: '256-Bit Encrypted',
    icon: 'shieldCheck',
    chipColor: '#60A5FA',
  },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const {
    width,
    height,
    isSmallPhone,
    isTablet,
    isLandscape,
    fs,
    rs,
    contentPadding,
  } = useResponsive();

  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeShowcaseIdx, setActiveShowcaseIdx] = useState(0);

  const auraOpacity = useSharedValue(0);
  const auraScale = useSharedValue(0.84);
  const stageOpacity = useSharedValue(0);
  const stageY = useSharedValue(20);
  const stageScale = useSharedValue(0.95);
  const shimmerSweep = useSharedValue(-220);
  const orbFloat = useSharedValue(0);
  const ringRotate = useSharedValue(0);
  const headerOpacity = useSharedValue(0);
  const headerY = useSharedValue(-10);
  const titleY = useSharedValue(18);
  const titleOpacity = useSharedValue(0);
  const ctaY = useSharedValue(20);
  const ctaOpacity = useSharedValue(0);
  const screenScale = useSharedValue(1);
  const screenOpacity = useSharedValue(1);
  const pillarSwapScale = useSharedValue(1);

  useEffect(() => {
    pillarSwapScale.value = withSequence(
      withTiming(0.95, { duration: 100, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 14, stiffness: 250 }),
    );
  }, [activeShowcaseIdx, pillarSwapScale]);

  const pillarSwapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pillarSwapScale.value }],
  }));

  useEffect(() => {
    let active = true;
    let cycleTimer: ReturnType<typeof setInterval> | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then(reducedMotion => {
        if (!active) return;
        const m = reducedMotion ? 0.25 : 1;

        auraOpacity.value = withTiming(1, { duration: 680 * m });
        auraScale.value = withSpring(1, { damping: 16, stiffness: 90 });

        headerOpacity.value = withDelay(
          60 * m,
          withTiming(1, { duration: 460 * m }),
        );
        headerY.value = withDelay(
          60 * m,
          withSpring(0, { damping: 16, stiffness: 120 }),
        );

        stageOpacity.value = withDelay(
          140 * m,
          withTiming(1, { duration: 560 * m }),
        );
        stageY.value = withDelay(
          140 * m,
          withSpring(0, { damping: 16, stiffness: 115 }),
        );
        stageScale.value = withDelay(
          140 * m,
          withSpring(1, { damping: 14, stiffness: 120 }),
        );

        titleOpacity.value = withDelay(
          280 * m,
          withTiming(1, { duration: 520 * m }),
        );
        titleY.value = withDelay(
          280 * m,
          withSpring(0, { damping: 16, stiffness: 120 }),
        );

        ctaOpacity.value = withDelay(
          420 * m,
          withTiming(1, { duration: 520 * m }),
        );
        ctaY.value = withDelay(
          420 * m,
          withSpring(0, { damping: 16, stiffness: 120 }),
        );

        if (!reducedMotion) {
          ringRotate.value = withRepeat(
            withTiming(360, { duration: 28000, easing: Easing.linear }),
            -1,
            false,
          );
          orbFloat.value = withRepeat(
            withSequence(
              withTiming(-6, {
                duration: 2400,
                easing: Easing.inOut(Easing.sin),
              }),
              withTiming(5, {
                duration: 2400,
                easing: Easing.inOut(Easing.sin),
              }),
            ),
            -1,
            true,
          );
          shimmerSweep.value = withRepeat(
            withSequence(
              withDelay(
                1800,
                withTiming(460, {
                  duration: 1300,
                  easing: Easing.inOut(Easing.ease),
                }),
              ),
              withTiming(-220, { duration: 0 }),
            ),
            -1,
            false,
          );
          if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test') {
            cycleTimer = setInterval(() => {
              setActiveShowcaseIdx(prev => (prev + 1) % FLAGSHIP_PILLARS.length);
            }, 3600);
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      if (cycleTimer) clearInterval(cycleTimer);
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, [
    auraOpacity,
    auraScale,
    ctaOpacity,
    ctaY,
    headerOpacity,
    headerY,
    orbFloat,
    ringRotate,
    shimmerSweep,
    stageOpacity,
    stageScale,
    stageY,
    titleOpacity,
    titleY,
  ]);

  const handleGetStarted = () => {
    screenOpacity.value = withTiming(0, { duration: 220 });
    screenScale.value = withTiming(0.975, { duration: 220 });
    navTimerRef.current = setTimeout(() => {
      navigation.navigate('Onboarding');
      setTimeout(() => {
        screenOpacity.value = 1;
        screenScale.value = 1;
      }, 220);
    }, 230);
  };

  const handleSignIn = () => {
    navigation.navigate('Login');
  };

  const containerStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
    transform: [{ scale: screenScale.value }],
  }));

  const auraStyle = useAnimatedStyle(() => ({
    opacity: auraOpacity.value,
    transform: [{ scale: auraScale.value }],
  }));

  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerY.value }],
  }));

  const stageAnimStyle = useAnimatedStyle(() => ({
    opacity: stageOpacity.value,
    transform: [{ translateY: stageY.value }, { scale: stageScale.value }],
  }));

  const ringAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ringRotate.value}deg` }],
  }));

  const badgeFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: orbFloat.value }],
  }));

  const shimmerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerSweep.value }, { skewX: '-22deg' }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const ctaStyle = useAnimatedStyle(() => ({
    opacity: ctaOpacity.value,
    transform: [{ translateY: ctaY.value }],
  }));

  const isTwoColumn = isLandscape || isTablet;
  const stageWidth = isTwoColumn
    ? Math.min(width * 0.45, 400)
    : Math.min(width - contentPadding * 2, 420);
  const stageHeight = isTwoColumn
    ? Math.min(height * 0.64, 320)
    : isSmallPhone
    ? 214
    : Math.min(height * 0.31, 256);

  const activeSpotlight = FLAGSHIP_PILLARS[activeShowcaseIdx];
  const topSafe = Math.max(insets.top + 8, StatusBar.currentHeight || 16);

  const renderShowcaseGallery = () => (
    <Animated.View
      style={[
        styles.galleryShadowWrap,
        {
          width: stageWidth,
          height: stageHeight,
          shadowColor: isDark ? '#020617' : '#1E3A8A',
        },
        stageAnimStyle,
      ]}
    >
      <LinearGradient
        colors={
          isDark
            ? ['#060B1E', '#0F214D', '#1E3A8A']
            : ['#0A1638', '#153175', '#1E3A8A']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.galleryFrame,
          {
            borderColor: isDark
              ? 'rgba(245, 196, 81, 0.36)'
              : 'rgba(245, 196, 81, 0.44)',
          },
        ]}
      >
        {/* Ambient Sapphire & Champagne Gold Radial Vector Mesh */}
        <Animated.View
          style={[styles.galleryBgGlow, auraStyle]}
          pointerEvents="none"
        >
          <Svg width={stageWidth} height={stageHeight} viewBox="0 0 360 240">
            <Defs>
              <RadialGradient id="introSapphireGlow" cx="78%" cy="22%" r="68%">
                <Stop offset="0%" stopColor="#F5C451" stopOpacity="0.24" />
                <Stop offset="45%" stopColor="#38BDF8" stopOpacity="0.18" />
                <Stop offset="100%" stopColor="#08122E" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width="360"
              height="240"
              rx="26"
              fill="url(#introSapphireGlow)"
            />
            <Line
              x1="18"
              y1="42"
              x2="342"
              y2="42"
              stroke="rgba(245, 196, 81, 0.16)"
              strokeWidth="1"
            />
            <Line
              x1="18"
              y1="194"
              x2="342"
              y2="194"
              stroke="rgba(191, 219, 254, 0.14)"
              strokeWidth="1"
            />
            <Circle
              cx="290"
              cy="108"
              r="64"
              stroke="rgba(245, 196, 81, 0.22)"
              strokeWidth="1.2"
              strokeDasharray="5 5"
              fill="none"
            />
          </Svg>
        </Animated.View>

        {Platform.OS !== 'android' && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shimmerBeam,
              { backgroundColor: 'rgba(253, 230, 138, 0.09)' },
              shimmerAnimStyle,
            ]}
          />
        )}

        {/* Top Bar inside Stage */}
        <View style={styles.galleryTopRow}>
          <View style={styles.galleryEyebrowRow}>
            <PulseAuraDot size={6} color="#F5C451" />
            <Text style={styles.gallerySeasonText}>SVK FLAGSHIP · 2026</Text>
          </View>
          <View style={styles.verifiedTag}>
            <SvkIcon name="shieldCheck" size={11} color="#F5C451" />
            <Text style={styles.verifiedTagText}>VERIFIED STORE</Text>
          </View>
        </View>

        {/* Center Composition: Floating SVK Crest + Live Frosted Feature Preview */}
        <View style={styles.galleryCenterRow}>
          <View style={styles.medallionZone}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.orbitalHairline,
                {
                  width: rs(isSmallPhone ? 88 : 104),
                  height: rs(isSmallPhone ? 88 : 104),
                  borderRadius: rs(isSmallPhone ? 44 : 52),
                },
                ringAnimStyle,
              ]}
            >
              <View style={[styles.orbitJewel, { top: -3.5 }]} />
            </Animated.View>

            <LinearGradient
              colors={['rgba(255, 255, 255, 0.20)', 'rgba(15, 30, 70, 0.88)']}
              style={[
                styles.centralEmblem,
                {
                  width: rs(isSmallPhone ? 66 : 78),
                  height: rs(isSmallPhone ? 66 : 78),
                  borderRadius: rs(isSmallPhone ? 22 : 26),
                },
              ]}
            >
              <SvkLogo
                variant="symbol"
                size={isSmallPhone ? 'md' : 'lg'}
                mode="dark"
              />
            </LinearGradient>
          </View>

          <Animated.View
            style={[styles.spotlightPanel, badgeFloatStyle, pillarSwapStyle]}
          >
            <View style={styles.spotlightPill}>
              <SvkIcon
                name={activeSpotlight.icon}
                size={12}
                color={activeSpotlight.chipColor}
              />
              <Text style={styles.spotlightTag}>{activeSpotlight.tag}</Text>
            </View>
            <Text
              style={[
                styles.spotlightTitle,
                { fontSize: fs(isSmallPhone ? 14.5 : 16) },
              ]}
              numberOfLines={1}
            >
              {activeSpotlight.title}
            </Text>
            <Text style={styles.spotlightSub} numberOfLines={1}>
              {activeSpotlight.sub}
            </Text>
            <Text
              style={[
                styles.spotlightMetric,
                { color: activeSpotlight.chipColor },
              ]}
            >
              {activeSpotlight.metric}
            </Text>
          </Animated.View>
        </View>

        {/* Interactive Feature Switcher Bar */}
        <View style={styles.galleryBottomRow}>
          {FLAGSHIP_PILLARS.map((item, idx) => {
            const isCurrent = idx === activeShowcaseIdx;
            return (
              <ScalePressable
                key={item.id}
                onPress={() => setActiveShowcaseIdx(idx)}
                accessibilityLabel={`Show ${item.shortTab}`}
                style={[
                  styles.pillarTab,
                  isCurrent && styles.pillarTabActive,
                ]}
              >
                <View
                  style={[
                    styles.pillarDot,
                    {
                      backgroundColor: isCurrent
                        ? '#F5C451'
                        : 'rgba(255,255,255,0.38)',
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.pillarLabel,
                    {
                      color: isCurrent
                        ? '#FFFFFF'
                        : 'rgba(226, 232, 240, 0.72)',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.shortTab}
                </Text>
              </ScalePressable>
            );
          })}
        </View>
      </LinearGradient>
    </Animated.View>
  );

  const renderEditorialBlock = () => (
    <Animated.View
      style={[
        styles.editorialSection,
        isTwoColumn && styles.editorialSectionSplit,
        titleStyle,
      ]}
    >
      <View
        style={[
          styles.brandBadgeRow,
          {
            backgroundColor: isDark
              ? 'rgba(245, 196, 81, 0.14)'
              : 'rgba(37, 99, 235, 0.08)',
            borderColor: isDark
              ? 'rgba(245, 196, 81, 0.36)'
              : 'rgba(217, 119, 6, 0.28)',
          },
        ]}
      >
        <PulseAuraDot size={6} color={tokens.brand.gold} />
        <Text
          style={[
            styles.brandBadgeText,
            { color: isDark ? tokens.brand.gold : tokens.brand.primary },
          ]}
        >
          SVK MART • SVK SIGNATURE COLLECTION
        </Text>
      </View>

      <Text
        style={[
          styles.headline,
          {
            color: tokens.content.primary,
            fontSize: fs(isSmallPhone ? 25 : isTablet ? 34 : 29),
            lineHeight: fs(isSmallPhone ? 31 : isTablet ? 41 : 36),
            textAlign: isTwoColumn ? 'left' : 'center',
          },
        ]}
      >
        Curated Luxury,{'\n'}
        <Text style={{ color: isDark ? tokens.brand.gold : tokens.brand.primary }}>
          Effortlessly Yours
        </Text>
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            color: tokens.content.secondary,
            fontSize: fs(isSmallPhone ? 12.5 : 13.5),
            lineHeight: fs(isSmallPhone ? 18.5 : 20.5),
            textAlign: isTwoColumn ? 'left' : 'center',
          },
        ]}
      >
        Shop live curated collections, track your 10-minute delivery rider on
        map, and pay cleanly with Razorpay & instant UPI.
      </Text>

      {/* Pearl-Sapphire Frosted Trust Strip */}
      <View
        style={[
          styles.metricBar,
          {
            backgroundColor: tokens.surface.glassStrong,
            borderColor: tokens.surface.glassBorder,
          },
        ]}
      >
        {[
          { value: '100%', label: 'Verified Goods' },
          { value: '10-Min', label: 'Rider Tracking' },
          { value: '24/7', label: 'Razorpay / UPI' },
        ].map((stat, idx) => (
          <View
            key={stat.label}
            style={[
              styles.metricCell,
              idx < 2 && {
                borderRightWidth: 1,
                borderRightColor: tokens.border.subtle,
              },
            ]}
          >
            <Text style={[styles.metricValue, { color: tokens.brand.primary }]}>
              {stat.value}
            </Text>
            <Text
              style={[styles.metricLabel, { color: tokens.content.tertiary }]}
            >
              {stat.label}
            </Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );

  const renderActions = () => (
    <Animated.View
      style={[
        styles.bottomSection,
        isTwoColumn && styles.bottomSectionSplit,
        ctaStyle,
      ]}
    >
      <ShimmerButton
        title="Begin Your Journey"
        variant="sapphire"
        onPress={handleGetStarted}
        accessibilityLabel="Begin Your Journey"
        rightIcon={<SvkIcon name="arrowUpRight" size={18} color="#FFFFFF" />}
      />

      <ScalePressable onPress={handleSignIn} style={styles.signInBtn}>
        <Text
          style={[
            styles.secondaryButtonText,
            { color: tokens.content.secondary },
          ]}
        >
          Already a member?{' '}
          <Text
            style={[styles.signInHighlight, { color: tokens.brand.primary }]}
          >
            Sign In →
          </Text>
        </Text>
      </ScalePressable>
    </Animated.View>
  );

  return (
    <Animated.View style={[styles.flex, containerStyle]}>
      <MovingBackground style={styles.flex}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor="transparent"
          translucent
        />

        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: topSafe,
              paddingBottom: Math.max(insets.bottom + 18, 24),
              paddingHorizontal: contentPadding,
            },
          ]}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Top Editorial Bar + Light/Dark Switcher */}
          <Animated.View
            style={[
              styles.topBar,
              {
                maxWidth: isTablet ? 960 : width,
                alignSelf: 'center',
                width: '100%',
              },
              headerStyle,
            ]}
          >
            <SvkLogo variant="compact" size="sm" showTagline={false} />
            <ThemeTogglePill />
          </Animated.View>

          {isTwoColumn ? (
            <View style={[styles.splitContainer, { maxWidth: 960 }]}>
              <View style={styles.splitLeft}>{renderShowcaseGallery()}</View>
              <View style={styles.splitRight}>
                {renderEditorialBlock()}
                {renderActions()}
              </View>
            </View>
          ) : (
            <View style={styles.phoneBody}>
              {renderShowcaseGallery()}
              {renderEditorialBlock()}
              {renderActions()}
            </View>
          )}
        </ScrollView>
      </MovingBackground>
    </Animated.View>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  phoneBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    gap: 12,
  },
  splitContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'center',
    width: '100%',
    gap: 32,
    paddingVertical: 12,
  },
  splitLeft: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitRight: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 16,
  },
  galleryShadowWrap: {
    borderRadius: 26,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  galleryFrame: {
    flex: 1,
    borderRadius: 26,
    borderWidth: 1.2,
    padding: 15,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  galleryBgGlow: {
    ...StyleSheet.absoluteFillObject,
  },
  shimmerBeam: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 72,
  },
  galleryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  galleryEyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gallerySeasonText: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 196, 81, 0.14)',
    borderColor: 'rgba(245, 196, 81, 0.36)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  verifiedTagText: {
    color: '#FEF3C7',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  galleryCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 2,
  },
  medallionZone: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 8,
  },
  orbitalHairline: {
    position: 'absolute',
    borderWidth: 1.2,
    borderColor: 'rgba(245, 196, 81, 0.48)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitJewel: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#F5C451',
  },
  centralEmblem: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.3,
    borderColor: 'rgba(245, 196, 81, 0.44)',
    elevation: 6,
  },
  spotlightPanel: {
    flex: 1,
    gap: 4,
  },
  spotlightPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 9,
    borderWidth: 1,
  },
  spotlightTag: {
    color: '#E0F2FE',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  spotlightTitle: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  spotlightSub: {
    color: 'rgba(226, 232, 240, 0.78)',
    fontSize: 11,
    fontWeight: '500',
  },
  spotlightMetric: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginTop: 1,
  },
  galleryBottomRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillarTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6.5,
    paddingHorizontal: 8,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  pillarTabActive: {
    backgroundColor: 'rgba(245, 196, 81, 0.16)',
    borderColor: 'rgba(245, 196, 81, 0.56)',
  },
  pillarDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  pillarLabel: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  editorialSection: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  editorialSectionSplit: {
    alignItems: 'flex-start',
    maxWidth: 460,
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 8,
  },
  brandBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  headline: {
    fontWeight: '900',
    letterSpacing: -0.4,
    fontFamily: Platform.select({ ios: undefined, android: 'DMSans-Bold' }),
  },
  subtitle: {
    marginTop: 7,
    fontWeight: '500',
    maxWidth: 370,
  },
  metricBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1.1,
    paddingVertical: 10,
    marginTop: 12,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
    letterSpacing: 0.2,
  },
  bottomSection: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingTop: 2,
  },
  bottomSectionSplit: {
    alignItems: 'flex-start',
    maxWidth: 380,
  },
  signInBtn: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignSelf: 'center',
  },
  secondaryButtonText: {
    fontSize: 13.5,
    fontWeight: '500',
  },
  signInHighlight: {
    fontWeight: '800',
  },
});
