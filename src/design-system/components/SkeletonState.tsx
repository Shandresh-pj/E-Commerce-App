import React, { useEffect } from 'react';
import { ViewStyle, AccessibilityInfo } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS } from '../tokens/radius';

export interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  radius?: keyof typeof RADIUS;
  style?: ViewStyle;
}

export const SkeletonState: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  radius = 'sm',
  style,
}) => {
  const { tokens, isDark } = useTheme();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        opacity.value = withRepeat(
          withSequence(
            withTiming(0.88, {
              duration: 750,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(0.38, {
              duration: 750,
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
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: RADIUS[radius],
          backgroundColor: isDark
            ? 'rgba(255, 255, 255, 0.10)'
            : tokens.surface.interactive,
        },
        animStyle,
        style,
      ]}
    />
  );
};
