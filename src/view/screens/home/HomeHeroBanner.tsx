import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { AnimatedCarousel } from '../../../design-system/components/AnimatedCarousel';
import {
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { useResponsive } from '../../../hooks/useResponsive';
import { useTheme } from '../../../shared/context/ThemeContext';

export interface HomeBannerCampaign {
  id: string;
  tabLabel: string;
  badge: string;
  title: string;
  subtitle: string;
  highlightLabel: string;
  highlightValue: string;
  cta: string;
  icon: SvkIconName;
  route: string;
  accentGradient: [string, string];
  bannerUrl: string;
}

interface HomeHeroBannerProps {
  campaigns: HomeBannerCampaign[];
  onNavigate: (route: string) => void;
}

const AUTOPLAY_INTERVAL_MS = 4800;
const PROGRESS_TRACK_WIDTH = 44;

const withHexAlpha = (
  color: string | undefined,
  alphaHex: string,
  fallback: string,
): string => {
  if (typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color.trim())) {
    return `${color.trim()}${alphaHex}`;
  }
  return fallback;
};

const BannerSlideCard: React.FC<{
  item: HomeBannerCampaign;
  index: number;
  scrollX: SharedValue<number>;
  snapInterval: number;
  cardHeight: number;
  isSplitLayout: boolean;
  isSmallPhone: boolean;
  isActive: boolean;
  shimmerX: SharedValue<number>;
  floatY: SharedValue<number>;
  onPress: () => void;
}> = ({
  item,
  index,
  scrollX,
  snapInterval,
  cardHeight,
  isSplitLayout,
  isSmallPhone,
  isActive,
  shimmerX,
  floatY,
  onPress,
}) => {
  const { isDark } = useTheme();
  const { fs } = useResponsive();
  const [imgError, setImgError] = useState(false);
  const activeReveal = useSharedValue(isActive ? 1 : 0.88);

  useEffect(() => {
    setImgError(false);
  }, [item.bannerUrl]);

  useEffect(() => {
    activeReveal.value = withTiming(isActive ? 1 : 0.9, {
      duration: 360,
      easing: Easing.out(Easing.cubic),
    });
  }, [isActive, activeReveal]);

  const inputRange = [
    (index - 1) * snapInterval,
    index * snapInterval,
    (index + 1) * snapInterval,
  ];

  const parallaxMediaStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      scrollX.value,
      inputRange,
      [-22, 0, 22],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      scrollX.value,
      inputRange,
      [1.09, 1.01, 1.09],
      Extrapolation.CLAMP,
    );
    return {
      transform: [{ translateX }, { scale }],
    };
  });

  const copyMotionStyle = useAnimatedStyle(() => ({
    opacity: activeReveal.value,
    transform: [{ translateY: (1 - activeReveal.value) * 10 }],
  }));

  const floatingEmblemStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: isActive ? floatY.value : 0 }],
  }));

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { skewX: '-22deg' }],
  }));

  const canvasColors = isDark
    ? ['#09132B', '#11224D', '#1E3A8A']
    : [BRAND_COLORS.primaryDeep, BRAND_COLORS.primary, BRAND_COLORS.primaryHover];

  return (
    <View
      style={[
        styles.bannerCard,
        {
          height: cardHeight,
          backgroundColor: canvasColors[0],
          borderColor: isDark
            ? 'rgba(96, 165, 250, 0.36)'
            : 'rgba(255, 255, 255, 0.34)',
          shadowColor: isDark ? BRAND_COLORS.navy : BRAND_COLORS.primaryDeep,
        },
      ]}
    >
      {/* Architectural Canvas Backdrop */}
      <LinearGradient
        colors={canvasColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient Dual Glow Orbs */}
      <LinearGradient
        colors={[
          withHexAlpha(
            item.accentGradient?.[0],
            '44',
            'rgba(59, 130, 246, 0.27)',
          ),
          'transparent',
        ]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.ambientOrbTop,
          isSplitLayout && styles.ambientOrbTopWide,
        ]}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[
          withHexAlpha(
            item.accentGradient?.[1],
            '38',
            'rgba(245, 196, 81, 0.22)',
          ),
          'transparent',
        ]}
        start={{ x: 1, y: 1 }}
        end={{ x: 0, y: 0 }}
        style={styles.ambientOrbBottom}
        pointerEvents="none"
      />

      {/* Fine Ice-Sapphire Top Specular Rim */}
      <LinearGradient
        colors={['transparent', 'rgba(191, 219, 254, 0.58)', 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topSpecularLine}
        pointerEvents="none"
      />

      {isSplitLayout ? (
        /* Tablet & Landscape Editorial Split Showcase */
        <View style={styles.splitRow}>
          <Animated.View style={[styles.splitCopyPane, copyMotionStyle]}>
            <View style={styles.badgeRow}>
              <View style={styles.heroBadge}>
                <SvkIcon name={item.icon} size={13} color="#BFDBFE" />
                <Text
                  style={[
                    styles.heroBadgeText,
                    { color: '#E0F2FE' },
                  ]}
                >
                  {item.badge}
                </Text>
              </View>
              <View style={styles.editionPill}>
                <Text style={styles.editionText}>0{index + 1}</Text>
              </View>
            </View>

            <View style={styles.copyStack}>
              <Text
                style={[
                  styles.heroTitle,
                  {
                    fontSize: fs(23),
                    lineHeight: fs(29),
                    color: BRAND_COLORS.white,
                  },
                ]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
              <Text
                style={[
                  styles.heroSubtitle,
                  {
                    color: '#DBEAFE',
                    fontSize: fs(13),
                    lineHeight: fs(18.5),
                  },
                ]}
                numberOfLines={2}
              >
                {item.subtitle}
              </Text>
            </View>

            <View style={styles.bottomActionsRow}>
              <ScalePressable onPress={onPress}>
                <LinearGradient
                  colors={['#FFFFFF', '#EEF4FF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.heroCtaGradient}
                >
                  <Text
                    style={[
                      styles.heroCtaText,
                      { color: BRAND_COLORS.primaryDeep },
                    ]}
                  >
                    {item.cta}
                  </Text>
                  <SvkIcon
                    name="arrowUpRight"
                    size={14}
                    color={BRAND_COLORS.primaryDeep}
                  />
                </LinearGradient>
              </ScalePressable>

              <View style={styles.metricGlassChip}>
                <Text style={styles.metricHighlightVal}>
                  {item.highlightValue}
                </Text>
                <Text style={styles.metricHighlightLbl}>
                  {item.highlightLabel}
                </Text>
              </View>
            </View>
          </Animated.View>

          {/* Framed Gallery Window */}
          <View style={styles.splitVisualStage}>
            <View style={styles.splitGalleryFrame}>
              <Animated.View
                style={[StyleSheet.absoluteFill, parallaxMediaStyle]}
              >
                {item.bannerUrl && !imgError ? (
                  <Image
                    source={{ uri: item.bannerUrl }}
                    style={styles.heroImage}
                    resizeMode="cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <LinearGradient
                    colors={
                      item.accentGradient?.length === 2
                        ? item.accentGradient
                        : [BRAND_COLORS.primary, BRAND_COLORS.navy]
                    }
                    style={[
                      styles.heroImage,
                      { alignItems: 'center', justifyContent: 'center' },
                    ]}
                  >
                    <SvkIcon
                      name={item.icon || 'sparkles'}
                      size={38}
                      color={BRAND_COLORS.gold}
                    />
                  </LinearGradient>
                )}
              </Animated.View>
              <LinearGradient
                colors={['rgba(6, 13, 31, 0.08)', 'rgba(6, 13, 31, 0.56)']}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.cornerTag}>
                <PulseAuraDot size={6} color="#93C5FD" />
                <Text style={styles.cornerTagText}>
                  {item.tabLabel.toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Floating 3D Icon Orb */}
            <Animated.View
              style={[styles.floatingOrbSplit, floatingEmblemStyle]}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.28)', 'rgba(30,58,138,0.92)']}
                style={styles.floatingOrbInner}
              >
                <SvkIcon name={item.icon} size={22} color="#FFFFFF" />
              </LinearGradient>
            </Animated.View>
          </View>
        </View>
      ) : (
        /* Phone Editorial Asymmetric Frame Layout */
        <View
          style={[
            styles.phoneStageRow,
            isSmallPhone && styles.phoneStageRowCompact,
          ]}
        >
          <Animated.View style={[styles.phoneCopyCol, copyMotionStyle]}>
            <View style={styles.heroBadge}>
              <SvkIcon name={item.icon} size={12} color="#BFDBFE" />
              <Text
                style={[
                  styles.heroBadgeText,
                  { color: '#E0F2FE' },
                ]}
                numberOfLines={1}
              >
                {item.badge}
              </Text>
            </View>

            <View style={styles.copyStack}>
              <Text
                style={[
                  styles.heroTitle,
                  {
                    color: BRAND_COLORS.white,
                    fontSize: fs(isSmallPhone ? 16.5 : 19),
                    lineHeight: fs(isSmallPhone ? 21 : 24.5),
                  },
                ]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
              <Text
                style={[
                  styles.heroSubtitle,
                  {
                    color: '#DBEAFE',
                    fontSize: fs(isSmallPhone ? 11 : 11.8),
                    lineHeight: fs(isSmallPhone ? 15.5 : 16.8),
                  },
                ]}
                numberOfLines={2}
              >
                {item.subtitle}
              </Text>
            </View>

            <View style={styles.phoneFooterRow}>
              <ScalePressable onPress={onPress}>
                <LinearGradient
                  colors={['#FFFFFF', '#EEF4FF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.heroCtaGradient,
                    isSmallPhone && styles.heroCtaCompact,
                  ]}
                >
                  <Text
                    style={[
                      styles.heroCtaText,
                      {
                        color: BRAND_COLORS.primaryDeep,
                        fontSize: isSmallPhone ? 11 : 12,
                      },
                    ]}
                  >
                    {item.cta}
                  </Text>
                  <SvkIcon
                    name="arrowUpRight"
                    size={13}
                    color={BRAND_COLORS.primaryDeep}
                  />
                </LinearGradient>
              </ScalePressable>
            </View>
          </Animated.View>

          {/* Asymmetric Framed Product Showcase Card */}
          <View
            style={[
              styles.phoneMediaCol,
              isSmallPhone && styles.phoneMediaColCompact,
            ]}
          >
            <View style={styles.phoneMediaFrame}>
              <Animated.View
                style={[StyleSheet.absoluteFill, parallaxMediaStyle]}
              >
                {item.bannerUrl && !imgError ? (
                  <Image
                    source={{ uri: item.bannerUrl }}
                    style={styles.heroImage}
                    resizeMode="cover"
                    onError={() => setImgError(true)}
                  />
                ) : (
                  <LinearGradient
                    colors={
                      item.accentGradient?.length === 2
                        ? item.accentGradient
                        : [BRAND_COLORS.primary, BRAND_COLORS.navy]
                    }
                    style={[
                      styles.heroImage,
                      { alignItems: 'center', justifyContent: 'center' },
                    ]}
                  >
                    <SvkIcon
                      name={item.icon || 'sparkles'}
                      size={38}
                      color={BRAND_COLORS.gold}
                    />
                  </LinearGradient>
                )}
              </Animated.View>
              <LinearGradient
                colors={['rgba(4, 8, 20, 0.06)', 'rgba(4, 8, 20, 0.78)']}
                style={StyleSheet.absoluteFill}
              />

              {/* Highlight Offer Pill Inside Visual Card */}
              <View style={styles.mediaBottomBadge}>
                <Text style={styles.mediaBottomValue} numberOfLines={1}>
                  {item.highlightValue}
                </Text>
                <Text style={styles.mediaBottomLabel} numberOfLines={1}>
                  {item.highlightLabel}
                </Text>
              </View>
            </View>

            {/* Floating 3D Emblem Medallion */}
            <Animated.View
              style={[styles.floatingOrbPhone, floatingEmblemStyle]}
            >
              <LinearGradient
                colors={['rgba(59,130,246,0.9)', 'rgba(30,58,138,0.95)']}
                style={styles.floatingOrbInner}
              >
                <SvkIcon
                  name={item.icon}
                  size={isSmallPhone ? 16 : 19}
                  color="#FFFFFF"
                />
              </LinearGradient>
            </Animated.View>
          </View>
        </View>
      )}

      {/* Active Shimmer Sweep */}
      {isActive && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bannerSheen,
            { backgroundColor: 'rgba(191, 219, 254, 0.10)' },
            sheenStyle,
          ]}
        />
      )}
    </View>
  );
};

export const HomeHeroBanner: React.FC<HomeHeroBannerProps> = ({
  campaigns,
  onNavigate,
}) => {
  const { tokens, isDark } = useTheme();
  const {
    width,
    isSmallPhone,
    isTablet,
    isLandscape,
    maxContentWidth,
    contentPadding,
  } = useResponsive();
  const [activeIndex, setActiveIndex] = useState(0);
  const shimmerX = useSharedValue(-220);
  const floatY = useSharedValue(0);
  const progressAnim = useSharedValue(0);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        shimmerX.value = withRepeat(
          withSequence(
            withDelay(
              1700,
              withTiming(620, {
                duration: 1350,
                easing: Easing.inOut(Easing.ease),
              }),
            ),
            withTiming(-220, { duration: 0 }),
          ),
          -1,
          false,
        );
        floatY.value = withRepeat(
          withSequence(
            withTiming(-5, {
              duration: 1600,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(0, {
              duration: 1600,
              easing: Easing.inOut(Easing.ease),
            }),
          ),
          -1,
          false,
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [shimmerX, floatY]);

  useEffect(() => {
    if (!campaigns || campaigns.length === 0) return;
    if (activeIndex >= campaigns.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, campaigns]);

  useEffect(() => {
    if (!campaigns || campaigns.length === 0) return;
    progressAnim.value = 0;
    progressAnim.value = withTiming(1, {
      duration: AUTOPLAY_INTERVAL_MS,
      easing: Easing.linear,
    });
  }, [activeIndex, campaigns, progressAnim]);

  const progressFillStyle = useAnimatedStyle(() => ({
    width: Math.max(0, Math.min(PROGRESS_TRACK_WIDTH, progressAnim.value * PROGRESS_TRACK_WIDTH)),
  }));

  if (!campaigns || campaigns.length === 0) {
    return null;
  }

  const safeIndex = Math.max(0, Math.min(activeIndex, campaigns.length - 1));

  const effectiveWidth = Math.min(width, maxContentWidth);
  const heroCardWidth = Math.max(250, effectiveWidth - contentPadding * 2);
  const isSplitLayout = isTablet || isLandscape;
  const cardHeight = isTablet
    ? 276
    : isLandscape
    ? 236
    : isSmallPhone
    ? 218
    : 244;

  return (
    <View
      style={styles.wrapper}
      accessibilityLabel="Featured Home Banner Carousel"
    >
      {/* Editorial Telemetry Bar + Animated Progress Rail */}
      <View style={styles.topUtilityRow}>
        <View style={styles.titleCluster}>
          <PulseAuraDot size={6} color={tokens.brand.accent} />
          <Text
            style={[styles.featuredLabel, { color: tokens.content.secondary }]}
          >
            CURATED SHOWCASE
          </Text>
        </View>

        <View style={styles.telemetryRight}>
          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.1)'
                  : 'rgba(15,23,42,0.1)',
              },
            ]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: tokens.brand.accent },
                progressFillStyle,
              ]}
            />
          </View>
          <Text
            style={[styles.slideCounterText, { color: tokens.brand.accent }]}
          >
            {String(safeIndex + 1).padStart(2, '0')} / {String(campaigns.length).padStart(2, '0')}
          </Text>
        </View>
      </View>

      {/* Sculpted 3D Icon + Campaign Selector Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillsRow}
      >
        {campaigns.map((camp, idx) => {
          const active = idx === safeIndex;
          return (
            <Pressable
              key={camp.id}
              onPress={() => setActiveIndex(idx)}
              accessibilityRole="tab"
              accessibilityLabel={`Banner Tab ${camp.tabLabel}`}
              accessibilityState={{ selected: active }}
              style={[
                styles.dropPill,
                {
                  backgroundColor: active
                    ? tokens.brand.accent
                    : tokens.surface.glassStrong,
                  borderColor: active
                    ? tokens.brand.accent
                    : tokens.surface.glassBorder,
                },
              ]}
            >
              <SvkIcon
                name={camp.icon}
                size={13}
                color={
                  active ? tokens.brand.accentContrast : tokens.brand.accent
                }
              />
              <Text
                style={[
                  styles.dropPillText,
                  {
                    color: active
                      ? tokens.brand.accentContrast
                      : tokens.content.secondary,
                  },
                ]}
                numberOfLines={1}
              >
                {camp.tabLabel}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 3D Parallax Carousel */}
      <AnimatedCarousel
        data={campaigns}
        itemWidth={heroCardWidth}
        itemGap={12}
        autoPlay={true}
        autoPlayInterval={AUTOPLAY_INTERVAL_MS}
        enable3D={true}
        showIndicators={true}
        activeIndex={activeIndex}
        onIndexChange={setActiveIndex}
        indicatorColor={tokens.brand.accent}
        keyExtractor={item => item.id}
        renderItem={({ item, index, scrollX, snapInterval, isActive }) => (
          <BannerSlideCard
            item={item}
            index={index}
            scrollX={scrollX}
            snapInterval={snapInterval}
            cardHeight={cardHeight}
            isSplitLayout={isSplitLayout}
            isSmallPhone={isSmallPhone}
            isActive={isActive}
            shimmerX={shimmerX}
            floatY={floatY}
            onPress={() => onNavigate(item.route)}
          />
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 20,
  },
  topUtilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  titleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featuredLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  telemetryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressTrack: {
    width: 44,
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  slideCounterText: {
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 4,
    paddingBottom: 11,
    paddingRight: 4,
  },
  dropPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 15,
    borderWidth: 1,
  },
  dropPillText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  bannerCard: {
    borderRadius: 26,
    borderWidth: 1.2,
    overflow: 'hidden',
    position: 'relative',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 20,
    elevation: 10,
  },
  ambientOrbTop: {
    position: 'absolute',
    top: -48,
    left: -36,
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  ambientOrbTopWide: {
    width: 270,
    height: 270,
    borderRadius: 135,
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: -60,
    right: -30,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  topSpecularLine: {
    position: 'absolute',
    top: 0,
    left: 24,
    right: 24,
    height: 1.5,
  },
  bannerSheen: {
    position: 'absolute',
    top: -32,
    bottom: -32,
    width: 72,
  },

  /* Phone Asymmetric Editorial Layout */
  phoneStageRow: {
    flex: 1,
    flexDirection: 'row',
    padding: 15,
    gap: 12,
    alignItems: 'stretch',
  },
  phoneStageRowCompact: {
    padding: 12,
    gap: 9,
  },
  phoneCopyCol: {
    flex: 1.32,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  copyStack: {
    gap: 5,
  },
  phoneFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  phoneMediaCol: {
    flex: 0.94,
    position: 'relative',
    paddingTop: 6,
    paddingLeft: 6,
  },
  phoneMediaColCompact: {
    flex: 0.86,
  },
  phoneMediaFrame: {
    flex: 1,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(191, 219, 254, 0.42)',
    backgroundColor: '#0E1C3D',
    justifyContent: 'flex-end',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  mediaBottomBadge: {
    margin: 7,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 11,
    backgroundColor: 'rgba(9, 17, 36, 0.80)',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.34)',
  },
  mediaBottomValue: {
    color: '#93C5FD',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  mediaBottomLabel: {
    color: '#E2E8F0',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 1,
  },
  floatingOrbPhone: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 4,
    shadowColor: BRAND_COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
    elevation: 6,
  },
  floatingOrbSplit: {
    position: 'absolute',
    top: 14,
    left: 6,
    zIndex: 4,
    shadowColor: BRAND_COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 10,
    elevation: 7,
  },
  floatingOrbInner: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.2,
    borderColor: 'rgba(191, 219, 254, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Typography & Badges */
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(191, 219, 254, 0.38)',
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  heroTitle: {
    fontWeight: '900',
    letterSpacing: -0.25,
    fontFamily: Platform.select({ ios: undefined, android: 'DMSans-Bold' }),
  },
  heroSubtitle: {
    fontWeight: '500',
    maxWidth: 390,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroCtaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  heroCtaCompact: {
    paddingHorizontal: 11,
    paddingVertical: 7.5,
  },
  heroCtaText: {
    fontSize: 12,
    fontWeight: '900',
  },

  /* Tablet / Landscape Split Layout */
  splitRow: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    gap: 16,
    alignItems: 'stretch',
  },
  splitCopyPane: {
    flex: 1.22,
    justifyContent: 'space-between',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  splitVisualStage: {
    flex: 1,
    position: 'relative',
    paddingLeft: 14,
  },
  splitGalleryFrame: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: 'rgba(191, 219, 254, 0.42)',
    backgroundColor: '#0E1C3D',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  editionPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  editionText: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  metricGlassChip: {
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 13,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  metricHighlightVal: {
    color: '#93C5FD',
    fontSize: 11.5,
    fontWeight: '900',
  },
  metricHighlightLbl: {
    color: '#E2E8F0',
    fontSize: 9.5,
    fontWeight: '600',
  },
  cornerTag: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(9, 17, 36, 0.80)',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.34)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  cornerTagText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
});

export default HomeHeroBanner;
