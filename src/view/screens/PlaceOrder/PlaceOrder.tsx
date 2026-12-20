import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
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
import { RazorpayCheckoutModal } from '../../elements/RazorpayCheckoutModal';
import { AnimatedDeliveryStepper } from '../../elements/AnimatedDeliveryStepper';
import { CheckoutDeliveryMap } from '../../elements/CheckoutDeliveryMap';
import { estimateGoogleMapsDeliveryEta } from '../../../shared/utils/deliveryEta';
import {
  calculateCouponDiscount,
  createManualPayment,
  createOrderApi,
  createRazorpayOrderApi,
  emitCartUpdate,
  fetchAddresses,
  fetchApiCart,
  getCachedAddresses,
  getCachedCart,
  removeFromApiCart,
  setDefaultAddress,
  verifyPaymentById,
  verifyRazorpayPaymentApi,
} from '../../../shared/services/main-service';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

const STEPS = [
  { id: 1, label: 'Address' },
  { id: 2, label: 'Delivery' },
  { id: 3, label: 'Payment' },
  { id: 4, label: 'Review' },
];

export default function PlaceOrderScreen({ navigation, route }: any) {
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

  const paramCart = route?.params?.cartItems;
  const [cartItems, setCartItems] = useState<any[]>(() =>
    Array.isArray(paramCart) && paramCart.length > 0 ? paramCart : getCachedCart(),
  );
  const [addresses, setAddresses] = useState<any[]>(() => getCachedAddresses());
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(
    route?.params?.appliedCouponCode || '',
  );
  const [couponDiscount, setCouponDiscount] = useState<number>(
    Number(route?.params?.discountAmount) || 0,
  );
  const [loadingCheckout, setLoadingCheckout] = useState(
    () => getCachedAddresses().length === 0 && getCachedCart().length === 0,
  );

  const [selectedDelivery, setSelectedDelivery] = useState('express');
  const [selectedPayment, setSelectedPayment] = useState<
    'razorpay' | 'upi' | 'cash'
  >('razorpay');
  const [isPlacing, setIsPlacing] = useState(false);
  const placingRef = React.useRef(false);
  const [upiLaunching, setUpiLaunching] = useState(false);
  const [upiFallbackVisible, setUpiFallbackVisible] = useState(false);
  const [localSuccessVisible, setLocalSuccessVisible] = useState(false);
  const [localReceipt, setLocalReceipt] =
    useState<PaymentSuccessReceipt | null>(null);
  const [rzpSession, setRzpSession] = useState<{
    visible: boolean;
    orderId: number;
    razorpayOrderId: string;
    razorpayKeyId?: string;
    amount: number;
    currency: string;
    simulated: boolean;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
  } | null>(null);

  const loadCheckoutData = useCallback(async () => {
    const [orderAccess, cartAccess, addrAccess] = await Promise.all([
      authorizeClientFlow('Orders', 'READ', { requireAuth: false }),
      authorizeClientFlow('Cart', 'READ', { requireAuth: false }),
      authorizeClientFlow('Addresses', 'READ', { requireAuth: false }),
    ]);
    if (!orderAccess.allowed) {
      setLoadingCheckout(false);
      return;
    }
    try {
      const [liveCart, addrList, selectedAddr, savedCoupon] = await Promise.all([
        cartAccess.allowed ? fetchApiCart() : Promise.resolve([]),
        addrAccess.allowed ? fetchAddresses() : Promise.resolve([]),
        getAsyncData('selected_delivery_address'),
        getAsyncData('applied_coupon'),
      ]);

      const hasExplicitSelection =
        Array.isArray(paramCart) && paramCart.length > 0;
      const resolvedCart = hasExplicitSelection
        ? paramCart.map((pItem: any) => {
            const pCid = Number(pItem?.cartItemId ?? 0);
            const pPid = Number(pItem?.product_id ?? pItem?.id ?? 0);
            const matchedLive = Array.isArray(liveCart)
              ? liveCart.find(
                  (l: any) =>
                    (pCid > 0 && Number(l?.cartItemId) === pCid) ||
                    (pPid > 0 && Number(l?.product_id ?? l?.id) === pPid),
                )
              : null;
            return matchedLive
              ? {
                  ...matchedLive,
                  quantity: Number(
                    pItem?.quantity ?? matchedLive.quantity ?? 1,
                  ),
                }
              : pItem;
          })
        : Array.isArray(liveCart) && liveCart.length > 0
        ? liveCart
        : [];
      setCartItems(resolvedCart);

      const resolvedAddresses = Array.isArray(addrList) ? addrList : [];
      setAddresses(resolvedAddresses);

      if (resolvedAddresses.length > 0) {
        const defaultItem =
          resolvedAddresses.find(a => a.isDefault) ||
          (selectedAddr?.id
            ? resolvedAddresses.find(a => String(a.id) === String(selectedAddr.id))
            : null) ||
          resolvedAddresses[0];
        if (defaultItem) {
          setSelectedAddressId(String(defaultItem.id));
        }
      } else if (selectedAddr?.line1) {
        setAddresses([{ id: 'selected_local', label: selectedAddr.label || 'Delivery', ...selectedAddr }]);
        setSelectedAddressId('selected_local');
      }

      const codeStr =
        route?.params?.appliedCouponCode ||
        (typeof savedCoupon === 'string' ? savedCoupon : savedCoupon?.code) ||
        '';
      if (codeStr) {
        setAppliedCouponCode(String(codeStr).toUpperCase());
        const sub = resolvedCart.reduce(
          (sum: number, item: any) =>
            sum +
            (parseFloat(String(item.price ?? '0')) || 0) *
              (Number(item.quantity) || 1),
          0,
        );
        if (sub > 0) {
          const disc = await calculateCouponDiscount(codeStr, sub, resolvedCart);
          setCouponDiscount(disc);
        }
      }
    } finally {
      setLoadingCheckout(false);
    }
  }, [paramCart, route?.params?.appliedCouponCode]);

  useFocusEffect(
    useCallback(() => {
      loadCheckoutData();
    }, [loadCheckoutData]),
  );

  const subtotal = useMemo(() => {
    const computed = cartItems.reduce(
      (sum, item) =>
        sum +
        (parseFloat(String(item.price ?? '0')) || 0) *
          (Number(item.quantity) || 1),
      0,
    );
    return computed > 0 ? computed : Number(route?.params?.subtotal) || 0;
  }, [cartItems, route?.params?.subtotal]);

  const deliveryFee =
    subtotal === 0 ? 0 : selectedDelivery === 'express' && subtotal < 500 ? 49 : 0;
  const payableAmount = Math.max(
    0,
    Math.round((subtotal + deliveryFee - couponDiscount) * 100) / 100,
  );

  const activeAddress = useMemo(
    () =>
      addresses.find(a => String(a.id) === String(selectedAddressId)) ||
      addresses[0] ||
      null,
    [addresses, selectedAddressId],
  );

  const deliveryEta = useMemo(
    () =>
      estimateGoogleMapsDeliveryEta({
        dropLat: activeAddress?.latitude,
        dropLng: activeAddress?.longitude,
        dropLabel: activeAddress?.label || 'Delivery Pin',
      }),
    [activeAddress?.latitude, activeAddress?.longitude, activeAddress?.label],
  );

  const finalizeCartCleanup = async (itemsToClear: any[]) => {
    const liveCart = await fetchApiCart().catch(() => []);
    const baseline =
      Array.isArray(liveCart) && liveCart.length > 0
        ? liveCart
        : (await getAsyncData('cart').catch(() => [])) || [];

    const clearProductIds = new Set<number>();
    const clearCartIds = new Set<number>();
    for (const item of itemsToClear) {
      const cid = Number(item?.cartItemId ?? 0);
      const pid = Number(item?.product_id ?? item?.id ?? 0);
      if (cid > 0) clearCartIds.add(cid);
      if (pid > 0) clearProductIds.add(pid);
      const matched = Array.isArray(baseline)
        ? baseline.find(
            (b: any) =>
              (cid > 0 && Number(b?.cartItemId) === cid) ||
              (pid > 0 && Number(b?.product_id ?? b?.id) === pid),
          )
        : null;
      const deleteId = Number(
        matched?.cartItemId ?? (cid > 0 ? cid : pid),
      );
      if (deleteId > 0) {
        await removeFromApiCart(deleteId).catch(() => {});
      }
    }

    const remaining = Array.isArray(baseline)
      ? baseline.filter((b: any) => {
          const bCid = Number(b?.cartItemId ?? 0);
          const bPid = Number(b?.product_id ?? b?.id ?? 0);
          if (bCid > 0 && clearCartIds.has(bCid)) return false;
          if (bPid > 0 && clearProductIds.has(bPid)) return false;
          return true;
        })
      : [];

    await setAsyncData('cart', remaining).catch(() => {});
    await setAsyncData('applied_coupon', '' as any).catch(() => {});
    emitCartUpdate(remaining);
  };

  const showSuccessAndRedirect = (
    transactionId: string,
    appLabel: string,
    amountPaid: number,
  ) => {
    const etaMsg = `Order confirmed via ${appLabel} · Est. arrival ${deliveryEta.etaRangeLabel}.`;
    const receipt: PaymentSuccessReceipt = {
      transactionId,
      amount: amountPaid,
      appLabel,
      upiId: selectedPayment === 'upi' ? DEFAULT_MERCHANT_VPA : undefined,
      message: etaMsg,
      paidAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const trackingParams = {
      orderId: transactionId,
      etaMinutes: deliveryEta.maxMinutes,
      pickupLat: deliveryEta.pickup.lat,
      pickupLng: deliveryEta.pickup.lng,
      dropLat: deliveryEta.drop.lat,
      dropLng: deliveryEta.drop.lng,
      addressLine: activeAddress
        ? [activeAddress.line1, activeAddress.city, activeAddress.state]
            .filter(Boolean)
            .join(', ')
        : 'Delivery Destination',
    };
    if (hasGlobalPaymentSuccessHost()) {
      navigation?.navigate?.('OrderTracking', trackingParams);
      emitPaymentSuccess(receipt);
    } else {
      setLocalReceipt(receipt);
      setLocalSuccessVisible(true);
    }
  };

  const executeOrderAndPayment = async (
    channel: 'razorpay' | 'upi' | 'cash',
    upiTxnId?: string,
    upiAppLabel?: string,
  ) => {
    const [orderAccess, payAccess] = await Promise.all([
      authorizeClientFlow('Orders', 'CREATE', { requireAuth: true }),
      authorizeClientFlow('Payments', 'CREATE', { requireAuth: true }),
    ]);
    if (!orderAccess.allowed) {
      Alert.alert(
        orderAccess.code === 'AUTH_REQUIRED' ? 'Sign In Required' : 'Access Restricted',
        orderAccess.reason || 'You are not permitted to place an order.',
      );
      if (orderAccess.code === 'AUTH_REQUIRED') {
        navigation?.navigate?.('Login');
      }
      return;
    }
    if (!payAccess.allowed) {
      Alert.alert(
        'Access Restricted',
        payAccess.reason || 'Payment creation is not permitted for your role.',
      );
      return;
    }
    if (placingRef.current) {
      return;
    }
    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Add items to your cart before placing an order.');
      return;
    }

    const idempotencyKey = `svk_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 10)}`;
    placingRef.current = true;
    setIsPlacing(true);
    try {
      const userObj = (await getAsyncData('user')) || {};
      const sessionUser = userObj?.user || userObj;
      const addressLine = activeAddress
        ? [activeAddress.line1, activeAddress.city, activeAddress.state]
            .filter(Boolean)
            .join(', ')
        : 'Delivery Address';

      const paymentMethodCode =
        channel === 'razorpay'
          ? 'RAZORPAY'
          : channel === 'upi'
          ? 'UPI'
          : 'CASH_ON_DELIVERY';

      const buildOrderPayload = (couponToApply?: string) => ({
        company_id:
          cartItems[0]?.product?.company_id || cartItems[0]?.company_id || 1,
        items: cartItems.map(item => ({
          product_id: Number(item.product_id ?? item.id),
          price: parseFloat(String(item.price ?? '0')) || 0,
          quantity: Number(item.quantity ?? 1),
        })),
        coupon_code: couponToApply || undefined,
        payment: {
          method: paymentMethodCode,
          status: 'PENDING',
          transaction_id: upiTxnId,
          gateway: paymentMethodCode,
        },
        receiver_name: activeAddress?.name || sessionUser?.name || 'Customer',
        receiver_phone: activeAddress?.phone || sessionUser?.mobilenumber || '',
        receiver_type: activeAddress?.receiverType || 'myself',
        delivery_address: addressLine,
        pincode: activeAddress?.pincode || '',
        idempotency_key: idempotencyKey,
      });

      let orderRes = await createOrderApi(
        buildOrderPayload(appliedCouponCode || undefined),
      );
      if (
        !orderRes.success &&
        appliedCouponCode &&
        /coupon/i.test(String(orderRes.message || ''))
      ) {
        await setAsyncData('applied_coupon', '' as any).catch(() => {});
        setAppliedCouponCode('');
        setCouponDiscount(0);
        orderRes = await createOrderApi(buildOrderPayload(undefined));
      }

      const createdOrderId = Number(orderRes.order?.id ?? orderRes.data?.id ?? 0);
      const finalTotal = Number(
        orderRes.breakdown?.total ?? orderRes.order?.total ?? payableAmount,
      );

      if (orderRes.success && createdOrderId > 0) {
        if (channel === 'razorpay') {
          const rzpOrder = await createRazorpayOrderApi({
            order_id: createdOrderId,
            amount: finalTotal,
            currency: 'INR',
          });
          if (rzpOrder.success && rzpOrder.razorpay_order_id) {
            placingRef.current = false;
            setIsPlacing(false);
            setRzpSession({
              visible: true,
              orderId: createdOrderId,
              razorpayOrderId: rzpOrder.razorpay_order_id,
              razorpayKeyId: rzpOrder.razorpay_key_id,
              amount: Number(rzpOrder.amount ?? finalTotal),
              currency: rzpOrder.currency || 'INR',
              simulated: Boolean(rzpOrder.simulated),
              customerName: activeAddress?.name || sessionUser?.name || '',
              customerEmail: sessionUser?.email || '',
              customerPhone: activeAddress?.phone || sessionUser?.mobilenumber || '',
            });
            return;
          }

          placingRef.current = false;
          setIsPlacing(false);
          const invoiceLabel = orderRes.order?.invoice_no || `#${createdOrderId}`;
          Alert.alert(
            'Razorpay Checkout Unavailable',
            `Order ${invoiceLabel} was created, but Razorpay initialization returned: ${
              rzpOrder.message || 'Gateway could not be initialized.'
            }`,
            [
              {
                text: 'View Orders',
                style: 'cancel',
                onPress: () => {
                  navigation?.navigate?.('MyOrders');
                },
              },
              {
                text: 'Pay on Delivery',
                onPress: async () => {
                  await createManualPayment({
                    order_id: createdOrderId,
                    method: 'CASH_ON_DELIVERY',
                    amount: finalTotal,
                    status: 'PENDING',
                    notes: 'Fallback Cash on Delivery after Razorpay gateway notice',
                  });
                  await finalizeCartCleanup(cartItems);
                  showSuccessAndRedirect(
                    orderRes.order?.invoice_no || `COD_${createdOrderId}`,
                    'Cash on Delivery',
                    finalTotal,
                  );
                },
              },
            ],
          );
          return;
        } else if (channel === 'upi') {
          const manualRes = await createManualPayment({
            order_id: createdOrderId,
            method: 'UPI',
            amount: finalTotal,
            status: 'PENDING',
            transaction_id: upiTxnId || `UPI_${Date.now()}`,
            gateway: upiAppLabel || 'UPI',
          });
          if (manualRes.success && manualRes.data?.id) {
            await verifyPaymentById(manualRes.data.id, {
              transaction_id: upiTxnId,
            });
          }
          await finalizeCartCleanup(cartItems);
          showSuccessAndRedirect(
            upiTxnId || `UPI_${Date.now()}`,
            upiAppLabel || 'UPI Apps',
            finalTotal,
          );
          return;
        } else {
          await createManualPayment({
            order_id: createdOrderId,
            method: 'CASH_ON_DELIVERY',
            amount: finalTotal,
            status: 'PENDING',
            notes: 'Cash on Delivery order placed via mobile app',
          });
          await finalizeCartCleanup(cartItems);
          showSuccessAndRedirect(
            orderRes.order?.invoice_no || `COD_${createdOrderId}`,
            'Cash on Delivery',
            finalTotal,
          );
          return;
        }
      }

      const errMsg = String(
        orderRes.message || 'Could not complete order. Please try again.',
      );
      if (
        orderRes.status === 401 ||
        /invalid token|jwt expired|token.*expired|unauthorized/i.test(errMsg)
      ) {
        Alert.alert(
          'Session Expired',
          'Your sign-in token expired or is invalid. Please sign in again to complete checkout.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Sign In',
              onPress: () =>
                navigation?.navigate?.('Login', { redirectTo: 'PlaceOrder' }),
            },
          ],
        );
      } else {
        Alert.alert('Checkout Error', errMsg);
      }
    } catch {
      Alert.alert(
        'Checkout Error',
        'Something went wrong while placing your order.',
      );
    } finally {
      placingRef.current = false;
      setIsPlacing(false);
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
        await executeOrderAndPayment('upi', result.transactionId, result.appLabel);
      } else {
        setUpiFallbackVisible(true);
      }
    } finally {
      setUpiLaunching(false);
    }
  };

  const handleFallbackAppPick = (app: UpiAppOption) => {
    setUpiFallbackVisible(false);
    executeOrderAndPayment('upi', `SVK${Date.now()}`, app.name);
  };

  const handleNextStep = () => {
    if (currentStep < 4) {
      setStepDir(1);
      setCurrentStep(currentStep + 1);
    } else if (selectedPayment === 'upi') {
      handlePayWithUpiApps();
    } else {
      executeOrderAndPayment(selectedPayment);
    }
  };

  const handleSelectSavedAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    if (addrId && addrId !== 'selected_local') {
      setDefaultAddress(addrId).catch(() => {});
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

      {/* Animated Scooter Delivery Rider Checkout Stepper */}
      <View
        style={{
          paddingHorizontal: contentPadding,
          paddingTop: SPACING.xs,
          maxWidth: maxContentWidth,
          alignSelf: 'center',
          width: '100%',
        }}
      >
        <AnimatedDeliveryStepper steps={STEPS} currentStep={currentStep} />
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
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Text
                  style={[
                    styles.sectionHeading,
                    { color: tokens.content.primary, marginBottom: 0 },
                  ]}
                >
                  Select Delivery Address
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Addresses')}>
                  <Text
                    style={{
                      color: tokens.brand.primary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    + Manage
                  </Text>
                </TouchableOpacity>
              </View>

              {loadingCheckout && addresses.length === 0 ? (
                <SvkLoader
                  variant="section"
                  size="sm"
                  label="Loading your saved addresses..."
                />
              ) : (
                <>
                  <CheckoutDeliveryMap
                    addressLine={
                      activeAddress
                        ? [
                            activeAddress.line1,
                            activeAddress.city,
                            activeAddress.state,
                          ]
                            .filter(Boolean)
                            .join(', ')
                        : 'Select Delivery Location'
                    }
                    addressLabel={activeAddress?.label}
                    pincode={activeAddress?.pincode}
                    addressLat={activeAddress?.latitude}
                    addressLng={activeAddress?.longitude}
                    height={165}
                    onChangeAddressPress={() => navigation.navigate('Addresses')}
                  />
                  {addresses.length === 0 ? (
                    <Surface
                      variant="card"
                      radius="lg"
                      bordered
                      onPress={() => navigation.navigate('Addresses')}
                      style={styles.optionCard}
                    >
                      <Text
                        style={[
                          styles.addressText,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        No saved address found. Tap here to add a delivery
                        address.
                      </Text>
                    </Surface>
                  ) : (
                    addresses.map(item => {
                      const idStr = String(item.id);
                      const isSel = String(selectedAddressId) === idStr;
                      const lineText = [
                        item.line1,
                        item.city,
                        item.state,
                        item.pincode,
                      ]
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <Surface
                          key={idStr}
                          variant={isSel ? 'selected' : 'card'}
                          radius="lg"
                          bordered
                          onPress={() => handleSelectSavedAddress(idStr)}
                          style={styles.optionCard}
                        >
                          <View style={styles.optionHeader}>
                            <View style={{ flexDirection: 'row', gap: 6 }}>
                              <Badge
                                label={item.label || 'Home'}
                                variant="info"
                                size="sm"
                              />
                              {item.isDefault && (
                                <Badge
                                  label="Default"
                                  variant="success"
                                  size="sm"
                                />
                              )}
                            </View>
                            <SvkIcon
                              name={isSel ? 'checkCircle' : 'chevronRight'}
                              size={20}
                              color={
                                isSel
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
                            {lineText}
                          </Text>
                          {item.phone ? (
                            <Text
                              style={[
                                styles.phoneText,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              {item.phone}
                            </Text>
                          ) : null}
                        </Surface>
                      );
                    })
                  )}
                </>
              )}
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
                  title: 'Express Concierge Delivery',
                  eta: `Arrives in ${deliveryEta.etaRangeLabel} · ${deliveryEta.distanceKm} km route`,
                  price: subtotal >= 500 ? 'FREE' : '₹49.00',
                },
                {
                  id: 'standard',
                  title: 'Standard Complimentary',
                  eta: `Scheduled Window (${Math.max(30, deliveryEta.maxMinutes + 15)} mins)`,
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
              {(
                [
                  {
                    id: 'razorpay',
                    title: 'Razorpay Secure Checkout (Card / NetBanking)',
                    icon: 'card' as const,
                  },
                  {
                    id: 'upi',
                    title: 'UPI Apps (GPay, PhonePe, Paytm & All)',
                    icon: 'qrCode' as const,
                  },
                  {
                    id: 'cash',
                    title: 'Cash / Pay on Delivery',
                    icon: 'wallet' as const,
                  },
                ] as const
              ).map(item => (
                <Surface
                  key={item.id}
                  variant={selectedPayment === item.id ? 'selected' : 'card'}
                  radius="lg"
                  bordered
                  onPress={() => setSelectedPayment(item.id)}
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
                Review Order & Route Preview
              </Text>
              <CheckoutDeliveryMap
                addressLine={
                  activeAddress
                    ? [
                        activeAddress.line1,
                        activeAddress.city,
                        activeAddress.state,
                      ]
                        .filter(Boolean)
                        .join(', ')
                    : 'Delivery Destination'
                }
                addressLabel={activeAddress?.label}
                pincode={activeAddress?.pincode}
                addressLat={activeAddress?.latitude}
                addressLng={activeAddress?.longitude}
                pickupLat={deliveryEta.pickup.lat}
                pickupLng={deliveryEta.pickup.lng}
                pickupLabel={deliveryEta.pickup.label}
                showRoute={true}
                height={150}
                compact={true}
              />
              <Surface
                variant="card"
                radius="lg"
                bordered
                style={[styles.reviewCard, { marginBottom: 12 }]}
              >
                <Text
                  style={[
                    styles.reviewLabel,
                    { color: tokens.content.secondary, marginBottom: 8 },
                  ]}
                >
                  Selected Items ({cartItems.length})
                </Text>
                {cartItems.map((it, i) => {
                  const unitPrice = parseFloat(String(it.price ?? '0')) || 0;
                  const qty = Number(it.quantity ?? 1);
                  return (
                    <View
                      key={String(it.cartItemId ?? it.id ?? i)}
                      style={styles.reviewItemRow}
                    >
                      <Text
                        style={[
                          styles.reviewItemName,
                          { color: tokens.content.primary },
                        ]}
                        numberOfLines={1}
                      >
                        {qty} × {it.name || it.title || 'Product'}
                      </Text>
                      <Text
                        style={[
                          styles.reviewItemAmt,
                          { color: tokens.content.brand },
                        ]}
                      >
                        ₹{(unitPrice * qty).toFixed(2)}
                      </Text>
                    </View>
                  );
                })}
              </Surface>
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
                    {activeAddress
                      ? [
                          activeAddress.line1,
                          activeAddress.city,
                          activeAddress.pincode,
                        ]
                          .filter(Boolean)
                          .join(', ')
                      : 'Delivery Address'}
                  </Text>
                </View>
                <View style={styles.reviewSection}>
                  <Text
                    style={[
                      styles.reviewLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Items & Discount
                  </Text>
                  <Text
                    style={[
                      styles.reviewValue,
                      { color: tokens.content.primary },
                    ]}
                  >
                    {cartItems.length} item(s) · Subtotal ₹{subtotal.toFixed(2)}
                    {couponDiscount > 0
                      ? ` · Promo ${appliedCouponCode} (-₹${couponDiscount.toFixed(2)})`
                      : ''}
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
                    {selectedPayment === 'razorpay'
                      ? 'Razorpay Online Checkout'
                      : selectedPayment === 'upi'
                      ? 'Mobile UPI Instant Pay'
                      : 'Cash on Delivery'}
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
                    ₹{payableAmount.toFixed(2)}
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
            variant="sapphire"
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

      {rzpSession?.visible && (
        <RazorpayCheckoutModal
          visible={rzpSession.visible}
          orderId={rzpSession.orderId}
          razorpayOrderId={rzpSession.razorpayOrderId}
          razorpayKeyId={rzpSession.razorpayKeyId}
          amount={rzpSession.amount}
          currency={rzpSession.currency}
          simulated={rzpSession.simulated}
          customerName={rzpSession.customerName}
          customerEmail={rzpSession.customerEmail}
          customerPhone={rzpSession.customerPhone}
          onSuccess={async rzpPayload => {
            const active = rzpSession;
            setRzpSession(null);
            if (!active) return;
            const verifyRes = await verifyRazorpayPaymentApi({
              order_id: active.orderId,
              razorpay_payment_id: rzpPayload.razorpay_payment_id,
              razorpay_order_id: rzpPayload.razorpay_order_id,
              razorpay_signature: rzpPayload.razorpay_signature,
            });
            if (verifyRes.success) {
              await finalizeCartCleanup(cartItems);
              showSuccessAndRedirect(
                verifyRes.data?.transaction_id || rzpPayload.razorpay_payment_id,
                'Razorpay Checkout',
                active.amount,
              );
            } else {
              Alert.alert(
                'Verification Failed',
                verifyRes.message || 'Could not verify Razorpay payment.',
              );
            }
          }}
          onCancel={() => {
            setRzpSession(null);
          }}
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
  reviewItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 4,
  },
  reviewItemName: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  reviewItemAmt: {
    fontSize: 13,
    fontWeight: '800',
  },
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
