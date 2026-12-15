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
import { BRAND_COLORS } from '../../../design-system/tokens/colors';

export interface WelcomeScreenProps {
  navigation: any;
}

interface AtelierShowcaseItem {
  id: string;
  tag: string;
  title: string;
  metric: string;
  icon: SvkIconName;
  accent: string;
}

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

  // Choreographed Reanimated Shared Values
  const auraOpacity = useSharedValue(0);
  const auraScale = useSharedValue(0.8);
  const stageOpacity = useSharedValue(0);
  const stageY = useSharedValue(22);
  const stageScale = useSharedValue(0.95);
  const shimmerSweep = useSharedValue(-220);
  const orbFloat = useSharedValue(0);
  const ringRotate = useSharedValue(0);
  const headerOpacity = useSharedValue(0);
  const headerY = useSharedValue(-12);
  const titleY = useSharedValue(20);
  const titleOpacity = useSharedValue(0);
  const ctaY = useSharedValue(22);
  const ctaOpacity = useSharedValue(0);
  const screenScale = useSharedValue(1);
  const screenOpacity = useSharedValue(1);
  const pillarSwapScale = useSharedValue(1);

  useEffect(() => {
    pillarSwapScale.value = withSequence(
      withTiming(0.94, { duration: 110, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 14, stiffness: 250 }),
    );
  }, [activeShowcaseIdx, pillarSwapScale]);

  const pillarSwapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pillarSwapScale.value }],
  }));

  const showcaseItems: AtelierShowcaseItem[] = [
    {
      id: 'curated',
      tag: 'ATELIER EDIT',
      title: 'Handcrafted Originals',
      metric: '4.9 ★ Rated',
      icon: 'sparkles',
      accent: tokens.brand.accent,
    },
    {
      id: 'express',
      tag: 'EXPRESS DISPATCH',
      title: '10-Min Doorstep',
      metric: 'Live GPS',
      icon: 'navigationRider',
      accent: tokens.brand.primary,
    },
    {
      id: 'privileges',
      tag: 'VIP TIER',
      title: 'Signature Rewards',
      metric: 'Member Perks',
      icon: 'crown',
      accent: tokens.brand.gold,
    },
  ];

  useEffect(() => {
    let active = true;
    let cycleTimer: ReturnType<typeof setInterval> | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then(reducedMotion => {
        if (!active) return;
        const m = reducedMotion ? 0.25 : 1;

        auraOpacity.value = withTiming(1, { duration: 700 * m });
        auraScale.value = withSpring(1, { damping: 16, stiffness: 85 });

        headerOpacity.value = withDelay(
          70 * m,
          withTiming(1, { duration: 480 * m }),
        );
        headerY.value = withDelay(
          70 * m,
          withSpring(0, { damping: 16, stiffness: 120 }),
        );

        stageOpacity.value = withDelay(
          160 * m,
          withTiming(1, { duration: 600 * m }),
        );
        stageY.value = withDelay(
          160 * m,
          withSpring(0, { damping: 16, stiffness: 110 }),
        );
        stageScale.value = withDelay(
          160 * m,
          withSpring(1, { damping: 14, stiffness: 115 }),
        );

        titleOpacity.value = withDelay(
          340 * m,
          withTiming(1, { duration: 540 * m }),
        );
        titleY.value = withDelay(
          340 * m,
          withSpring(0, { damping: 16, stiffness: 120 }),
        );

        ctaOpacity.value = withDelay(
          500 * m,
          withTiming(1, { duration: 540 * m }),
        );
        ctaY.value = withDelay(
          500 * m,
          withSpring(0, { damping: 16, stiffness: 120 }),
        );

        if (!reducedMotion) {
          ringRotate.value = withRepeat(
            withTiming(360, { duration: 32000, easing: Easing.linear }),
            -1,
            false,
          );
          orbFloat.value = withRepeat(
            withSequence(
              withTiming(-8, {
                duration: 2600,
                easing: Easing.inOut(Easing.sin),
              }),
              withTiming(6, {
                duration: 2600,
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
                withTiming(420, {
                  duration: 1250,
                  easing: Easing.inOut(Easing.ease),
                }),
              ),
              withTiming(-220, { duration: 0 }),
            ),
            -1,
            false,
          );
          cycleTimer = setInterval(() => {
            setActiveShowcaseIdx(prev => (prev + 1) % 3);
          }, 3400);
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
    screenOpacity.value = withTiming(0, { duration: 250 });
    screenScale.value = withTiming(0.975, { duration: 250 });
    navTimerRef.current = setTimeout(() => {
      navigation.navigate('Onboarding');
      setTimeout(() => {
        screenOpacity.value = 1;
        screenScale.value = 1;
      }, 220);
    }, 260);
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
    ? Math.min(width * 0.44, 390)
    : Math.min(width - contentPadding * 2, 410);
  const stageHeight = isTwoColumn
    ? Math.min(height * 0.62, 310)
    : isSmallPhone
    ? 206
    : Math.min(height * 0.3, 250);

  const glassCardBg = tokens.surface.glassStrong;
  const glassCardBorder = tokens.surface.glassBorder;
  const activeSpotlight = showcaseItems[activeShowcaseIdx];

  const renderShowcaseGallery = () => (
    <Animated.View
      style={[
        styles.galleryFrame,
        {
          width: stageWidth,
          height: stageHeight,
          backgroundColor: isDark ? tokens.surface.card : BRAND_COLORS.white,
          borderColor: isDark ? tokens.border.gold : tokens.surface.glassBorder,
          shadowColor: isDark ? BRAND_COLORS.navy : BRAND_COLORS.primaryDeep,
        },
        stageAnimStyle,
      ]}
    >
      {/* Subtle Ambient Radial Glow inside Gallery Card */}
      <Animated.View
        style={[styles.galleryBgGlow, auraStyle]}
        pointerEvents="none"
      >
        <Svg width={stageWidth} height={stageHeight} viewBox="0 0 360 240">
          <Defs>
            <RadialGradient id="introStageGlow" cx="72%" cy="32%" r="65%">
              <Stop
                offset="0%"
                stopColor={isDark ? BRAND_COLORS.gold : BRAND_COLORS.primary}
                stopOpacity={isDark ? '0.26' : '0.14'}
              />
              <Stop
                offset="55%"
                stopColor={isDark ? BRAND_COLORS.primary : BRAND_COLORS.rose}
                stopOpacity={isDark ? '0.14' : '0.07'}
              />
              <Stop
                offset="100%"
                stopColor={tokens.surface.card}
                stopOpacity="0"
              />
            </RadialGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="360"
            height="240"
            rx="28"
            fill="url(#introStageGlow)"
          />
          <Line
            x1="20"
            y1="44"
            x2="340"
            y2="44"
            stroke={isDark ? 'rgba(245,196,81,0.12)' : 'rgba(15,23,42,0.06)'}
            strokeWidth="1"
          />
          <Line
            x1="20"
            y1="192"
            x2="340"
            y2="192"
            stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.06)'}
            strokeWidth="1"
          />
          <Circle
            cx="285"
            cy="108"
            r="62"
            stroke={isDark ? 'rgba(245,196,81,0.22)' : 'rgba(37,99,235,0.14)'}
            strokeWidth="1.2"
            strokeDasharray="5 5"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Specular Shimmer Beam */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerBeam,
          {
            backgroundColor: isDark
              ? 'rgba(245, 196, 81, 0.08)'
              : 'rgba(255, 255, 255, 0.55)',
          },
          shimmerAnimStyle,
        ]}
      />

      {/* Top Architectural Status Strip */}
      <View style={styles.galleryTopRow}>
        <View style={styles.galleryEyebrowRow}>
          <PulseAuraDot size={6} color={tokens.brand.accent} />
          <Text
            style={[
              styles.gallerySeasonText,
              { color: tokens.content.tertiary },
            ]}
          >
            EDITION 2026
          </Text>
        </View>
        <View
          style={[
            styles.verifiedTag,
            {
              backgroundColor: tokens.brand.accentSoft,
              borderColor: tokens.brand.accentBorder,
            },
          ]}
        >
          <SvkIcon name="shieldCheck" size={11} color={tokens.brand.accent} />
          <Text
            style={[styles.verifiedTagText, { color: tokens.brand.accent }]}
          >
            VERIFIED HOUSE
          </Text>
        </View>
      </View>

      {/* Center Split Composition: Emblem Medallion + Rotating Orbit Ring + Live Atelier Card */}
      <View style={styles.galleryCenterRow}>
        <View style={styles.medallionZone}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.orbitalHairline,
              {
                width: rs(isSmallPhone ? 96 : 112),
                height: rs(isSmallPhone ? 96 : 112),
                borderRadius: rs(isSmallPhone ? 48 : 56),
                borderColor: isDark
                  ? tokens.border.gold
                  : tokens.brand.accentBorder,
              },
              ringAnimStyle,
            ]}
          >
            <View
              style={[
                styles.orbitJewel,
                { backgroundColor: tokens.brand.gold, top: -3.5 },
              ]}
            />
          </Animated.View>

          <LinearGradient
            colors={
              isDark
                ? ['rgba(19, 32, 64, 0.96)', 'rgba(9, 17, 36, 0.98)']
                : ['#FFFFFF', '#EEF4FF']
            }
            style={[
              styles.centralEmblem,
              {
                width: rs(isSmallPhone ? 72 : 84),
                height: rs(isSmallPhone ? 72 : 84),
                borderRadius: rs(isSmallPhone ? 24 : 28),
                borderColor: isDark
                  ? tokens.border.gold
                  : 'rgba(37, 99, 235, 0.18)',
              },
            ]}
          >
            <SvkLogo
              variant="symbol"
              size={isSmallPhone ? 'md' : 'lg'}
              mode={isDark ? 'dark' : 'light'}
            />
          </LinearGradient>
        </View>

        <Animated.View
          style={[styles.spotlightPanel, badgeFloatStyle, pillarSwapStyle]}
        >
          <View
            style={[
              styles.spotlightPill,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.06)'
                  : tokens.surface.secondary,
                borderColor: tokens.border.subtle,
              },
            ]}
          >
            <SvkIcon
              name={activeSpotlight.icon}
              size={13}
              color={activeSpotlight.accent}
            />
            <Text
              style={[styles.spotlightTag, { color: tokens.content.secondary }]}
            >
              {activeSpotlight.tag}
            </Text>
          </View>
          <Text
            style={[
              styles.spotlightTitle,
              { color: tokens.content.primary, fontSize: fs(15) },
            ]}
            numberOfLines={1}
          >
            {activeSpotlight.title}
          </Text>
          <Text
            style={[styles.spotlightMetric, { color: tokens.brand.accent }]}
          >
            {activeSpotlight.metric}
          </Text>
        </Animated.View>
      </View>

      {/* Bottom Interactive Atelier Pillar Selector */}
      <View style={styles.galleryBottomRow}>
        {showcaseItems.map((item, idx) => {
          const isCurrent = idx === activeShowcaseIdx;
          return (
            <ScalePressable
              key={item.id}
              onPress={() => setActiveShowcaseIdx(idx)}
              style={[
                styles.pillarTab,
                {
                  backgroundColor: isCurrent
                    ? tokens.brand.accentSoft
                    : 'transparent',
                  borderColor: isCurrent
                    ? tokens.brand.accentBorder
                    : tokens.border.subtle,
                },
              ]}
            >
              <View
                style={[
                  styles.pillarDot,
                  {
                    backgroundColor: isCurrent
                      ? tokens.brand.accent
                      : tokens.content.tertiary,
                  },
                ]}
              />
              <Text
                style={[
                  styles.pillarLabel,
                  {
                    color: isCurrent
                      ? tokens.content.primary
                      : tokens.content.tertiary,
                  },
                ]}
                numberOfLines={1}
              >
                {item.title.split(' ')[0]}
              </Text>
            </ScalePressable>
          );
        })}
      </View>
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
            backgroundColor: tokens.brand.goldSoft,
            borderColor: tokens.border.gold,
          },
        ]}
      >
        <PulseAuraDot size={6} color={tokens.brand.gold} />
        <Text style={[styles.brandBadgeText, { color: tokens.content.gold }]}>
          SVK MART • SVK SIGNATURE COLLECTION
        </Text>
      </View>

      <Text
        style={[
          styles.headline,
          {
            color: tokens.content.primary,
            fontSize: fs(isSmallPhone ? 27 : isTablet ? 36 : 31),
            lineHeight: fs(isSmallPhone ? 34 : isTablet ? 43 : 38),
            textAlign: isTwoColumn ? 'left' : 'center',
          },
        ]}
      >
        Curated Luxury,{'\n'}
        <Text style={{ color: tokens.brand.accent }}>Effortlessly Yours</Text>
      </Text>

      <Text
        style={[
          styles.subtitle,
          {
            color: tokens.content.secondary,
            fontSize: fs(13.5),
            lineHeight: fs(20.5),
            textAlign: isTwoColumn ? 'left' : 'center',
          },
        ]}
      >
        Handpicked designer essentials, transparent authentication, and express
        doorstep delivery in one seamless flagship experience.
      </Text>

      {/* Architectural Metric Strip */}
      <View
        style={[
          styles.metricBar,
          {
            backgroundColor: glassCardBg,
            borderColor: glassCardBorder,
          },
        ]}
      >
        {[
          { value: '100%', label: 'Authentic' },
          { value: '10m', label: 'Express ETA' },
          { value: '24/7', label: 'Concierge' },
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
            <Text style={[styles.metricValue, { color: tokens.brand.accent }]}>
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
        variant="accent"
        onPress={handleGetStarted}
        accessibilityLabel="Begin Your Journey"
        rightIcon={
          <SvkIcon
            name="arrowUpRight"
            size={18}
            color={tokens.brand.accentContrast}
          />
        }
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
            style={[styles.signInHighlight, { color: tokens.brand.accent }]}
          >
            Sign In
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
              paddingTop: Math.max(insets.top + 10, 20),
              paddingBottom: Math.max(insets.bottom + 20, 28),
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

          {/* Responsive Body: Split Gallery on Tablet/Landscape, Golden-Ratio Vertical Stack on Phone */}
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
    marginBottom: 10,
  },
  phoneBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    gap: 14,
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
    gap: 18,
  },
  galleryFrame: {
    borderRadius: 28,
    borderWidth: 1.2,
    padding: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 26,
    elevation: 10,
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
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  verifiedTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  galleryCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 4,
  },
  medallionZone: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    padding: 8,
  },
  orbitalHairline: {
    position: 'absolute',
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitJewel: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  centralEmblem: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    elevation: 6,
  },
  spotlightPanel: {
    flex: 1,
    gap: 6,
  },
  spotlightPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  spotlightTag: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  spotlightTitle: {
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  spotlightMetric: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.4,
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
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  pillarDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  pillarLabel: {
    fontSize: 10.5,
    fontWeight: '700',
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
    marginBottom: 10,
  },
  brandBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  headline: {
    fontWeight: '900',
    letterSpacing: -0.5,
    fontFamily: Platform.select({ ios: undefined, android: 'DMSans-Bold' }),
  },
  subtitle: {
    marginTop: 8,
    fontWeight: '500',
    maxWidth: 370,
  },
  metricBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 10,
    marginTop: 14,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
    letterSpacing: 0.4,
  },
  bottomSection: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingTop: 4,
  },
  bottomSectionSplit: {
    alignItems: 'flex-start',
    maxWidth: 380,
  },
  signInBtn: {
    marginTop: 12,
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
