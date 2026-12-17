import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../hooks/useTheme';
import { useResponsive } from '../../hooks/useResponsive';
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
  const opacity = useSharedValue(0.5);
  const shimmerX = useSharedValue(-160);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        opacity.value = withRepeat(
          withSequence(
            withTiming(0.9, {
              duration: 760,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(0.45, {
              duration: 760,
              easing: Easing.inOut(Easing.ease),
            }),
          ),
          -1,
          true,
        );
        shimmerX.value = withRepeat(
          withSequence(
            withTiming(280, {
              duration: 1350,
              easing: Easing.inOut(Easing.ease),
            }),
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
  }, [opacity, shimmerX]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { skewX: '-18deg' }],
  }));

  return (
    <Animated.View
      style={[
        styles.base,
        {
          width,
          height,
          borderRadius: RADIUS[radius],
          backgroundColor: isDark
            ? 'rgba(255, 255, 255, 0.08)'
            : tokens.surface.interactive,
          borderColor: isDark
            ? 'rgba(255, 255, 255, 0.06)'
            : 'rgba(15, 23, 42, 0.05)',
        },
        animStyle,
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.shimmerWrap, shimmerStyle]}
      >
        <LinearGradient
          colors={
            isDark
              ? [
                  'transparent',
                  'rgba(246, 196, 83, 0.08)',
                  'rgba(255, 255, 255, 0.14)',
                  'transparent',
                ]
              : [
                  'transparent',
                  'rgba(255, 255, 255, 0.55)',
                  'rgba(246, 196, 83, 0.16)',
                  'transparent',
                ]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
};

export const ProductCardSkeleton: React.FC<{
  width: number;
  imageHeight?: number;
}> = ({ width, imageHeight = 148 }) => {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.cardSkeleton,
        {
          width,
          backgroundColor: tokens.surface.glassStrong,
          borderColor: tokens.surface.glassBorder,
        },
      ]}
    >
      <SkeletonState width="100%" height={imageHeight} radius="md" />
      <View style={styles.cardSkeletonBody}>
        <SkeletonState width="88%" height={13} radius="xs" />
        <SkeletonState
          width="58%"
          height={13}
          radius="xs"
          style={{ marginTop: 6 }}
        />
        <View style={styles.cardSkeletonRow}>
          <SkeletonState width={46} height={18} radius="sm" />
          <SkeletonState width={68} height={28} radius="lg" />
        </View>
      </View>
    </View>
  );
};

export const CategoryCardSkeleton: React.FC<{ width?: number }> = ({
  width = 112,
}) => {
  const { tokens } = useTheme();
  return (
    <View
      style={[
        styles.catSkeleton,
        {
          width,
          backgroundColor: tokens.surface.glassStrong,
          borderColor: tokens.surface.glassBorder,
        },
      ]}
    >
      <SkeletonState width={46} height={46} radius="md" />
      <SkeletonState
        width="76%"
        height={12}
        radius="xs"
        style={{ marginTop: 8 }}
      />
      <SkeletonState
        width="48%"
        height={10}
        radius="xs"
        style={{ marginTop: 4 }}
      />
    </View>
  );
};

export const DetailSheetSkeleton: React.FC = () => {
  const { isSmallPhone } = useResponsive();
  return (
    <View style={styles.detailWrap}>
      <SkeletonState
        width="100%"
        height={isSmallPhone ? 210 : 250}
        radius="lg"
      />
      <View style={styles.detailThumbs}>
        {[1, 2, 3, 4].map(n => (
          <SkeletonState key={n} width={54} height={54} radius="md" />
        ))}
      </View>
      <View style={styles.detailMetaRow}>
        <SkeletonState width={72} height={22} radius="lg" />
        <SkeletonState width={54} height={22} radius="lg" />
        <SkeletonState width={118} height={22} radius="lg" />
      </View>
      <SkeletonState
        width="78%"
        height={24}
        radius="sm"
        style={{ marginTop: 12 }}
      />
      <SkeletonState
        width="100%"
        height={64}
        radius="lg"
        style={{ marginTop: 14 }}
      />
      <View style={styles.detailFeatures}>
        {[1, 2, 3].map(n => (
          <SkeletonState
            key={n}
            width="31%"
            height={66}
            radius="md"
          />
        ))}
      </View>
      <SkeletonState
        width="100%"
        height={110}
        radius="lg"
        style={{ marginTop: 14 }}
      />
    </View>
  );
};

export const CheckoutStepSkeleton: React.FC = () => (
  <View style={styles.checkoutWrap}>
    <SkeletonState width="48%" height={20} radius="sm" />
    <SkeletonState
      width="100%"
      height={122}
      radius="lg"
      style={{ marginTop: 12 }}
    />
    <SkeletonState
      width="100%"
      height={92}
      radius="lg"
      style={{ marginTop: 12 }}
    />
    <SkeletonState
      width="100%"
      height={92}
      radius="lg"
      style={{ marginTop: 12 }}
    />
  </View>
);

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  shimmerWrap: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 110,
  },
  cardSkeleton: {
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  cardSkeletonBody: {
    padding: 12,
  },
  cardSkeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  catSkeleton: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 12,
    alignItems: 'center',
    marginRight: 10,
  },
  detailWrap: {
    padding: 18,
  },
  detailThumbs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  detailMetaRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  detailFeatures: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  checkoutWrap: {
    paddingTop: 12,
  },
});
