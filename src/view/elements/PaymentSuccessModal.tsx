import React, { useEffect } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { ShimmerButton } from '../../design-system/components/AnimatedPrimitives';
import {
  PaymentSuccessReceipt,
  usePaymentSuccess,
} from '../../shared/context/PaymentSuccessContext';

interface PaymentSuccessModalProps {
  visible?: boolean;
  receipt?: PaymentSuccessReceipt | null;
  onDismiss?: () => void;
}

const SPARKLES = [
  { top: 14, left: 22, size: 7, color: '#F5C451' },
  { top: 26, right: 26, size: 8, color: '#34D399' },
  { top: 68, left: 14, size: 5, color: '#60A5FA' },
  { top: 72, right: 16, size: 6, color: '#F5C451' },
  { top: 44, left: 56, size: 4, color: '#34D399' },
  { top: 40, right: 58, size: 5, color: '#93C5FD' },
];

export const PaymentSuccessModalView: React.FC<PaymentSuccessModalProps> = ({
  visible: propVisible,
  receipt: propReceipt,
  onDismiss: propOnDismiss,
}) => {
  const ctx = usePaymentSuccess();
  const visible = propVisible !== undefined ? propVisible : ctx.visible;
  const receipt = propReceipt !== undefined ? propReceipt : ctx.receipt;
  const onDismiss = propOnDismiss || ctx.hidePaymentSuccess;

  const { tokens, isDark } = useTheme();
  const { width, isSmallPhone, isTablet, formMaxWidth, contentPadding, fs } =
    useResponsive();
  const insets = useSafeAreaInsets();

  const scaleAnim = useSharedValue(0.84);
  const opacityAnim = useSharedValue(0);
  const crestScale = useSharedValue(0.4);
  const ring1Scale = useSharedValue(0.8);
  const ring1Opacity = useSharedValue(0.65);
  const ring2Scale = useSharedValue(0.8);
  const ring2Opacity = useSharedValue(0.45);
  const sparkleFloat = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;

    scaleAnim.value = 0.84;
    opacityAnim.value = 0;
    crestScale.value = 0.4;
    ring1Scale.value = 0.85;
    ring1Opacity.value = 0.7;
    ring2Scale.value = 0.85;
    ring2Opacity.value = 0.45;
    sparkleFloat.value = 0;

    opacityAnim.value = withTiming(1, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
    scaleAnim.value = withSpring(1, {
      damping: 14,
      stiffness: 190,
      mass: 0.85,
    });
    crestScale.value = withSpring(1, {
      damping: 11,
      stiffness: 220,
    });
    ring1Scale.value = withRepeat(
      withTiming(1.75, { duration: 1500, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
    ring1Opacity.value = withRepeat(
      withTiming(0, { duration: 1500, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
    ring2Scale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration: 320 }),
        withTiming(2.15, { duration: 1500, easing: Easing.out(Easing.quad) }),
      ),
      -1,
      false,
    );
    ring2Opacity.value = withRepeat(
      withSequence(
        withTiming(0.48, { duration: 320 }),
        withTiming(0, { duration: 1500, easing: Easing.out(Easing.quad) }),
      ),
      -1,
      false,
    );
    sparkleFloat.value = withRepeat(
      withSequence(
        withTiming(-7, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
        withTiming(7, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [
    visible,
    opacityAnim,
    scaleAnim,
    crestScale,
    ring1Scale,
    ring1Opacity,
    ring2Scale,
    ring2Opacity,
    sparkleFloat,
  ]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: opacityAnim.value,
    transform: [{ scale: scaleAnim.value }],
  }));

  const crestAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: crestScale.value }],
  }));

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring1Scale.value }],
    opacity: ring1Opacity.value,
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ring2Scale.value }],
    opacity: ring2Opacity.value,
  }));

  const sparkleAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sparkleFloat.value }],
  }));

  if (!visible || !receipt) return null;

  const modalMaxWidth = Math.min(
    width - contentPadding * 2,
    isTablet ? formMaxWidth : 416,
  );
  const amountFormatted = Number(receipt.amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View
        style={[
          s.backdrop,
          {
            backgroundColor: 'rgba(2, 6, 23, 0.78)',
            paddingBottom: Math.max(insets.bottom + 16, 24),
          },
        ]}
      >
        <Animated.View
          style={[
            s.card,
            {
              width: modalMaxWidth,
              backgroundColor: isDark ? '#0B1326' : '#FFFFFF',
              borderColor: isDark
                ? 'rgba(52, 211, 153, 0.42)'
                : 'rgba(16, 185, 129, 0.34)',
            },
            cardAnimStyle,
          ]}
          accessibilityLabel="Payment Success Popup"
        >
          {/* Celebration Sapphire × Emerald Header Stage */}
          <LinearGradient
            colors={['#07142E', '#0F2E5A', '#065F46']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.heroStage}
          >
            {/* Floating sparkles */}
            <Animated.View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, sparkleAnimStyle]}
            >
              {SPARKLES.map((sp, i) => (
                <View
                  key={`sp-${i}`}
                  style={[
                    s.sparkleDot,
                    {
                      top: sp.top,
                      left: sp.left,
                      right: sp.right,
                      width: sp.size,
                      height: sp.size,
                      borderRadius: sp.size / 2,
                      backgroundColor: sp.color,
                    },
                  ]}
                />
              ))}
            </Animated.View>

            {/* Expanding Halo Rings + Check Crest */}
            <View style={s.crestWrap}>
              <Animated.View style={[s.haloRing, ring2Style]} />
              <Animated.View style={[s.haloRing, s.haloInner, ring1Style]} />
              <Animated.View style={crestAnimStyle}>
                <LinearGradient
                  colors={['#34D399', '#10B981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={s.crestCircle}
                >
                  <SvkIcon name="checkCircle" size={38} color="#FFFFFF" />
                </LinearGradient>
              </Animated.View>
            </View>

            <View style={s.verifiedPill}>
              <SvkIcon name="shieldCheck" size={12} color="#34D399" />
              <Text style={s.verifiedPillText}>PAYMENT CONFIRMED</Text>
            </View>

            <Text
              style={[
                s.title,
                { fontSize: fs(isTablet ? 23 : isSmallPhone ? 19.5 : 22) },
              ]}
            >
              Payment Successful!
            </Text>
            <Text
              style={[
                s.amountText,
                { fontSize: fs(isSmallPhone ? 29 : 34) },
              ]}
            >
              ₹{amountFormatted}
            </Text>
          </LinearGradient>

          {/* Body Receipt Content */}
          <View style={[s.body, { padding: isSmallPhone ? 16 : 20 }]}>
            <Text
              style={[
                s.subtitle,
                {
                  color: tokens.content.secondary,
                  fontSize: fs(isSmallPhone ? 12 : 13),
                },
              ]}
            >
              {receipt.message ||
                `Your payment via ${receipt.appLabel} was completed and verified securely.`}
            </Text>

            {/* Ticket-Style Receipt Details */}
            <View
              style={[
                s.receiptBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.04)'
                    : '#F8FAFC',
                  borderColor: isDark
                    ? 'rgba(148,163,184,0.18)'
                    : '#E2E8F0',
                },
              ]}
            >
              <View style={s.receiptRow}>
                <Text style={[s.receiptKey, { color: tokens.content.tertiary }]}>
                  Paid via
                </Text>
                <Text
                  style={[s.receiptVal, { color: tokens.content.primary }]}
                  numberOfLines={1}
                >
                  {receipt.appLabel}
                </Text>
              </View>

              {receipt.upiId ? (
                <View style={s.receiptRow}>
                  <Text style={[s.receiptKey, { color: tokens.content.tertiary }]}>
                    UPI Ref
                  </Text>
                  <Text
                    style={[s.receiptVal, { color: tokens.content.primary }]}
                    numberOfLines={1}
                  >
                    {receipt.upiId}
                  </Text>
                </View>
              ) : null}

              <View style={s.receiptRow}>
                <Text style={[s.receiptKey, { color: tokens.content.tertiary }]}>
                  Txn ID
                </Text>
                <Text
                  style={[s.receiptVal, s.monoVal, { color: tokens.brand.primary }]}
                  numberOfLines={1}
                >
                  {receipt.transactionId}
                </Text>
              </View>

              <View
                style={[
                  s.dashedRule,
                  {
                    borderColor: isDark
                      ? 'rgba(148,163,184,0.2)'
                      : '#CBD5E1',
                  },
                ]}
              />

              <View style={s.receiptRow}>
                <Text style={[s.receiptKey, { color: tokens.content.tertiary }]}>
                  Time
                </Text>
                <Text style={[s.receiptVal, { color: tokens.content.primary }]}>
                  {receipt.paidAt}
                </Text>
              </View>
              <View style={s.receiptRow}>
                <Text style={[s.receiptKey, { color: tokens.content.tertiary }]}>
                  Status
                </Text>
                <View style={s.statusOkPill}>
                  <Text style={s.statusOkText}>VERIFIED & PAID</Text>
                </View>
              </View>
            </View>

            <ShimmerButton
              title="Done"
              variant="sapphire"
              onPress={onDismiss}
              accessibilityLabel="Payment Success Dismiss Button"
              style={s.doneBtn}
            />

            <TouchableOpacity
              onPress={onDismiss}
              style={s.secondaryClose}
              hitSlop={8}
            >
              <Text
                style={[
                  s.secondaryCloseText,
                  { color: tokens.content.tertiary },
                ]}
              >
                Continue Shopping
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  card: {
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 26,
  },
  heroStage: {
    alignItems: 'center',
    paddingTop: 26,
    paddingBottom: 20,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  sparkleDot: {
    position: 'absolute',
    opacity: 0.85,
  },
  crestWrap: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  haloRing: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: 'rgba(52, 211, 153, 0.55)',
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  haloInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderColor: 'rgba(245, 196, 81, 0.5)',
  },
  crestCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    elevation: 10,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.45)',
    marginBottom: 8,
  },
  verifiedPillText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.9,
    color: '#D1FAE5',
  },
  title: {
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  amountText: {
    color: '#F5C451',
    fontWeight: '900',
    marginTop: 4,
    letterSpacing: 0.3,
  },
  body: {
    alignItems: 'center',
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 14,
  },
  receiptBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  receiptKey: {
    fontSize: 12,
    fontWeight: '700',
  },
  receiptVal: {
    fontSize: 12.5,
    fontWeight: '800',
    maxWidth: '64%',
    textAlign: 'right',
  },
  monoVal: {
    fontSize: 11.5,
  },
  dashedRule: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginVertical: 2,
  },
  statusOkPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  statusOkText: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  doneBtn: {
    width: '100%',
    marginTop: 18,
  },
  secondaryClose: {
    marginTop: 12,
    paddingVertical: 4,
  },
  secondaryCloseText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});

export default PaymentSuccessModalView;
