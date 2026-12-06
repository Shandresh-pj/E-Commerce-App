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
  withDelay,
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

  const outerRot = useSharedValue(0);
  const innerRot = useSharedValue(0);
  const corePulse = useSharedValue(0.88);
  const dot1 = useSharedValue(0.35);
  const dot2 = useSharedValue(0.35);
  const dot3 = useSharedValue(0.35);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        outerRot.value = withRepeat(
          withTiming(360, { duration: 1100, easing: Easing.linear }),
          -1,
          false,
        );
        innerRot.value = withRepeat(
          withTiming(-360, { duration: 1650, easing: Easing.linear }),
          -1,
          false,
        );
        corePulse.value = withRepeat(
          withSequence(
            withTiming(1.08, {
              duration: 750,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(0.88, {
              duration: 750,
              easing: Easing.inOut(Easing.ease),
            }),
          ),
          -1,
          true,
        );

        const dotSeq = (delayMs: number) =>
          withDelay(
            delayMs,
            withRepeat(
              withSequence(
                withTiming(1, { duration: 420 }),
                withTiming(0.3, { duration: 420 }),
              ),
              -1,
              true,
            ),
          );
        dot1.value = dotSeq(0);
        dot2.value = dotSeq(150);
        dot3.value = dotSeq(300);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [corePulse, dot1, dot2, dot3, innerRot, outerRot]);

  const outerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${outerRot.value}deg` }],
  }));

  const innerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${innerRot.value}deg` }],
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: corePulse.value }],
  }));

  const dotStyle1 = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const dotStyle2 = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const dotStyle3 = useAnimatedStyle(() => ({ opacity: dot3.value }));

  const primaryTone = color || tokens.brand.primary;
  const goldTone = color || tokens.brand.gold;

  const renderSpinnerGraphic = () => {
    const innerDiameter = Math.max(10, Math.round(diameter * 0.64));
    const coreDiameter = Math.max(4, Math.round(diameter * 0.24));
    const outerStroke = diameter <= 22 ? 2.4 : 3.2;
    const innerStroke = diameter <= 22 ? 1.8 : 2.5;

    return (
      <View
        style={[styles.graphicFrame, { width: diameter, height: diameter }]}
        accessibilityRole="progressbar"
        accessibilityLabel={accessibilityLabel}
      >
        {/* Outer rotating gradient arc */}
        <Animated.View style={[StyleSheet.absoluteFill, outerStyle]}>
          <Svg width={diameter} height={diameter} viewBox="0 0 48 48">
            <Defs>
              <LinearGradient
                id={`svkLoadOuter-${uid}`}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <Stop offset="0%" stopColor={primaryTone} />
                <Stop offset="60%" stopColor={goldTone} />
                <Stop offset="100%" stopColor={goldTone} stopOpacity="0.15" />
              </LinearGradient>
            </Defs>
            <Circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke={
                isDark ? 'rgba(255,255,255,0.08)' : 'rgba(37, 99, 235, 0.1)'
              }
              strokeWidth={outerStroke}
            />
            <Circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke={`url(#svkLoadOuter-${uid})`}
              strokeWidth={outerStroke}
              strokeLinecap="round"
              strokeDasharray="78 48"
            />
          </Svg>
        </Animated.View>

        {/* Inner counter-rotating ring (for md/lg/xl) */}
        {diameter >= 24 && (
          <Animated.View
            style={[
              styles.innerOrbitWrap,
              { width: innerDiameter, height: innerDiameter },
              innerStyle,
            ]}
          >
            <Svg
              width={innerDiameter}
              height={innerDiameter}
              viewBox="0 0 36 36"
            >
              <Defs>
                <LinearGradient
                  id={`svkLoadInner-${uid}`}
                  x1="100%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <Stop offset="0%" stopColor={goldTone} />
                  <Stop
                    offset="100%"
                    stopColor={primaryTone}
                    stopOpacity="0.2"
                  />
                </LinearGradient>
              </Defs>
              <Circle
                cx="18"
                cy="18"
                r="14"
                fill="none"
                stroke={`url(#svkLoadInner-${uid})`}
                strokeWidth={innerStroke}
                strokeLinecap="round"
                strokeDasharray="44 44"
              />
            </Svg>
          </Animated.View>
        )}

        {/* Center Pulsing Gem Core */}
        {diameter >= 26 && (
          <Animated.View
            style={[
              styles.gemCore,
              {
                width: coreDiameter,
                height: coreDiameter,
                borderRadius: coreDiameter / 2,
                backgroundColor: tokens.brand.gold,
                shadowColor: tokens.brand.gold,
              },
              pulseStyle,
            ]}
          />
        )}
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
              fontSize: fs(isTablet ? 16 : isSmallPhone ? 13 : 14.5),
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
      {diameter >= 30 && (
        <View style={styles.dotsRow}>
          <Animated.View
            style={[
              styles.dot,
              { backgroundColor: tokens.brand.primary },
              dotStyle1,
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              { backgroundColor: tokens.brand.gold },
              dotStyle2,
            ]}
          />
          <Animated.View
            style={[
              styles.dot,
              { backgroundColor: tokens.brand.primary },
              dotStyle3,
            ]}
          />
        </View>
      )}
    </View>
  );

  if (variant === 'overlay') {
    const cardMaxWidth = Math.min(width - 48, isTablet ? 380 : 320);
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
              borderColor: tokens.border.gold,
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
  innerOrbitWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gemCore: {
    position: 'absolute',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 6,
    elevation: 4,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  inlineLabel: {
    fontWeight: '700',
  },
  sectionInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  labelText: {
    marginTop: 14,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.1,
  },
  subtitleText: {
    marginTop: 4,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 18,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  overlayWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    padding: 24,
  },
  overlayCard: {
    borderRadius: 26,
    borderWidth: 1.4,
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.3,
    shadowRadius: 22,
    elevation: 18,
  },
});

export default SvkLoader;
