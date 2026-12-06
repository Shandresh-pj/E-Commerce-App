import React, { useEffect } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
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

  const scaleAnim = useSharedValue(0.88);
  const opacityAnim = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scaleAnim.value = 0.88;
      opacityAnim.value = 0;
      opacityAnim.value = withTiming(1, {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      });
      scaleAnim.value = withSpring(1, {
        damping: 15,
        stiffness: 180,
      });
    }
  }, [opacityAnim, scaleAnim, visible]);

  const cardAnimStyle = useAnimatedStyle(() => ({
    opacity: opacityAnim.value,
    transform: [{ scale: scaleAnim.value }],
  }));

  if (!visible || !receipt) return null;

  const modalMaxWidth = Math.min(
    width - contentPadding * 2,
    isTablet ? formMaxWidth : 410,
  );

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
            backgroundColor: tokens.surface.backdrop,
            paddingBottom: Math.max(insets.bottom + 16, 24),
          },
        ]}
      >
        <Animated.View
          style={[
            s.card,
            {
              width: modalMaxWidth,
              backgroundColor: tokens.surface.card,
              borderColor: tokens.semantic.success,
              padding: isSmallPhone ? 18 : 24,
            },
            cardAnimStyle,
          ]}
          accessibilityLabel="Payment Success Popup"
        >
          {/* Glowing 3D Verified Crest */}
          <LinearGradient
            colors={['#10B981', '#059669']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.crestCircle}
          >
            <SvkIcon name="checkCircle" size={34} color="#FFFFFF" />
          </LinearGradient>

          <View
            style={[
              s.verifiedPill,
              { backgroundColor: tokens.semantic.successSoft },
            ]}
          >
            <Text
              style={[s.verifiedPillText, { color: tokens.semantic.success }]}
            >
              PAYMENT CONFIRMED
            </Text>
          </View>

          <Text
            style={[
              s.title,
              {
                color: tokens.content.primary,
                fontSize: fs(isTablet ? 24 : isSmallPhone ? 19.5 : 22),
              },
            ]}
          >
            Payment Successful!
          </Text>

          <Text
            style={[
              s.subtitle,
              {
                color: tokens.content.secondary,
                fontSize: fs(isSmallPhone ? 12.5 : 13.5),
              },
            ]}
          >
            {receipt.message ||
              `Your payment via ${receipt.appLabel} was completed and verified securely.`}
          </Text>

          {/* Amount Callout */}
          <Text
            style={[
              s.amountText,
              {
                color: isDark ? tokens.brand.gold : tokens.brand.primary,
                fontSize: fs(isSmallPhone ? 28 : 32),
              },
            ]}
          >
            ₹{Number(receipt.amount || 0).toFixed(2)}
          </Text>

          {/* Responsive Summary Receipt Grid */}
          <View
            style={[
              s.receiptBox,
              {
                backgroundColor: tokens.surface.secondary,
                borderColor: tokens.border.subtle,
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
                <Text
                  style={[s.receiptKey, { color: tokens.content.tertiary }]}
                >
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
                style={[s.receiptVal, { color: tokens.content.primary }]}
                numberOfLines={1}
              >
                {receipt.transactionId}
              </Text>
            </View>
            <View style={s.receiptRow}>
              <Text style={[s.receiptKey, { color: tokens.content.tertiary }]}>
                Time
              </Text>
              <Text style={[s.receiptVal, { color: tokens.content.primary }]}>
                {receipt.paidAt}
              </Text>
            </View>
          </View>

          <ShimmerButton
            title="Done"
            variant={isDark ? 'champagne' : 'sapphire'}
            onPress={onDismiss}
            accessibilityLabel="Payment Success Dismiss Button"
            style={{ width: '100%', marginTop: 18 }}
          />

          <TouchableOpacity
            onPress={onDismiss}
            style={s.secondaryClose}
            hitSlop={8}
          >
            <Text
              style={[s.secondaryCloseText, { color: tokens.content.tertiary }]}
            >
              Continue Shopping
            </Text>
          </TouchableOpacity>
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
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 20,
  },
  crestCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  verifiedPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  verifiedPillText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  title: {
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 6,
  },
  amountText: {
    fontWeight: '900',
    marginTop: 12,
    marginBottom: 14,
    letterSpacing: -0.4,
  },
  receiptBox: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 9,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  receiptKey: {
    fontSize: 12,
    fontWeight: '600',
  },
  receiptVal: {
    fontSize: 12.5,
    fontWeight: '800',
    flexShrink: 1,
    textAlign: 'right',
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
