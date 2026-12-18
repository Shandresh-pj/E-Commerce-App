import React, { useEffect, useId } from 'react';
import {
  AccessibilityInfo,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';

export type SvkLoaderVariant = 'inline' | 'section' | 'overlay';
export type SvkLoaderSize = 'sm' | 'md' | 'lg' | 'xl';

export interface SvkLoaderProps {
  variant?: SvkLoaderVariant;
  size?: SvkLoaderSize;
  color?: string;
  label?: string;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const SvkLoader: React.FC<SvkLoaderProps> = ({
  variant = 'section',
  size,
  color,
  label,
  subtitle,
  style,
  accessibilityLabel = 'Loading',
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { tokens, isDark } = useTheme();
  const { width, isSmallPhone, isTablet, fs } = useResponsive();

  const resolvedSizeKey: SvkLoaderSize =
    size || (variant === 'inline' ? 'sm' : variant === 'overlay' ? 'lg' : 'lg');

  const diameter = (() => {
    const scaleBoost = isTablet ? 1.15 : isSmallPhone ? 0.88 : 1;
    switch (resolvedSizeKey) {
      case 'sm':
        return Math.round(18 * scaleBoost);
      case 'md':
        return Math.round(32 * scaleBoost);
      case 'xl':
        return Math.round(68 * scaleBoost);
      case 'lg':
      default:
        return Math.round(52 * scaleBoost);
    }
  })();

  const rotation = useSharedValue(0);
  const arcBreath = useSharedValue(1);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        rotation.value = withRepeat(
          withTiming(360, { duration: 850, easing: Easing.linear }),
          -1,
          false,
        );
        arcBreath.value = withRepeat(
          withSequence(
            withTiming(0.84, {
              duration: 700,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(1, {
              duration: 700,
              easing: Easing.inOut(Easing.ease),
            }),
          ),
          -1,
          true,
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [arcBreath, rotation]);

  const spinnerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
    opacity: arcBreath.value,
  }));

  const primaryTone = color || tokens.brand.primary;
  const accentTone = color || tokens.brand.accent || tokens.brand.gold;

  const renderSpinnerGraphic = () => {
    const strokeWidth = diameter <= 22 ? 2.2 : diameter <= 36 ? 2.6 : 3.2;

    return (
      <View
        style={[styles.graphicFrame, { width: diameter, height: diameter }]}
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
      >
        <Animated.View style={[StyleSheet.absoluteFill, spinnerAnimStyle]}>
          <Svg width={diameter} height={diameter} viewBox="0 0 44 44">
            <Defs>
              <LinearGradient
                id={`svkLoaderArc-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <Stop offset="0%" stopColor={primaryTone} stopOpacity="1" />
                <Stop offset="65%" stopColor={accentTone} stopOpacity="0.95" />
                <Stop offset="100%" stopColor={accentTone} stopOpacity="0.06" />
              </LinearGradient>
            </Defs>
            {/* Subtle track */}
            <Circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke={
                isDark
                  ? 'rgba(255, 255, 255, 0.12)'
                  : 'rgba(15, 23, 42, 0.08)'
              }
              strokeWidth={strokeWidth}
            />
            {/* Precision sweep arc */}
            <Circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              stroke={`url(#svkLoaderArc-${uid})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray="76 38"
            />
          </Svg>
        </Animated.View>
      </View>
    );
  };

  if (variant === 'inline') {
    return (
      <View style={[styles.inlineRow, style]}>
        {renderSpinnerGraphic()}
        {label ? (
          <Text
            style={[
              styles.inlineLabel,
              {
                color: color || tokens.content.secondary,
                fontSize: fs(isSmallPhone ? 12 : 13),
              },
            ]}
          >
            {label}
          </Text>
        ) : null}
      </View>
    );
  }

  const content = (
    <View
      style={[styles.sectionInner, variant === 'section' ? style : undefined]}
    >
      {renderSpinnerGraphic()}
      {label ? (
        <Text
          style={[
            styles.labelText,
            {
              color: tokens.content.primary,
              fontSize: fs(isTablet ? 15.5 : isSmallPhone ? 13 : 14),
            },
          ]}
        >
          {label}
        </Text>
      ) : null}
      {subtitle ? (
        <Text
          style={[
            styles.subtitleText,
            {
              color: tokens.content.secondary,
              fontSize: fs(isSmallPhone ? 11.5 : 12.5),
            },
          ]}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );

  if (variant === 'overlay') {
    const cardMaxWidth = Math.min(width - 56, isTablet ? 340 : 288);
    return (
      <View
        style={[
          styles.overlayWrap,
          { backgroundColor: tokens.surface.backdrop },
          style,
        ]}
      >
        <View
          style={[
            styles.overlayCard,
            {
              width: cardMaxWidth,
              backgroundColor: tokens.surface.card,
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.14)'
                : 'rgba(15, 23, 42, 0.08)',
            },
          ]}
        >
          {content}
        </View>
      </View>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  graphicFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  inlineLabel: {
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  sectionInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  labelText: {
    marginTop: 14,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  subtitleText: {
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
  },
  overlayWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    padding: 24,
  },
  overlayCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingVertical: 24,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 14,
  },
});

export default SvkLoader;
