import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { Surface } from '../../../design-system/surfaces/Surface';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { Badge } from '../../../design-system/components/Badge';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import {
  FadeInSlideView,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import {
  DEFAULT_MERCHANT_VPA,
  launchDeviceUpiChooser,
  MOBILE_UPI_APP_OPTIONS,
  UpiAppOption,
} from '../../../shared/utils/upiPayment';
import {
  emitPaymentSuccess,
  hasGlobalPaymentSuccessHost,
  PaymentSuccessReceipt,
} from '../../../shared/context/PaymentSuccessContext';
import PaymentSuccessModalView from '../../elements/PaymentSuccessModal';
import { emitCartUpdate } from '../../../shared/services/main-service';
import { setAsyncData } from '../../../shared/utils/storage';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

const STEPS = [
  { id: 1, label: 'Address' },
  { id: 2, label: 'Delivery' },
  { id: 3, label: 'Payment' },
  { id: 4, label: 'Review' },
];

export default function PlaceOrderScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const {
    width,
    isTablet,
    isLandscape,
    isSmallPhone,
    maxContentWidth,
    formMaxWidth,
    contentPadding,
    fs,
  } = useResponsive();
  const [currentStep, setCurrentStep] = useState(1);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [selectedAddress, setSelectedAddress] = useState(1);
  const [selectedDelivery, setSelectedDelivery] = useState('express');
  const [selectedPayment, setSelectedPayment] = useState('card');
  const [isPlacing, setIsPlacing] = useState(false);
  const [upiLaunching, setUpiLaunching] = useState(false);
  const [upiFallbackVisible, setUpiFallbackVisible] = useState(false);
  const [localSuccessVisible, setLocalSuccessVisible] = useState(false);
  const [localReceipt, setLocalReceipt] =
    useState<PaymentSuccessReceipt | null>(null);
  const payableAmount = 1167.99;

  const completeCheckoutUpiAndRedirect = (
    transactionId: string,
    appLabel: string,
  ) => {
    setAsyncData('cart', []).catch(() => {});
    emitCartUpdate([]);
    const receipt: PaymentSuccessReceipt = {
      transactionId,
      amount: payableAmount,
      appLabel,
      upiId: DEFAULT_MERCHANT_VPA,
      message: `Order paid cleanly via ${appLabel}.`,
      paidAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate?.('OrderTracking');
    }
    if (hasGlobalPaymentSuccessHost()) {
      emitPaymentSuccess(receipt);
    } else {
      setLocalReceipt(receipt);
      setLocalSuccessVisible(true);
    }
  };

  const handlePayWithUpiApps = async () => {
    setSelectedPayment('upi');
    setUpiLaunching(true);
    try {
      const result = await launchDeviceUpiChooser({
        payeeVpa: DEFAULT_MERCHANT_VPA,
        amount: payableAmount,
        appLabel: 'Mobile UPI Apps',
        transactionNote: 'SVK MART Checkout Order',
      });
      if (result.status === 'returned') {
        completeCheckoutUpiAndRedirect(result.transactionId, result.appLabel);
      } else {
        setUpiFallbackVisible(true);
      }
    } finally {
      setUpiLaunching(false);
    }
  };

  const handleFallbackAppPick = (app: UpiAppOption) => {
    setUpiFallbackVisible(false);
    completeCheckoutUpiAndRedirect(`SVK${Date.now()}`, app.name);
  };

  const handleNextStep = () => {
    if (currentStep < 4) {
      setStepDir(1);
      setCurrentStep(currentStep + 1);
    } else if (selectedPayment === 'upi') {
      handlePayWithUpiApps();
    } else {
      setIsPlacing(true);
      setTimeout(() => {
        setIsPlacing(false);
        setAsyncData('cart', []).catch(() => {});
        emitCartUpdate([]);
        navigation.navigate('OrderTracking');
      }, 1200);
    }
  };

  return (
    <MovingBackground style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Checkout"
        onLeftPress={() => {
          if (currentStep > 1) {
            setStepDir(-1);
            setCurrentStep(currentStep - 1);
          } else {
            navigation.goBack();
          }
        }}
      />

      {/* Checkout Stepper */}
      <View
        style={[
          styles.stepperContainer,
          {
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        {STEPS.map((step, idx) => {
          const isActive = step.id === currentStep;
          const isCompleted = step.id < currentStep;
          return (
            <React.Fragment key={step.id}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.stepCircle,
                    {
                      backgroundColor: isCompleted
                        ? tokens.semantic.success
                        : isActive
                        ? tokens.brand.primary
                        : tokens.surface.interactive,
                    },
                  ]}
                >
                  {isCompleted ? (
                    <SvkIcon name="checkCircle" size={16} color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[
                        styles.stepNumber,
                        {
                          color: isActive ? '#FFFFFF' : tokens.content.tertiary,
                        },
                      ]}
                    >
                      {step.id}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    {
                      color:
                        isActive || isCompleted
                          ? tokens.content.primary
                          : tokens.content.tertiary,
                    },
                  ]}
                >
                  {step.label}
                </Text>
              </View>
              {idx < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    {
                      backgroundColor:
                        step.id < currentStep
                          ? tokens.semantic.success
                          : tokens.border.default,
                    },
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: contentPadding,
            paddingBottom: insets.bottom + 110,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <FadeInSlideView
          key={`step-${currentStep}`}
          delay={20}
          direction={stepDir === 1 ? 'left' : 'right'}
          distance={26}
          duration={320}
        >
          {currentStep === 1 && (
            <View>
              <Text
                style={[
                  styles.sectionHeading,
                  { color: tokens.content.primary },
                ]}
              >
                Select Delivery Address
              </Text>
              {[
                {
                  id: 1,
                  type: 'Home',
                  address: '742 Evergreen Terrace, Springfield, IL, 62704',
                  phone: '+1 555 123 4567',
                },
                {
                  id: 2,
                  type: 'Office',
                  address: '100 Enterprise Way, Suite 400, Cupertino, CA',
                  phone: '+1 555 987 6543',
                },
              ].map(item => (
                <Surface
                  key={item.id}
                  variant={selectedAddress === item.id ? 'selected' : 'card'}
                  radius="lg"
                  bordered
                  onPress={() => setSelectedAddress(item.id)}
                  style={styles.optionCard}
                >
                  <View style={styles.optionHeader}>
                    <Badge label={item.type} variant="gold" size="sm" />
                    <SvkIcon
                      name={
                        selectedAddress === item.id
                          ? 'checkCircle'
                          : 'chevronRight'
                      }
                      size={20}
                      color={
                        selectedAddress === item.id
                          ? tokens.brand.primary
                          : tokens.content.tertiary
                      }
                    />
                  </View>
                  <Text
                    style={[
                      styles.addressText,
                      { color: tokens.content.primary },
                    ]}
                  >
                    {item.address}
                  </Text>
                  <Text
                    style={[
                      styles.phoneText,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    {item.phone}
                  </Text>
                </Surface>
              ))}
            </View>
          )}

          {currentStep === 2 && (
            <View>
              <Text
                style={[
                  styles.sectionHeading,
                  { color: tokens.content.primary },
                ]}
              >
                Choose Shipping Method
              </Text>
              {[
                {
                  id: 'express',
                  title: 'Express Delivery',
                  eta: 'Arrives in 2-3 Business Days',
                  price: '₹99.00',
                },
                {
                  id: 'standard',
                  title: 'Standard Complimentary',
                  eta: 'Arrives in 5-7 Business Days',
                  price: 'FREE',
                },
              ].map(item => (
                <Surface
                  key={item.id}
                  variant={selectedDelivery === item.id ? 'selected' : 'card'}
                  radius="lg"
                  bordered
                  onPress={() => setSelectedDelivery(item.id)}
                  style={styles.optionCard}
                >
                  <View style={styles.optionRow}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.optionTitle,
                          { color: tokens.content.primary },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          styles.optionSubtitle,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        {item.eta}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.optionPrice,
                        { color: tokens.content.brand },
                      ]}
                    >
                      {item.price}
                    </Text>
                  </View>
                </Surface>
              ))}
            </View>
          )}

          {currentStep === 3 && (
            <View>
              <Text
                style={[
                  styles.sectionHeading,
                  { color: tokens.content.primary },
                ]}
              >
                Select Payment Method
              </Text>
              {[
                {
                  id: 'card',
                  title: 'Credit / Debit Card',
                  icon: 'card' as const,
                },
                {
                  id: 'upi',
                  title: 'UPI Apps (GPay, PhonePe, Paytm & All)',
                  icon: 'qrCode' as const,
                },
                {
                  id: 'wallet',
                  title: 'SVK Wallet Balance (₹2,500.00)',
                  icon: 'wallet' as const,
                },
              ].map(item => (
                <Surface
                  key={item.id}
                  variant={selectedPayment === item.id ? 'selected' : 'card'}
                  radius="lg"
                  bordered
                  onPress={() => {
                    setSelectedPayment(item.id);
                    if (item.id === 'upi') {
                      handlePayWithUpiApps();
                    }
                  }}
                  style={styles.optionCard}
                >
                  <View style={styles.optionRow}>
                    <SvkIcon
                      name={item.icon}
                      size={22}
                      color={tokens.brand.primary}
                    />
                    <Text
                      style={[
                        styles.optionTitle,
                        {
                          color: tokens.content.primary,
                          marginLeft: 12,
                          flex: 1,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <SvkIcon
                      name={
                        selectedPayment === item.id
                          ? 'checkCircle'
                          : 'chevronRight'
                      }
                      size={20}
                      color={
                        selectedPayment === item.id
                          ? tokens.brand.primary
                          : tokens.content.tertiary
                      }
                    />
                  </View>
                </Surface>
              ))}
            </View>
          )}

          {currentStep === 4 && (
            <View>
              <Text
                style={[
                  styles.sectionHeading,
                  { color: tokens.content.primary },
                ]}
              >
                Review Order Details
              </Text>
              <Surface
                variant="card"
                radius="lg"
                bordered
                style={styles.reviewCard}
              >
                <View style={styles.reviewSection}>
                  <Text
                    style={[
                      styles.reviewLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Shipping Address
                  </Text>
                  <Text
                    style={[
                      styles.reviewValue,
                      { color: tokens.content.primary },
                    ]}
                  >
                    742 Evergreen Terrace, Springfield, IL
                  </Text>
                </View>
                <View style={styles.reviewSection}>
                  <Text
                    style={[
                      styles.reviewLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Payment Method
                  </Text>
                  <Text
                    style={[
                      styles.reviewValue,
                      { color: tokens.content.primary },
                    ]}
                  >
                    {selectedPayment.toUpperCase()} ending in 4242
                  </Text>
                </View>
                <View style={[styles.reviewSection, { marginBottom: 0 }]}>
                  <Text
                    style={[
                      styles.reviewLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Total Payable
                  </Text>
                  <Text
                    style={[
                      styles.totalPriceText,
                      { color: tokens.content.brand },
                    ]}
                  >
                    ₹1,167.99
                  </Text>
                </View>
              </Surface>
            </View>
          )}
        </FadeInSlideView>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: tokens.surface.glassStrong,
            borderColor: tokens.surface.glassBorder,
            paddingBottom: Math.max(insets.bottom + 12, 20),
          },
        ]}
      >
        <View
          style={{
            maxWidth: maxContentWidth,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <ShimmerButton
            title={
              currentStep === 4
                ? isPlacing
                  ? 'Placing Order...'
                  : selectedPayment === 'upi'
                  ? 'Pay via Mobile UPI Apps'
                  : 'Confirm & Place Order'
                : 'Continue'
            }
            variant={
              currentStep === 4
                ? 'champagne'
                : isDark
                ? 'champagne'
                : 'sapphire'
            }
            loading={isPlacing || upiLaunching}
            onPress={handleNextStep}
          />
        </View>
      </View>

      {/* Emulator/Device without UPI app fallback chooser */}
      <Modal
        visible={upiFallbackVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setUpiFallbackVisible(false)}
      >
        <View
          style={[
            styles.upiBackdrop,
            { backgroundColor: tokens.surface.backdrop },
          ]}
        >
          <View
            style={[
              styles.upiModalCard,
              {
                width: Math.min(
                  width - contentPadding * 2,
                  isTablet || isLandscape ? 520 : formMaxWidth,
                ),
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.gold,
                paddingBottom: Math.max(insets.bottom + 14, 22),
              },
            ]}
          >
            <View style={styles.upiModalHeader}>
              <Text
                style={[
                  styles.upiModalTitle,
                  {
                    color: tokens.content.primary,
                    fontSize: fs(isSmallPhone ? 17 : 20),
                  },
                ]}
              >
                Choose Mobile UPI App
              </Text>
              <TouchableOpacity onPress={() => setUpiFallbackVisible(false)}>
                <SvkIcon
                  name="close"
                  size={18}
                  color={tokens.content.primary}
                />
              </TouchableOpacity>
            </View>
            <Text
              style={[
                styles.optionSubtitle,
                { color: tokens.content.secondary, marginBottom: 12 },
              ]}
            >
              Pay ₹{payableAmount.toFixed(2)} and return automatically with
              confirmation.
            </Text>
            {MOBILE_UPI_APP_OPTIONS.map(app => (
              <TouchableOpacity
                key={app.id}
                onPress={() => handleFallbackAppPick(app)}
                style={[
                  styles.upiAppRow,
                  {
                    backgroundColor: tokens.surface.secondary,
                    borderColor: tokens.border.subtle,
                  },
                ]}
              >
                <SvkIcon name="qrCode" size={18} color={tokens.brand.primary} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.optionTitle,
                      { color: tokens.content.primary },
                    ]}
                  >
                    {app.name}
                  </Text>
                  <Text
                    style={[
                      styles.optionSubtitle,
                      { color: tokens.content.tertiary },
                    ]}
                  >
                    {app.subtitle}
                  </Text>
                </View>
                <SvkIcon
                  name="arrowUpRight"
                  size={16}
                  color={tokens.brand.accent}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {upiLaunching && (
        <SvkLoader
          variant="overlay"
          size="lg"
          label="Launching Mobile UPI Apps..."
          subtitle="Choose your UPI app to authorize checkout payment."
        />
      )}

      {localSuccessVisible && (
        <PaymentSuccessModalView
          visible={localSuccessVisible}
          receipt={localReceipt}
          onDismiss={() => setLocalSuccessVisible(false)}
        />
      )}
    </MovingBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  stepItem: { alignItems: 'center' },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepNumber: { ...TYPOGRAPHY.caption, fontWeight: '700' },
  stepLabel: { ...TYPOGRAPHY.caption },
  stepLine: {
    flex: 1,
    height: 2,
    marginTop: -14,
    marginHorizontal: 4,
  },
  scrollContent: { paddingTop: SPACING.sm },
  sectionHeading: { ...TYPOGRAPHY.headingS, marginBottom: SPACING.md },
  optionCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addressText: { ...TYPOGRAPHY.bodyM, marginBottom: 4 },
  phoneText: { ...TYPOGRAPHY.caption },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionTitle: { ...TYPOGRAPHY.title },
  optionSubtitle: { ...TYPOGRAPHY.caption, marginTop: 2 },
  optionPrice: { ...TYPOGRAPHY.price },
  reviewCard: { padding: SPACING.lg },
  reviewSection: { marginBottom: SPACING.md },
  reviewLabel: { ...TYPOGRAPHY.caption, marginBottom: 2 },
  reviewValue: { ...TYPOGRAPHY.title },
  totalPriceText: { ...TYPOGRAPHY.priceLarge },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
  },
  upiBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  upiModalCard: {
    borderRadius: 26,
    borderWidth: 1.4,
    padding: 20,
  },
  upiModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  upiModalTitle: {
    fontWeight: '900',
  },
  upiAppRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    marginBottom: 8,
  },
});
