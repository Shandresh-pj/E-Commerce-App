import React, { useEffect } from 'react';
import {
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
  AccessibilityInfo,
} from 'react-native';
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
import { useTheme } from '../../shared/context/ThemeContext';
import { BRAND_COLORS } from '../tokens/colors';
import { MOTION } from '../tokens/motion';
import { SvkIcon } from '../icons/SvkIcon';
import { SvkLoader } from './SvkLoader';

/* -------------------------------------------------------------------------- */
/*                       STAGGERED ENTRANCE CONTAINER                         */
/* -------------------------------------------------------------------------- */
interface FadeInSlideViewProps {
  delay?: number;
  offsetY?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

let cachedReduceMotion = false;
if (typeof AccessibilityInfo?.isReduceMotionEnabled === 'function') {
  AccessibilityInfo.isReduceMotionEnabled()
    .then(reduced => {
      cachedReduceMotion = Boolean(reduced);
    })
    .catch(() => {});
}
if (typeof AccessibilityInfo?.addEventListener === 'function') {
  try {
    AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      cachedReduceMotion = Boolean(reduced);
    });
  } catch {
    // ignore listener error in older/mocked RN test environments
  }
}

export const FadeInSlideView: React.FC<FadeInSlideViewProps> = ({
  delay = 0,
  offsetY = 18,
  direction = 'up',
  distance,
  duration = 420,
  style,
  children,
}) => {
  const shift = distance ?? offsetY;
  const initialX =
    direction === 'left' ? shift : direction === 'right' ? -shift : 0;
  const initialY =
    direction === 'up' ? shift : direction === 'down' ? -shift : 0;

  const opacity = useSharedValue(cachedReduceMotion ? 1 : 0.05);
  const translateX = useSharedValue(cachedReduceMotion ? 0 : initialX);
  const translateY = useSharedValue(cachedReduceMotion ? 0 : initialY);
  const scale = useSharedValue(cachedReduceMotion ? 1 : 0.985);

  useEffect(() => {
    if (cachedReduceMotion) {
      opacity.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      scale.value = 1;
      return;
    }

    const clampedDelay = Math.min(delay, 320);
    opacity.value = withDelay(
      clampedDelay,
      withTiming(1, {
        duration,
        easing: Easing.out(Easing.cubic),
      }),
    );
    translateX.value = withDelay(
      clampedDelay,
      withSpring(0, { damping: 18, stiffness: 150, mass: 0.9 }),
    );
    translateY.value = withDelay(
      clampedDelay,
      withSpring(0, { damping: 18, stiffness: 150, mass: 0.9 }),
    );
    scale.value = withDelay(
      clampedDelay,
      withSpring(1, { damping: 18, stiffness: 150 }),
    );
  }, [delay, duration, opacity, scale, translateX, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return <Animated.View style={[animStyle, style]}>{children}</Animated.View>;
};

/* -------------------------------------------------------------------------- */
/*                         TACTILE SPRING PRESSABLE                           */
/* -------------------------------------------------------------------------- */
interface ScalePressableProps extends PressableProps {
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const ScalePressable: React.FC<ScalePressableProps> = ({
  scaleTo = MOTION.press.scale,
  style,
  children,
  onPressIn,
  onPressOut,
  ...props
}) => {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, style]}>
      <Pressable
        onPressIn={e => {
          if (!cachedReduceMotion) {
            scale.value = withTiming(scaleTo, {
              duration: MOTION.press.duration,
              easing: Easing.out(Easing.cubic),
            });
          }
          onPressIn?.(e);
        }}
        onPressOut={e => {
          if (!cachedReduceMotion) {
            scale.value = withTiming(1, {
              duration: MOTION.press.duration,
              easing: Easing.out(Easing.cubic),
            });
          } else {
            scale.value = 1;
          }
          onPressOut?.(e);
        }}
        {...props}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};

/* -------------------------------------------------------------------------- */
/*                     LUXURY SHIMMER GRADIENT CTA BUTTON                     */
/* -------------------------------------------------------------------------- */
interface ShimmerButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'accent' | 'sapphire' | 'champagne' | 'rose';
  loading?: boolean;
  disabled?: boolean;
  rightIcon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

export const ShimmerButton: React.FC<ShimmerButtonProps> = ({
  title,
  onPress,
  variant = 'sapphire',
  loading = false,
  disabled = false,
  rightIcon,
  leftIcon,
  style,
  textStyle,
  accessibilityLabel,
}) => {
  const { tokens } = useTheme();
  const scale = useSharedValue(1);
  const shimmerX = useSharedValue(-160);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        shimmerX.value = withRepeat(
          withSequence(
            withDelay(
              1400,
              withTiming(340, {
                duration: 1100,
                easing: Easing.inOut(Easing.ease),
              }),
            ),
            withTiming(-160, { duration: 0 }),
          ),
          -1,
          false,
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [shimmerX]);

  const animScale = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { skewX: '-20deg' }],
  }));

  const colors =
    variant === 'accent'
      ? tokens.gradients.accent
      : variant === 'champagne'
      ? [BRAND_COLORS.primaryPressed, BRAND_COLORS.primary, BRAND_COLORS.primaryHover]
      : variant === 'rose'
      ? [BRAND_COLORS.rose, BRAND_COLORS.roseDeep, BRAND_COLORS.roseCrimson]
      : tokens.gradients.primary;

  const textColor =
    variant === 'accent'
      ? tokens.brand.accentContrast
      : variant === 'champagne'
      ? BRAND_COLORS.white
      : tokens.brand.onPrimary;
  const shadowColor =
    variant === 'accent'
      ? tokens.brand.accentPressed
      : variant === 'champagne'
      ? BRAND_COLORS.primaryPressed
      : variant === 'rose'
      ? BRAND_COLORS.roseDeep
      : BRAND_COLORS.primary;

  const useSheen = Platform.OS !== 'android';

  return (
    <Animated.View
      style={[
        shimmerStyles.wrapper,
        { shadowColor, opacity: disabled ? 0.55 : 1 },
        animScale,
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        disabled={disabled || loading}
        onPress={onPress}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 16, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 14, stiffness: 220 });
        }}
        style={shimmerStyles.pressable}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.4 }}
          style={shimmerStyles.gradient}
        >
          {useSheen && (
            <Animated.View
              pointerEvents="none"
              style={[shimmerStyles.sheen, shimmerStyle]}
            >
              <LinearGradient
                colors={[
                  'rgba(255, 255, 255, 0)',
                  'rgba(255, 255, 255, 0.24)',
                  'rgba(255, 255, 255, 0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFillObject}
              />
            </Animated.View>
          )}
          {loading ? (
            <SvkLoader variant="inline" size="sm" color={textColor} />
          ) : (
            <View style={shimmerStyles.innerRow}>
              {leftIcon}
              <Text
                style={[shimmerStyles.text, { color: textColor }, textStyle]}
              >
                {title}
              </Text>
              {rightIcon}
            </View>
          )}
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

const shimmerStyles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 18,
    elevation: 10,
    overflow: 'hidden',
  },
  pressable: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 96,
  },
  innerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  text: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});

/* -------------------------------------------------------------------------- */
/*                       QUICK THEME TOGGLE PILL                              */
/* -------------------------------------------------------------------------- */
export const ThemeTogglePill: React.FC<{
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}> = ({ style, compact = false }) => {
  const { isDark, toggleTheme, tokens } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={[animStyle, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'
        }
        onPress={toggleTheme}
        onPressIn={() => {
          scale.value = withSpring(0.92, { damping: 15, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 14, stiffness: 220 });
        }}
        style={[
          toggleStyles.pill,
          {
            backgroundColor: tokens.surface.glassStrong,
            borderColor: tokens.surface.glassBorder,
            paddingHorizontal: compact ? 10 : 12,
          },
        ]}
      >
        <SvkIcon
          name={isDark ? 'sun' : 'moon'}
          size={15}
          color={tokens.brand.accent}
        />
        {!compact && (
          <Text style={[toggleStyles.label, { color: tokens.content.primary }]}>
            {isDark ? 'Light' : 'Dark'}
          </Text>
        )}
      </Pressable>
    </Animated.View>
  );
};

/* -------------------------------------------------------------------------- */
/*                       PULSING LUXURY AURA INDICATOR                        */
/* -------------------------------------------------------------------------- */
export const PulseAuraDot: React.FC<{
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ color, size = 8, style }) => {
  const { tokens } = useTheme();
  const dotColor = color || tokens.brand.rose;
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.65);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        ringScale.value = withRepeat(
          withSequence(
            withTiming(2.15, {
              duration: 1400,
              easing: Easing.out(Easing.cubic),
            }),
            withTiming(1, { duration: 0 }),
          ),
          -1,
          false,
        );
        ringOpacity.value = withRepeat(
          withSequence(
            withTiming(0, { duration: 1400, easing: Easing.out(Easing.cubic) }),
            withTiming(0.65, { duration: 0 }),
          ),
          -1,
          false,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ringOpacity, ringScale]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));

  const boxSize = size * 2.4;
  return (
    <View
      style={[
        {
          width: boxSize,
          height: boxSize,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: dotColor,
          },
          pulseStyle,
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: dotColor,
        }}
      />
    </View>
  );
};

const toggleStyles = StyleSheet.create({
  pill: {
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: BRAND_COLORS.slate900,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
