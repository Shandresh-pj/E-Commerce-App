import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { BRAND_COLORS } from '../tokens/colors';
import { SvkIcon } from '../icons/SvkIcon';

export type AddToCartVariant = 'card' | 'compact' | 'detail';

export interface AddToCartButtonProps {
  quantity?: number;
  variant?: AddToCartVariant;
  inStock?: boolean;
  onAdd: () => void | Promise<void>;
  onIncrement?: () => void | Promise<void>;
  onDecrement?: () => void | Promise<void>;
  onViewCart?: () => void;
  onFeedbackTrigger?: () => void;
  showFloatingFeedback?: boolean;
  label?: string;
  addAccessibilityLabel?: string;
  incrementAccessibilityLabel?: string;
  decrementAccessibilityLabel?: string;
  viewCartAccessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export const AddToCartButton: React.FC<AddToCartButtonProps> = ({
  quantity = 0,
  variant = 'card',
  inStock = true,
  onAdd,
  onIncrement,
  onDecrement,
  onViewCart,
  onFeedbackTrigger,
  showFloatingFeedback = variant === 'card',
  label,
  addAccessibilityLabel = 'Add to cart',
  incrementAccessibilityLabel,
  decrementAccessibilityLabel = 'Decrease quantity',
  viewCartAccessibilityLabel = 'View Cart',
  style,
}) => {
  const { tokens, isDark } = useTheme();
  const { isSmallPhone, fs, rs } = useResponsive();
  const [justAdded, setJustAdded] = useState(false);

  const isMountedRef = useRef(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const btnScale = useSharedValue(1);
  const ringScale = useSharedValue(0.82);
  const ringOpacity = useSharedValue(0);
  const haloScale = useSharedValue(0.85);
  const haloOpacity = useSharedValue(0);
  const floatY = useSharedValue(4);
  const floatOpacity = useSharedValue(0);
  const qtyPulse = useSharedValue(1);
  const prevQtyRef = useRef(quantity);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (quantity > 0 && quantity !== prevQtyRef.current) {
      qtyPulse.value = withSequence(
        withSpring(1.26, { damping: 9, stiffness: 340 }),
        withSpring(1, { damping: 14, stiffness: 240 }),
      );
    }
    prevQtyRef.current = quantity;
  }, [quantity, qtyPulse]);

  const btnAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
    opacity: haloOpacity.value,
  }));

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.value }],
    opacity: floatOpacity.value,
  }));

  const qtyPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: qtyPulse.value }],
  }));

  const playAddAnimation = () => {
    setJustAdded(true);
    onFeedbackTrigger?.();

    btnScale.value = withSequence(
      withTiming(0.88, { duration: 70, easing: Easing.out(Easing.quad) }),
      withSpring(1.16, { damping: 9, stiffness: 340 }),
      withSpring(1, { damping: 13, stiffness: 240 }),
    );

    ringScale.value = 0.88;
    ringOpacity.value = 0.9;
    ringScale.value = withTiming(1.65, {
      duration: 420,
      easing: Easing.out(Easing.cubic),
    });
    ringOpacity.value = withTiming(0, { duration: 420 });

    haloScale.value = 0.92;
    haloOpacity.value = 0.5;
    haloScale.value = withTiming(1.95, {
      duration: 560,
      easing: Easing.out(Easing.cubic),
    });
    haloOpacity.value = withTiming(0, { duration: 560 });

    if (showFloatingFeedback) {
      floatY.value = 4;
      floatOpacity.value = 1;
      floatY.value = withTiming(-26, {
        duration: 620,
        easing: Easing.out(Easing.cubic),
      });
      floatOpacity.value = withSequence(
        withTiming(1, { duration: 140 }),
        withTiming(0, { duration: 480 }),
      );
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        setJustAdded(false);
      }
    }, 950);
  };

  const invokeSafely = (fn?: () => void | Promise<void>) => {
    if (!fn) return;
    try {
      Promise.resolve(fn()).catch(() => {});
    } catch {
      // Prevent synchronous or async callback failures from throwing uncaught errors
    }
  };

  const handlePrimaryAdd = () => {
    if (!inStock) return;
    playAddAnimation();
    if (quantity > 0 && onIncrement) {
      invokeSafely(onIncrement);
      return;
    }
    invokeSafely(onAdd);
  };

  const handleDecrement = () => {
    if (!inStock) return;
    btnScale.value = withSequence(
      withTiming(0.92, { duration: 65, easing: Easing.out(Easing.quad) }),
      withSpring(1, { damping: 14, stiffness: 240 }),
    );
    invokeSafely(onDecrement);
  };

  if (!inStock) {
    return (
      <View
        style={[
          styles.oosPill,
          variant === 'detail' && styles.oosDetail,
          {
            backgroundColor: isDark
              ? 'rgba(148, 163, 184, 0.16)'
              : 'rgba(148, 163, 184, 0.22)',
            borderColor: tokens.border.default,
          },
          style,
        ]}
      >
        <Text
          style={[
            styles.oosText,
            { color: tokens.content.tertiary },
            variant === 'detail' && { fontSize: 13.5 },
          ]}
        >
          Out of Stock
        </Text>
      </View>
    );
  }

  const isCompact = variant === 'compact';
  const isDetail = variant === 'detail';
  const pillHeight = isDetail ? 46 : isCompact ? rs(28) : rs(32);
  const pillRadius = pillHeight / 2;
  const ringWidth = isDetail ? 140 : isCompact ? rs(54) : rs(64);
  const incA11y = incrementAccessibilityLabel || addAccessibilityLabel;

  if (isDetail) {
    return (
      <View style={[styles.detailHost, style]}>
        {quantity === 0 ? (
          <View style={styles.btnHost}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.burstRing,
                {
                  width: ringWidth,
                  height: pillHeight,
                  borderRadius: pillRadius,
                  borderColor: justAdded
                    ? tokens.semantic.success
                    : tokens.brand.gold,
                },
                ringStyle,
              ]}
            />
            <Animated.View style={btnAnimStyle}>
              <Pressable
                onPress={handlePrimaryAdd}
                onPressIn={() => {
                  btnScale.value = withSpring(0.96, {
                    damping: 16,
                    stiffness: 300,
                  });
                }}
                onPressOut={() => {
                  btnScale.value = withSpring(1, {
                    damping: 14,
                    stiffness: 220,
                  });
                }}
                accessibilityRole="button"
                accessibilityLabel={addAccessibilityLabel}
              >
                <LinearGradient
                  colors={
                    justAdded
                      ? [tokens.semantic.success, '#059669']
                      : tokens.gradients.accent
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.detailAddBtn,
                    {
                      height: pillHeight,
                      borderRadius: pillRadius,
                      shadowColor: tokens.brand.primary,
                    },
                  ]}
                >
                  <SvkIcon
                    name={justAdded ? 'checkCircle' : 'bag'}
                    size={17}
                    color={justAdded ? '#FFFFFF' : tokens.brand.accentContrast}
                  />
                  <Text
                    style={[
                      styles.detailAddText,
                      {
                        color: justAdded
                          ? '#FFFFFF'
                          : tokens.brand.accentContrast,
                      },
                    ]}
                  >
                    {justAdded ? 'Added' : label || 'Add to Cart'}
                  </Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>
          </View>
        ) : (
          <View style={styles.detailActionRow}>
            <Animated.View
              style={[
                styles.detailStepperBox,
                {
                  height: pillHeight,
                  borderRadius: pillRadius,
                  backgroundColor: isDark ? '#102242' : BRAND_COLORS.primaryDeep,
                  borderColor: justAdded
                    ? tokens.semantic.success
                    : tokens.brand.gold,
                },
                btnAnimStyle,
              ]}
            >
              <Pressable
                style={styles.detailStepBtn}
                onPress={handleDecrement}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={decrementAccessibilityLabel}
              >
                <SvkIcon name="minus" size={14} color="#FFFFFF" />
              </Pressable>
              <Animated.Text style={[styles.detailStepQty, qtyPulseStyle]}>
                {quantity > 99 ? '99+' : quantity}
              </Animated.Text>
              <Pressable
                style={styles.detailStepBtn}
                onPress={handlePrimaryAdd}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={incA11y}
              >
                <SvkIcon name="plus" size={14} color={tokens.brand.gold} />
              </Pressable>
            </Animated.View>

            {onViewCart ? (
              <Pressable
                onPress={onViewCart}
                style={({ pressed }) => [
                  styles.viewCartPill,
                  {
                    height: pillHeight,
                    borderRadius: pillRadius,
                    backgroundColor: tokens.semantic.success,
                  },
                  pressed && { opacity: 0.88 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={viewCartAccessibilityLabel}
              >
                <Text style={styles.viewCartText}>View Cart</Text>
                <SvkIcon name="chevronRight" size={15} color="#FFFFFF" />
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.btnHost, style]}>
      {showFloatingFeedback ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.floatPlusOne, floatStyle]}
        >
          <LinearGradient
            colors={[tokens.semantic.success, '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.floatPlusPill}
          >
            <Text style={styles.floatPlusText}>+1 Added ✓</Text>
          </LinearGradient>
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: ringWidth,
            height: pillHeight,
            borderRadius: pillRadius,
            borderColor: tokens.brand.gold,
          },
          haloStyle,
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: ringWidth,
            height: pillHeight,
            borderRadius: pillRadius,
            borderColor: justAdded
              ? tokens.semantic.success
              : tokens.brand.gold,
          },
          ringStyle,
        ]}
      />

      {quantity > 0 ? (
        <Animated.View
          style={[
            styles.stepperCapsule,
            {
              height: pillHeight,
              borderRadius: pillRadius,
              backgroundColor: isDark ? '#102242' : BRAND_COLORS.primaryDeep,
              borderColor: justAdded
                ? tokens.semantic.success
                : tokens.brand.gold,
            },
            btnAnimStyle,
          ]}
        >
          <Pressable
            onPress={handleDecrement}
            style={[styles.stepperTap, { width: rs(isCompact ? 20 : 24) }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={decrementAccessibilityLabel}
          >
            <SvkIcon name="minus" size={isCompact ? 10 : 11} color="#FFFFFF" />
          </Pressable>
          <Animated.Text
            style={[
              styles.stepperQtyText,
              { fontSize: fs(isCompact ? 11 : 12) },
              qtyPulseStyle,
            ]}
          >
            {quantity > 99 ? '99+' : quantity}
          </Animated.Text>
          <Pressable
            onPress={handlePrimaryAdd}
            style={[styles.stepperTap, { width: rs(isCompact ? 20 : 24) }]}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={incA11y}
          >
            <SvkIcon
              name="plus"
              size={isCompact ? 10 : 11}
              color={tokens.brand.gold}
            />
          </Pressable>
        </Animated.View>
      ) : (
        <Animated.View style={btnAnimStyle}>
          <Pressable
            onPress={handlePrimaryAdd}
            onPressIn={() => {
              btnScale.value = withSpring(0.93, {
                damping: 15,
                stiffness: 320,
              });
            }}
            onPressOut={() => {
              btnScale.value = withSpring(1, { damping: 14, stiffness: 220 });
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={addAccessibilityLabel}
            style={({ pressed }) => [pressed && { opacity: 0.9 }]}
          >
            <LinearGradient
              colors={
                justAdded
                  ? [tokens.semantic.success, '#059669']
                  : tokens.gradients.accent
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.addCapsuleBtn,
                {
                  height: pillHeight,
                  borderRadius: pillRadius,
                  paddingHorizontal: rs(
                    isCompact ? 9 : isSmallPhone ? 10 : 12,
                  ),
                },
              ]}
            >
              <SvkIcon
                name={justAdded ? 'checkCircle' : 'plus'}
                size={isCompact ? 11 : 13}
                color={justAdded ? '#FFFFFF' : tokens.brand.accentContrast}
              />
              <Text
                style={[
                  styles.addCapsuleText,
                  {
                    color: justAdded ? '#FFFFFF' : tokens.brand.accentContrast,
                    fontSize: fs(isCompact ? 10.5 : isSmallPhone ? 11 : 11.5),
                  },
                ]}
              >
                {justAdded ? 'Added' : label || 'Add'}
              </Text>
            </LinearGradient>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  btnHost: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  floatPlusOne: {
    position: 'absolute',
    top: -16,
    right: 0,
    zIndex: 12,
  },
  floatPlusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
    elevation: 4,
  },
  floatPlusText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  addCapsuleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    elevation: 4,
  },
  addCapsuleText: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  stepperCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    paddingHorizontal: 4,
    elevation: 4,
  },
  stepperTap: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperQtyText: {
    color: '#FFFFFF',
    fontWeight: '900',
    paddingHorizontal: 4,
    textAlign: 'center',
  },
  oosPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oosDetail: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
  },
  oosText: {
    fontSize: 10,
    fontWeight: '800',
  },
  detailHost: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 7,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  detailAddText: {
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  detailActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailStepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    paddingHorizontal: 8,
    elevation: 4,
  },
  detailStepBtn: {
    width: 30,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailStepQty: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    minWidth: 22,
    textAlign: 'center',
  },
  viewCartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 5,
    elevation: 4,
  },
  viewCartText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});

export default AddToCartButton;
