import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../shared/context/ThemeContext';
import { useResponsive } from '../hooks/useResponsive';
import { BRAND_COLORS } from '../design-system/tokens/colors';
import { SvkIcon, SvkIconName } from '../design-system/icons/SvkIcon';
import { getAsyncData } from '../shared/utils/storage';
import { hasAuthenticatedSession } from '../shared/utils/permissionHelper';
import { subscribeCartUpdates } from '../shared/services/main-service';

interface TabMeta {
  label: string;
  icon: SvkIconName;
}

const TAB_CONFIG: Record<string, TabMeta> = {
  HomeTab: { label: 'Home', icon: 'home' },
  ProductList: { label: 'Category', icon: 'categories' },
  MyOrders: { label: 'Orders', icon: 'bag' },
  Cart: { label: 'Cart', icon: 'cart' },
  AccountTab: { label: 'Profile', icon: 'profile' },
};

export const PremiumTabBar: React.FC<BottomTabBarProps> = ({
  state,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const { width, isSmallPhone, isTablet, isLandscape } = useResponsive();
  const { isDark, tokens } = useTheme();

  const [cartCount, setCartCount] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (isMountedRef.current) setReduceMotion(Boolean(reduced));
      })
      .catch(() => {});
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const isTestEnv = (globalThis as any)?.process?.env?.NODE_ENV === 'test';
    const syncTotal = (items: any) => {
      if (!isMountedRef.current || !active) return;
      if (Array.isArray(items)) {
        const total = items.reduce(
          (sum, item) => sum + Math.max(0, Number(item?.quantity ?? 1) || 0),
          0,
        );
        setCartCount(total);
      } else {
        setCartCount(0);
      }
    };

    const loadBadge = async () => {
      if (!isTestEnv) {
        const loggedIn = await hasAuthenticatedSession().catch(() => false);
        if (!loggedIn) {
          if (isMountedRef.current && active) setCartCount(0);
          return;
        }
      }
      const cached = await getAsyncData('cart').catch(() => []);
      syncTotal(cached);
    };

    loadBadge();

    const unsubscribe = subscribeCartUpdates(syncTotal);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [state.index]);

  const visibleRoutes = state.routes.filter(r => TAB_CONFIG[r.name]);
  const activeRouteKey = state.routes[state.index]?.key;
  const resolvedActiveIndex = Math.max(
    0,
    visibleRoutes.findIndex(r => r.key === activeRouteKey),
  );

  const isWideDock = isTablet || isLandscape;
  const barWidth = isWideDock
    ? Math.min(width - 48, 600)
    : isSmallPhone
    ? Math.max(264, width - 20)
    : Math.min(width - 24, 440);
  const dockHeight = isWideDock ? 66 : isSmallPhone ? 58 : 64;
  const horizontalInset = 6;
  const trackWidth = Math.max(200, barWidth - horizontalInset * 2);
  const tabWidth = trackWidth / Math.max(1, visibleRoutes.length);

  const activeSlideX = useSharedValue(resolvedActiveIndex * tabWidth);
  const capsuleBounce = useSharedValue(1);

  useEffect(() => {
    const targetX = resolvedActiveIndex * tabWidth;
    if (reduceMotion) {
      activeSlideX.value = targetX;
      capsuleBounce.value = 1;
      return;
    }
    activeSlideX.value = withSpring(targetX, {
      damping: 19,
      stiffness: 240,
      mass: 0.85,
    });
    capsuleBounce.value = withSequence(
      withTiming(0.95, { duration: 110, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 14, stiffness: 260 }),
    );
  }, [
    resolvedActiveIndex,
    tabWidth,
    activeSlideX,
    capsuleBounce,
    reduceMotion,
  ]);

  const animatedCapsuleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: activeSlideX.value },
      { scaleX: capsuleBounce.value },
    ],
    width: Math.max(44, tabWidth - 4),
  }));

  const beaconWidth = isWideDock ? 32 : 24;
  const topBeaconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: activeSlideX.value + (tabWidth - beaconWidth) / 2,
      },
    ],
    width: beaconWidth,
  }));

  const dockGradientColors = isDark
    ? ['rgba(12, 22, 46, 0.96)', 'rgba(6, 12, 28, 0.98)']
    : ['rgba(255, 255, 255, 0.98)', 'rgba(241, 245, 253, 0.96)'];

  const activeGradientColors = isDark
    ? tokens.gradients.accent
    : tokens.gradients.primary;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerWrapper,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
      accessibilityLabel="Bottom Menu Bar"
    >
      <LinearGradient
        colors={dockGradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.floatingDock,
          {
            width: barWidth,
            height: dockHeight,
            borderRadius: isWideDock ? 30 : 26,
            paddingHorizontal: horizontalInset,
            borderColor: isDark
              ? 'rgba(245, 196, 81, 0.24)'
              : 'rgba(15, 23, 42, 0.08)',
            shadowColor: isDark ? BRAND_COLORS.navy : BRAND_COLORS.primaryDeep,
          },
        ]}
      >
        {/* Top Specular Edge Trim */}
        <View
          pointerEvents="none"
          style={[
            styles.specularRim,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(255, 255, 255, 0.9)',
            },
          ]}
        />

        {/* Animated Gliding Top Accent Beacon */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.topBeacon,
            {
              left: horizontalInset,
              backgroundColor: isDark
                ? BRAND_COLORS.gold
                : BRAND_COLORS.primary,
            },
            topBeaconStyle,
          ]}
        />

        {/* Kinetic Sliding Active Capsule */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePillContainer,
            {
              left: horizontalInset + 2,
              borderRadius: isWideDock ? 23 : 20,
            },
            animatedCapsuleStyle,
          ]}
        >
          <LinearGradient
            colors={activeGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.activePillGradient,
              {
                borderRadius: isWideDock ? 23 : 20,
                borderColor: isDark
                  ? 'rgba(253, 230, 138, 0.55)'
                  : 'rgba(255, 255, 255, 0.35)',
              },
            ]}
          />
        </Animated.View>

        {/* Tab Action Items */}
        <View style={styles.tabRow}>
          {visibleRoutes.map((route, idx) => {
            const isFocused = idx === resolvedActiveIndex;
            const config = TAB_CONFIG[route.name];

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <TabButton
                key={route.key}
                config={config}
                routeName={route.name}
                isFocused={isFocused}
                isDark={isDark}
                isWideDock={isWideDock}
                isSmallPhone={isSmallPhone}
                badgeCount={route.name === 'Cart' ? cartCount : 0}
                reduceMotion={reduceMotion}
                onPress={onPress}
                onLongPress={() =>
                  navigation.emit({ type: 'tabLongPress', target: route.key })
                }
                tabWidth={tabWidth}
              />
            );
          })}
        </View>
      </LinearGradient>
    </View>
  );
};

function TabButton({
  config,
  routeName,
  isFocused,
  isDark,
  isWideDock,
  isSmallPhone,
  badgeCount,
  reduceMotion,
  onPress,
  onLongPress,
  tabWidth,
}: {
  config: TabMeta;
  routeName: string;
  isFocused: boolean;
  isDark: boolean;
  isWideDock: boolean;
  isSmallPhone: boolean;
  badgeCount: number;
  reduceMotion: boolean;
  onPress: () => void;
  onLongPress: () => void;
  tabWidth: number;
}) {
  const { tokens } = useTheme();
  const pressScale = useSharedValue(1);
  const liftY = useSharedValue(isFocused ? -1.5 : 0);
  const iconScale = useSharedValue(isFocused ? 1.1 : 1);
  const badgeScale = useSharedValue(badgeCount > 0 ? 1 : 0.7);
  const prevBadgeRef = useRef(badgeCount);

  useEffect(() => {
    if (badgeCount > prevBadgeRef.current && !reduceMotion) {
      badgeScale.value = withSequence(
        withTiming(1.32, { duration: 130, easing: Easing.out(Easing.cubic) }),
        withSpring(1, { damping: 11, stiffness: 280 }),
      );
    } else if (badgeCount > 0) {
      badgeScale.value = withSpring(1, { damping: 14, stiffness: 240 });
    } else {
      badgeScale.value = 0.7;
    }
    prevBadgeRef.current = badgeCount;
  }, [badgeCount, badgeScale, reduceMotion]);

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  useEffect(() => {
    if (reduceMotion) {
      liftY.value = isFocused ? -1 : 0;
      iconScale.value = isFocused ? 1.06 : 1;
      return;
    }
    liftY.value = withSpring(isFocused ? -1.5 : 0, {
      damping: 16,
      stiffness: 240,
    });
    iconScale.value = withSpring(isFocused ? 1.1 : 1, {
      damping: 15,
      stiffness: 250,
    });
  }, [isFocused, liftY, iconScale, reduceMotion]);

  const motionStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: pressScale.value * iconScale.value },
      { translateY: liftY.value },
    ],
  }));

  const activeColor = isFocused
    ? isDark
      ? BRAND_COLORS.navy
      : BRAND_COLORS.white
    : isDark
    ? '#A9B8D0'
    : BRAND_COLORS.slate600;

  const iconSize = isWideDock ? 20 : isSmallPhone ? 18 : 19.5;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        if (!reduceMotion) {
          pressScale.value = withSpring(0.92, { damping: 16, stiffness: 320 });
        }
      }}
      onPressOut={() => {
        if (!reduceMotion) {
          pressScale.value = withSpring(1, { damping: 14, stiffness: 240 });
        }
      }}
      style={[
        styles.tabItem,
        {
          width: tabWidth,
          flexDirection: isWideDock ? 'row' : 'column',
          gap: isWideDock ? 7 : 2,
        },
      ]}
      accessibilityRole="tab"
      accessibilityLabel={`${config.label} Tab`}
      accessibilityState={{ selected: isFocused }}
      testID={`tab-${routeName}`}
    >
      <Animated.View
        style={[
          styles.tabInnerMotion,
          isWideDock && styles.tabInnerWide,
          motionStyle,
        ]}
      >
        <View style={styles.iconWrap}>
          <SvkIcon
            name={config.icon}
            size={iconSize}
            color={activeColor}
            focused={isFocused}
          />
          {badgeCount > 0 && (
            <Animated.View
              style={[
                styles.badgeBubble,
                badgeAnimatedStyle,
                {
                  backgroundColor: tokens.brand.rose,
                  borderColor: isDark
                    ? BRAND_COLORS.navySurface
                    : BRAND_COLORS.white,
                },
              ]}
            >
              <Text style={styles.badgeText}>
                {badgeCount > 99 ? '99+' : badgeCount}
              </Text>
            </Animated.View>
          )}
        </View>

        <Text
          style={[
            styles.label,
            {
              color: activeColor,
              fontSize: isWideDock ? 12 : isSmallPhone ? 9.5 : 10.5,
              fontWeight: isFocused ? '800' : '600',
              opacity: isFocused ? 1 : 0.85,
              marginTop: isWideDock ? 0 : 2,
            },
          ]}
          numberOfLines={1}
        >
          {config.label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    pointerEvents: 'box-none',
  },
  floatingDock: {
    borderWidth: 1.2,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
    elevation: 18,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  specularRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    opacity: 0.7,
  },
  topBeacon: {
    position: 'absolute',
    top: 0,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    zIndex: 5,
  },
  activePillContainer: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    overflow: 'hidden',
  },
  activePillGradient: {
    flex: 1,
    borderWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    zIndex: 3,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  tabInnerMotion: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInnerWide: {
    flexDirection: 'row',
    gap: 7,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBubble: {
    position: 'absolute',
    top: -5,
    right: -9,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
    lineHeight: Platform.select({ ios: 10, android: 11 }),
  },
  label: {
    letterSpacing: 0.2,
  },
});

export default PremiumTabBar;
