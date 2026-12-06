import React, { useEffect, useId } from 'react';
import {
  AccessibilityInfo,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import {
  BRAND_COLORS,
  DARK_THEME_COLORS,
  LIGHT_THEME_COLORS,
} from '../../design-system/tokens/colors';

interface MovingBackgroundProps {
  theme?: 'auto' | 'light' | 'yellow' | 'dark' | 'yellow-dark';
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const MovingBackground: React.FC<MovingBackgroundProps> = ({
  theme = 'auto',
  children,
  style,
}) => {
  const { isDark: contextDark, tokens } = useTheme();
  const { width, height, isTablet, isLandscape } = useResponsive();
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const isDark =
    theme === 'auto'
      ? contextDark
      : theme === 'dark' || theme === 'yellow-dark';

  const auroraDriftY = useSharedValue(0);
  const auroraDriftX = useSharedValue(0);
  const goldBloomScale = useSharedValue(1);
  const sweepProgress = useSharedValue(-width * 0.45);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;

        auroraDriftY.value = withRepeat(
          withSequence(
            withTiming(-16, {
              duration: 6600,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(16, {
              duration: 6600,
              easing: Easing.inOut(Easing.sin),
            }),
          ),
          -1,
          true,
        );
        auroraDriftX.value = withRepeat(
          withSequence(
            withTiming(15, {
              duration: 8200,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(-15, {
              duration: 8200,
              easing: Easing.inOut(Easing.sin),
            }),
          ),
          -1,
          true,
        );
        goldBloomScale.value = withRepeat(
          withSequence(
            withTiming(1.09, {
              duration: 5800,
              easing: Easing.inOut(Easing.sin),
            }),
            withTiming(0.95, {
              duration: 5800,
              easing: Easing.inOut(Easing.sin),
            }),
          ),
          -1,
          true,
        );
        sweepProgress.value = withRepeat(
          withSequence(
            withTiming(width * 0.55, {
              duration: 9500,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(-width * 0.45, {
              duration: 9500,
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
  }, [auroraDriftX, auroraDriftY, goldBloomScale, sweepProgress, width]);

  const primaryAuroraStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: auroraDriftY.value },
      { translateX: auroraDriftX.value },
    ],
  }));

  const warmAuroraStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -auroraDriftY.value * 0.85 },
      { scale: goldBloomScale.value },
    ],
  }));

  const diagonalSilkStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sweepProgress.value }],
  }));

  const activePalette =
    theme === 'auto' ? tokens : isDark ? DARK_THEME_COLORS : LIGHT_THEME_COLORS;
  const bgBaseColor = activePalette.surface.base;
  const gradientBase: string[] = activePalette.gradients.screen;

  const vw = Math.max(320, width);
  const vh = Math.max(480, height);
  const meshSize = Math.min(vw * (isTablet || isLandscape ? 0.72 : 1.08), 540);
  const secondaryMeshSize = Math.min(vw * 0.9, 460);

  const lineStroke = isDark
    ? 'rgba(148, 163, 184, 0.06)'
    : 'rgba(37, 99, 235, 0.045)';
  const arcGoldStroke = isDark
    ? 'rgba(245, 196, 81, 0.095)'
    : 'rgba(180, 83, 9, 0.055)';
  const moteFill = isDark
    ? 'rgba(245, 196, 81, 0.34)'
    : 'rgba(37, 99, 235, 0.20)';

  return (
    <View style={[styles.container, { backgroundColor: bgBaseColor }, style]}>
      {/* Base Silk Atmospheric Wash */}
      <LinearGradient
        colors={gradientBase}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Sculpted Architectural Facets, Ribbons & Horizon Geometry */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width={vw} height={vh} viewBox={`0 0 ${vw} ${vh}`}>
          <Defs>
            <SvgLinearGradient
              id={`prismFacetA-${uid}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <Stop
                offset="0%"
                stopColor={
                  isDark ? BRAND_COLORS.primaryLight : BRAND_COLORS.primary
                }
                stopOpacity={isDark ? '0.09' : '0.055'}
              />
              <Stop offset="100%" stopColor={bgBaseColor} stopOpacity="0" />
            </SvgLinearGradient>
            <SvgLinearGradient
              id={`prismFacetB-${uid}`}
              x1="100%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <Stop
                offset="0%"
                stopColor={BRAND_COLORS.gold}
                stopOpacity={isDark ? '0.085' : '0.075'}
              />
              <Stop offset="100%" stopColor={bgBaseColor} stopOpacity="0" />
            </SvgLinearGradient>
          </Defs>

          {/* Faceted Diagonal Titanium Glass Ribbons */}
          <Polygon
            points={`0,0 ${vw * 0.72},0 ${vw * 0.28},${vh * 0.42} 0,${
              vh * 0.26
            }`}
            fill={`url(#prismFacetA-${uid})`}
          />
          <Polygon
            points={`${vw},${vh * 0.24} ${vw},${vh} ${vw * 0.24},${vh} ${
              vw * 0.62
            },${vh * 0.56}`}
            fill={`url(#prismFacetB-${uid})`}
          />

          {/* Sweeping Editorial Bezier Wave Contours */}
          <Path
            d={`M -30 ${vh * 0.21} Q ${vw * 0.48} ${vh * 0.09} ${vw + 30} ${
              vh * 0.27
            }`}
            stroke={lineStroke}
            strokeWidth="1.2"
            fill="none"
          />
          <Path
            d={`M -30 ${vh * 0.74} Q ${vw * 0.52} ${vh * 0.87} ${vw + 30} ${
              vh * 0.67
            }`}
            stroke={arcGoldStroke}
            strokeWidth="1.2"
            fill="none"
          />

          {/* Architectural Halo Rings */}
          <Circle
            cx={vw * 0.88}
            cy={vh * 0.14}
            r={Math.min(vw, vh) * 0.34}
            stroke={lineStroke}
            strokeWidth="1"
            strokeDasharray="6 8"
            fill="none"
          />
          <Circle
            cx={vw * 0.12}
            cy={vh * 0.86}
            r={Math.min(vw, vh) * 0.3}
            stroke={arcGoldStroke}
            strokeWidth="1"
            fill="none"
          />

          {/* Responsive Editorial Framing Guidelines */}
          <Line
            x1={vw * 0.08}
            y1="0"
            x2={vw * 0.08}
            y2={vh}
            stroke={lineStroke}
            strokeWidth="0.65"
          />
          <Line
            x1={vw * 0.92}
            y1="0"
            x2={vw * 0.92}
            y2={vh}
            stroke={lineStroke}
            strokeWidth="0.65"
          />

          {/* Precision Light Motes */}
          <Circle cx={vw * 0.16} cy={vh * 0.24} r="2.1" fill={moteFill} />
          <Circle cx={vw * 0.84} cy={vh * 0.34} r="1.8" fill={moteFill} />
          <Circle cx={vw * 0.28} cy={vh * 0.69} r="2" fill={moteFill} />
        </Svg>
      </View>

      {/* Smooth Kinetic Feathered Radial Aurora Glows */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Animated.View
          style={[
            styles.auroraLayer,
            {
              width: meshSize,
              height: meshSize,
              top: -meshSize * 0.28,
              left: -meshSize * 0.22,
            },
            primaryAuroraStyle,
          ]}
        >
          <Svg width={meshSize} height={meshSize} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id={`auroraA-${uid}`} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={
                    isDark ? BRAND_COLORS.primaryHover : BRAND_COLORS.primary
                  }
                  stopOpacity={isDark ? '0.26' : '0.14'}
                />
                <Stop
                  offset="60%"
                  stopColor={BRAND_COLORS.auroraViolet}
                  stopOpacity={isDark ? '0.10' : '0.05'}
                />
                <Stop offset="100%" stopColor={bgBaseColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx="100" cy="100" r="100" fill={`url(#auroraA-${uid})`} />
          </Svg>
        </Animated.View>

        <Animated.View
          style={[
            styles.auroraLayer,
            {
              width: secondaryMeshSize,
              height: secondaryMeshSize,
              bottom: -secondaryMeshSize * 0.26,
              right: -secondaryMeshSize * 0.22,
            },
            warmAuroraStyle,
          ]}
        >
          <Svg
            width={secondaryMeshSize}
            height={secondaryMeshSize}
            viewBox="0 0 200 200"
          >
            <Defs>
              <RadialGradient id={`auroraB-${uid}`} cx="50%" cy="50%" r="50%">
                <Stop
                  offset="0%"
                  stopColor={BRAND_COLORS.gold}
                  stopOpacity={isDark ? '0.19' : '0.16'}
                />
                <Stop
                  offset="55%"
                  stopColor={BRAND_COLORS.rose}
                  stopOpacity={isDark ? '0.085' : '0.06'}
                />
                <Stop offset="100%" stopColor={bgBaseColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx="100" cy="100" r="100" fill={`url(#auroraB-${uid})`} />
          </Svg>
        </Animated.View>

        {/* Subtle Silk Horizon Light Veil */}
        <Animated.View
          style={[
            styles.silkVeil,
            {
              top: vh * 0.38,
              width: vw * 0.72,
              height: vh * 0.22,
            },
            diagonalSilkStyle,
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? [
                    'rgba(59,130,246,0)',
                    'rgba(245,196,81,0.05)',
                    'rgba(59,130,246,0)',
                  ]
                : [
                    'rgba(255,255,255,0)',
                    'rgba(255,255,255,0.48)',
                    'rgba(255,255,255,0)',
                  ]
            }
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </View>

      {/* Screen Content Foreground */}
      <View style={[styles.content, { backgroundColor: 'transparent' }]}>
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  auroraLayer: {
    position: 'absolute',
  },
  silkVeil: {
    position: 'absolute',
    borderRadius: 999,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    zIndex: 10,
  },
});

export default MovingBackground;
