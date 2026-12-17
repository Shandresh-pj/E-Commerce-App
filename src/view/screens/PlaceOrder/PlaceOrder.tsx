import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { Surface } from '../../../design-system/surfaces/Surface';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { Badge } from '../../../design-system/components/Badge';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { EmptyState } from '../../../design-system/components/EmptyState';
import {
  FadeInSlideView,
  ScalePressable,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { CheckoutStepSkeleton } from '../../../design-system/components/SkeletonState';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import {
  DEFAULT_MERCHANT_VPA,
  launchDeviceUpiChooser,
  MOBILE_UPI_APP_OPTIONS,
  UpiAppOption,
} from '../../../shared/utils/upiPayment';
import {
  calculateCouponDiscount,
  emitCartUpdate,
  extractImageGallery,
  fetchApiCart,
  fetchMyProfile,
  getData,
  removeFromApiCart,
  validateCouponCode,
} from '../../../shared/services/main-service';
import {
  CheckoutAddress,
  computeSlotDeliveryFee,
  createAndPersistOrder,
  creditWalletBalance,
  debitWalletBalance,
  DEFAULT_WALLET_BALANCE,
  DeliverySlotOption,
  EXPRESS_DELIVERY_SLOTS,
  formatEtaClockRange,
  getWalletState,
  TrackedOrder,
  TrackedOrderItem,
} from '../../../shared/services/orderService';
import {
  getLiveCurrentLocation,
  reverseGeocodePlaceName,
  stripCoordinateText,
} from '../../../shared/utils/locationService';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

const STEPS = [
  { id: 1, label: 'Address' },
  { id: 2, label: 'Delivery' },
  { id: 3, label: 'Payment' },
  { id: 4, label: 'Review' },
];

const DELIVERY_INSTRUCTIONS = [
  'Hand it to me',
  'Leave at door',
  'Call on arrival',
  'Do not ring bell',
];

type SavedCardMethod = {
  key: string;
  title: string;
  sub?: string;
  isCard?: boolean;
  last4?: string;
  network?: string;
};

const formatCleanAddressString = (parts: (string | undefined)[]): string => {
  const cleaned = parts
    .map(p => stripCoordinateText(p))
    .filter((p): p is string => Boolean(p && p.trim()));
  if (cleaned.length === 0) return '';
  const first = cleaned[0];
  const rest = cleaned.slice(1);
  if (
    rest.length > 0 &&
    rest.every(part => first.toLowerCase().includes(part.toLowerCase()))
  ) {
    return first;
  }
  return Array.from(new Set(rest.length > 0 ? rest : cleaned)).join(', ');
};

export default function PlaceOrderScreen({ navigation, route }: any) {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const {
    width,
    isTablet,
    isLandscape,
    isSmallPhone,
    maxContentWidth,
    contentPadding,
    fs,
  } = useResponsive();

  const paramBuyNow = route?.params?.buyNowItem ?? null;
  const paramCouponCode = String(route?.params?.appliedCouponCode || '');
  const paramDiscountPct = Number(route?.params?.discountPercent || 0);

  const [currentStep, setCurrentStep] = useState(1);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [initialLoading, setInitialLoading] = useState(true);

  // Order Items & Pricing
  const [checkoutItems, setCheckoutItems] = useState<TrackedOrderItem[]>([]);
  const [isBuyNowFlow, setIsBuyNowFlow] = useState(Boolean(paramBuyNow));
  const [promoCode, setPromoCode] = useState(paramCouponCode);
  const [appliedCouponCode, setAppliedCouponCode] = useState(paramCouponCode);
  const [discountPercent, setDiscountPercent] = useState(paramDiscountPct);
  const [flatDiscount, setFlatDiscount] = useState(0);

  // Step 1: Current Location + Saved Addresses
  const [currentLocationAddr, setCurrentLocationAddr] =
    useState<CheckoutAddress>({
      id: 'current',
      label: 'Current Location',
      line1: 'Fetching live GPS location…',
      city: '',
      fullAddress: 'Current Delivery Area',
      isCurrentLocation: true,
    });
  const [savedAddresses, setSavedAddresses] = useState<CheckoutAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('current');
  const [refreshingGps, setRefreshingGps] = useState(false);

  // Step 2: Express Delivery (Min 10 mins - Max 60 mins / 1 hour)
  const [selectedSlotId, setSelectedSlotId] =
    useState<DeliverySlotOption['id']>('priority_25_35');
  const [selectedInstruction, setSelectedInstruction] = useState(
    DELIVERY_INSTRUCTIONS[0],
  );
  const [customNote, setCustomNote] = useState('');

  // Step 3: Payment Methods (Card, UPI, Wallet, COD)
  const [selectedPaymentType, setSelectedPaymentType] = useState<
    'upi' | 'card' | 'wallet' | 'cod'
  >('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState<UpiAppOption>(
    MOBILE_UPI_APP_OPTIONS[0],
  );
  const [customUpiId, setCustomUpiId] = useState('');
  const [savedCards, setSavedCards] = useState<SavedCardMethod[]>([
    {
      key: 'card_visa_4242',
      title: 'Visa •••• 4242',
      sub: 'Credit Card · Expires 08/27',
      isCard: true,
      last4: '4242',
    },
  ]);
  const [selectedCardKey, setSelectedCardKey] = useState('card_visa_4242');
  const [walletBalance, setWalletBalance] = useState(DEFAULT_WALLET_BALANCE);

  // Submission State
  const [isPlacing, setIsPlacing] = useState(false);
  const [upiFallbackVisible, setUpiFallbackVisible] = useState(false);
  const [clockTick, setClockTick] = useState(() => Date.now());

  useEffect(() => {
    if ((globalThis as any)?.process?.env?.NODE_ENV === 'test') return;
    const id = setInterval(() => setClockTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const loadCheckoutData = useCallback(async () => {
    try {
      const [
        storedAddr,
        lastCoords,
        profileRes,
        addrRes,
        walletState,
        savedMethodsRaw,
        defaultMethodKey,
      ] = await Promise.all([
        getAsyncData('selected_delivery_address'),
        getAsyncData('last_location_coords'),
        fetchMyProfile().catch(() => null),
        getData('/address').catch(() => null),
        getWalletState(),
        getAsyncData('saved_payment_methods'),
        getAsyncData('default_payment'),
      ]);

      // 1. Load Items (Buy Now vs Cart)
      if (paramBuyNow && typeof paramBuyNow === 'object') {
        setIsBuyNowFlow(true);
        const gallery = extractImageGallery(paramBuyNow, 'product');
        setCheckoutItems([
          {
            id: paramBuyNow.id ?? 1,
            name: paramBuyNow.name || paramBuyNow.title || 'Product',
            price: parseFloat(String(paramBuyNow.price ?? '0')) || 0,
            quantity: Math.max(1, Number(paramBuyNow.quantity) || 1),
            image:
              gallery[0] ||
              buildImageUrl(
                paramBuyNow.image,
                paramBuyNow.name || 'Product',
                'product',
                paramBuyNow.category,
              ),
            category: paramBuyNow.category,
            unit: paramBuyNow.unit || paramBuyNow.base_unit,
            variantLabel: paramBuyNow.variantLabel || null,
          },
        ]);
      } else {
        setIsBuyNowFlow(false);
        const rawCart = await fetchApiCart().catch(() => []);
        const fallbackCart = await getAsyncData('cart').catch(() => []);
        const sourceList =
          Array.isArray(rawCart) && rawCart.length > 0
            ? rawCart
            : Array.isArray(fallbackCart)
            ? fallbackCart
            : [];
        const mappedCart: TrackedOrderItem[] = sourceList.map((entry: any) => {
          const prod = entry.product ?? entry.Product ?? entry;
          const nameStr = prod.name || entry.title || entry.name || 'Product';
          const catStr = prod.category || entry.category || '';
          const gal = extractImageGallery(prod, 'product');
          return {
            id: prod.id ?? entry.product_id ?? entry.id,
            name: nameStr,
            price: parseFloat(String(prod.price ?? entry.price ?? '0')) || 0,
            quantity: Math.max(1, Number(entry.quantity ?? 1)),
            image:
              gal[0] ||
              buildImageUrl(prod.image || entry.image, nameStr, 'product', catStr),
            category: catStr,
            unit: prod.base_unit || prod.unit || '',
          };
        });
        setCheckoutItems(mappedCart);
      }

      // 2. Profile Contact Info
      const profileName = profileRes?.FirstName
        ? `${profileRes.FirstName}${profileRes.LastName ? ' ' + profileRes.LastName : ''}`
        : profileRes?.name || '';
      const profilePhone =
        profileRes?.mobilenumber ||
        profileRes?.MobileNumber ||
        profileRes?.phone ||
        '';

      // 3. Build Current Location Address
      const hasValidStored =
        storedAddr &&
        typeof storedAddr === 'object' &&
        !storedAddr.locationDisabled &&
        (stripCoordinateText(storedAddr.line1) ||
          stripCoordinateText(storedAddr.city) ||
          stripCoordinateText(storedAddr.fullAddress));

      const initialLine1 =
        (hasValidStored && stripCoordinateText(storedAddr.line1)) ||
        'Current Delivery Area';
      const initialCity =
        (hasValidStored && stripCoordinateText(storedAddr.city)) || '';
      const initialState = (hasValidStored && storedAddr.state) || '';
      const initialPin = (hasValidStored && storedAddr.pincode) || '';
      const initialFull =
        formatCleanAddressString([
          hasValidStored ? storedAddr.fullAddress : '',
          initialLine1,
          initialCity,
          initialState,
          initialPin,
        ]) || 'Current Delivery Area';

      const builtCurrent: CheckoutAddress = {
        id: 'current',
        label: 'Current Location',
        name: storedAddr?.name || profileName || 'Recipient',
        phone: storedAddr?.phone || profilePhone || '',
        line1: initialLine1,
        city: initialCity,
        state: initialState,
        pincode: initialPin,
        fullAddress: initialFull,
        isCurrentLocation: true,
        latitude: storedAddr?.latitude ?? lastCoords?.latitude,
        longitude: storedAddr?.longitude ?? lastCoords?.longitude,
      };
      setCurrentLocationAddr(builtCurrent);

      // Auto-resolve real street address silently if stored current location is generic
      const isGenericPlace =
        builtCurrent.line1 === 'Current Delivery Area' ||
        builtCurrent.line1 === 'Current Area' ||
        !builtCurrent.city;
      if (
        isGenericPlace &&
        (globalThis as any)?.process?.env?.NODE_ENV !== 'test'
      ) {
        const resolveCoords =
          lastCoords?.latitude && lastCoords?.longitude
            ? Promise.resolve(lastCoords)
            : getLiveCurrentLocation().then(r => (r.success ? r.coords : null));
        resolveCoords
          .then(async coords => {
            if (!coords?.latitude || !coords?.longitude) return;
            const geo = await reverseGeocodePlaceName(
              coords.latitude,
              coords.longitude,
            );
            const refined: CheckoutAddress = {
              ...builtCurrent,
              line1: geo.line1 || geo.city || builtCurrent.line1,
              city: geo.city || builtCurrent.city,
              state: geo.state || builtCurrent.state,
              pincode: geo.pincode || builtCurrent.pincode,
              fullAddress:
                formatCleanAddressString([
                  geo.fullAddress,
                  geo.line1,
                  geo.city,
                  geo.state,
                  geo.pincode,
                ]) || builtCurrent.fullAddress,
              latitude: coords.latitude,
              longitude: coords.longitude,
            };
            setCurrentLocationAddr(refined);
            await setAsyncData('selected_delivery_address', refined).catch(
              () => {},
            );
          })
          .catch(() => {});
      }

      // 4. Saved Addresses from API
      const apiAddrs: any[] = addrRes?.data?.data ?? [];
      const mappedSaved: CheckoutAddress[] = Array.isArray(apiAddrs)
        ? apiAddrs.map(a => ({
            id: String(a.id),
            label: a.label || 'Saved',
            name: a.name || profileName || '',
            phone: a.phone || profilePhone || '',
            line1: a.line1 || '',
            city: a.city || '',
            state: a.state || '',
            pincode: a.pincode || '',
            fullAddress: [a.line1, a.city, a.state, a.pincode]
              .filter(Boolean)
              .join(', '),
            isCurrentLocation: false,
            latitude: a.latitude != null ? Number(a.latitude) : undefined,
            longitude: a.longitude != null ? Number(a.longitude) : undefined,
          }))
        : [];
      setSavedAddresses(mappedSaved);

      if (
        hasValidStored &&
        storedAddr.isCurrentLocation === false &&
        storedAddr.id &&
        mappedSaved.some(m => m.id === String(storedAddr.id))
      ) {
        setSelectedAddressId(String(storedAddr.id));
      } else {
        setSelectedAddressId('current');
      }

      // 5. Wallet & Saved Cards
      setWalletBalance(walletState.balance);
      if (Array.isArray(savedMethodsRaw) && savedMethodsRaw.length > 0) {
        const cardsOnly = savedMethodsRaw.filter(
          (m: any) => m && m.isCard && m.key,
        );
        if (cardsOnly.length > 0) {
          setSavedCards(cardsOnly);
          if (
            typeof defaultMethodKey === 'string' &&
            cardsOnly.some((c: any) => c.key === defaultMethodKey)
          ) {
            setSelectedCardKey(defaultMethodKey);
          } else {
            setSelectedCardKey(cardsOnly[0].key);
          }
        }
      }
      if (typeof defaultMethodKey === 'string') {
        if (defaultMethodKey.startsWith('card_')) {
          setSelectedPaymentType('card');
        } else if (defaultMethodKey.startsWith('upi_')) {
          setSelectedPaymentType('upi');
          const matchedUpi = MOBILE_UPI_APP_OPTIONS.find(u =>
            defaultMethodKey.includes(u.id),
          );
          if (matchedUpi) setSelectedUpiApp(matchedUpi);
        }
      }
    } catch {
      // non-fatal load fallback
    } finally {
      setInitialLoading(false);
    }
  }, [paramBuyNow]);

  useFocusEffect(
    useCallback(() => {
      loadCheckoutData();
    }, [loadCheckoutData]),
  );

  // Auto-resolve real street address if Current Location is still generic
  const handleRefreshCurrentLocation = useCallback(async () => {
    setRefreshingGps(true);
    try {
      const gpsRes = await getLiveCurrentLocation();
      if (!gpsRes.success || !gpsRes.coords) {
        Toast.show(
          gpsRes.error || 'Enable location & GPS to fetch current address',
          { duration: Toast.durations.SHORT },
        );
        return;
      }
      const { latitude, longitude } = gpsRes.coords;
      const geo = await reverseGeocodePlaceName(latitude, longitude);
      const nextCurrent: CheckoutAddress = {
        ...currentLocationAddr,
        id: 'current',
        label: 'Current Location',
        line1: geo.line1 || geo.city || 'Current Location',
        city: geo.city || '',
        state: geo.state || '',
        pincode: geo.pincode || '',
        fullAddress: formatCleanAddressString([
          geo.fullAddress,
          geo.line1,
          geo.city,
          geo.state,
          geo.pincode,
        ]),
        isCurrentLocation: true,
        latitude,
        longitude,
      };
      setCurrentLocationAddr(nextCurrent);
      setSelectedAddressId('current');
      await setAsyncData('selected_delivery_address', nextCurrent);
      await setAsyncData('last_location_coords', { latitude, longitude });
      Toast.show('Current location address updated', {
        duration: Toast.durations.SHORT,
      });
    } catch {
      Toast.show('Could not resolve current street address right now', {
        duration: Toast.durations.SHORT,
      });
    } finally {
      setRefreshingGps(false);
    }
  }, [currentLocationAddr]);

  const activeAddress: CheckoutAddress = useMemo(() => {
    if (selectedAddressId === 'current') return currentLocationAddr;
    return (
      savedAddresses.find(a => a.id === selectedAddressId) || currentLocationAddr
    );
  }, [selectedAddressId, currentLocationAddr, savedAddresses]);

  const activeSlot = useMemo(
    () =>
      EXPRESS_DELIVERY_SLOTS.find(s => s.id === selectedSlotId) ||
      EXPRESS_DELIVERY_SLOTS[1],
    [selectedSlotId],
  );

  const subtotal = useMemo(
    () =>
      checkoutItems.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
        0,
      ),
    [checkoutItems],
  );

  const deliveryFee = useMemo(
    () => computeSlotDeliveryFee(activeSlot, subtotal),
    [activeSlot, subtotal],
  );

  const discountAmount = useMemo(() => {
    if (flatDiscount > 0) return Math.min(subtotal, flatDiscount);
    if (discountPercent > 0)
      return Math.min(subtotal, (subtotal * discountPercent) / 100);
    return 0;
  }, [subtotal, discountPercent, flatDiscount]);

  const payableAmount = useMemo(
    () => Math.max(0, Number((subtotal + deliveryFee - discountAmount).toFixed(2))),
    [subtotal, deliveryFee, discountAmount],
  );

  const activeCard = useMemo(
    () => savedCards.find(c => c.key === selectedCardKey) || savedCards[0],
    [savedCards, selectedCardKey],
  );

  const paymentSummary = useMemo(() => {
    if (selectedPaymentType === 'upi') {
      const cleanVpa = customUpiId.trim();
      return {
        methodType: 'upi' as const,
        label: cleanVpa ? `UPI (${cleanVpa})` : `${selectedUpiApp.name} (UPI)`,
        sublabel: cleanVpa
          ? `Direct collect via ${cleanVpa}`
          : `${selectedUpiApp.name} · Instant verification`,
      };
    }
    if (selectedPaymentType === 'card') {
      return {
        methodType: 'card' as const,
        label: activeCard?.title || 'Visa •••• 4242',
        sublabel: activeCard?.sub || 'Credit / Debit Card',
      };
    }
    if (selectedPaymentType === 'wallet') {
      return {
        methodType: 'wallet' as const,
        label: 'SVK Wallet',
        sublabel: `Balance ₹${walletBalance.toFixed(2)}`,
      };
    }
    return {
      methodType: 'cod' as const,
      label: 'Cash / QR on Delivery',
      sublabel: 'Pay when express rider arrives',
    };
  }, [
    selectedPaymentType,
    selectedUpiApp,
    customUpiId,
    activeCard,
    walletBalance,
  ]);

  const handleApplyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      Toast.show('Enter a coupon code (e.g. SVK20)', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const validation = await validateCouponCode(code);
    if (validation?.valid) {
      const amt = await calculateCouponDiscount(code, subtotal);
      setAppliedCouponCode(code);
      setFlatDiscount(amt);
      setDiscountPercent(0);
      Toast.show(`Promo ${code} applied (-₹${amt.toFixed(2)})`, {
        duration: Toast.durations.SHORT,
      });
    } else {
      Toast.show(validation?.message || 'Invalid coupon code', {
        duration: Toast.durations.SHORT,
      });
    }
  };

  const handleQuickWalletTopUp = async (amt = 500) => {
    const updated = await creditWalletBalance(
      amt,
      'Quick Checkout Wallet Top-Up',
    );
    setWalletBalance(updated.balance);
    Toast.show(`+₹${amt} added to SVK Wallet`, {
      duration: Toast.durations.SHORT,
    });
  };

  const updateBuyNowQuantity = (delta: number) => {
    setCheckoutItems(prev =>
      prev.map((it, idx) =>
        idx === 0
          ? { ...it, quantity: Math.max(1, (it.quantity || 1) + delta) }
          : it,
      ),
    );
  };

  const finalizePlacedOrder = async (
    transactionId: string,
    payStatus: 'Paid' | 'Pay on Delivery',
    overridePaymentLabel?: string,
  ) => {
    setIsPlacing(true);
    try {
      const instructionText = customNote.trim()
        ? `${selectedInstruction} · ${customNote.trim()}`
        : selectedInstruction;
      const order: TrackedOrder = await createAndPersistOrder({
        items: checkoutItems,
        subtotal,
        discountAmount,
        couponCode: appliedCouponCode || undefined,
        deliveryFee,
        totalAmount: payableAmount,
        address: activeAddress,
        slot: activeSlot,
        deliveryInstruction: instructionText,
        payment: {
          methodType: paymentSummary.methodType,
          label: overridePaymentLabel || paymentSummary.label,
          sublabel: paymentSummary.sublabel,
          transactionId,
          status: payStatus,
        },
      });

      if (!isBuyNowFlow) {
        const currentCart = await getAsyncData('cart').catch(() => []);
        if (Array.isArray(currentCart)) {
          for (const ci of currentCart) {
            if (ci?.cartItemId || ci?.id) {
              await removeFromApiCart(ci.cartItemId ?? ci.id, ci.id).catch(
                () => {},
              );
            }
          }
        }
        await setAsyncData('cart', []).catch(() => {});
        emitCartUpdate([]);
      }

      Toast.show(`Order #${order.orderNumber} confirmed!`, {
        duration: Toast.durations.SHORT,
      });

      if (typeof navigation?.replace === 'function') {
        navigation.replace('OrderTracking', {
          order,
          orderNumber: order.orderNumber,
        });
      } else {
        navigation?.navigate?.('OrderTracking', {
          order,
          orderNumber: order.orderNumber,
        });
      }
    } finally {
      setIsPlacing(false);
    }
  };

  const handleConfirmAndPlaceOrder = async () => {
    if (isPlacing || checkoutItems.length === 0) return;

    if (selectedPaymentType === 'upi') {
      if (customUpiId.trim() && !/^[\w.-]+@[\w.-]+$/.test(customUpiId.trim())) {
        Toast.show('Please enter a valid UPI ID (e.g. name@okicici)', {
          duration: Toast.durations.SHORT,
        });
        setCurrentStep(3);
        return;
      }
      setIsPlacing(true);
      try {
        const res = await launchDeviceUpiChooser({
          payeeVpa: DEFAULT_MERCHANT_VPA,
          amount: payableAmount,
          appLabel: selectedUpiApp.name,
          transactionNote: 'SVK MART Express Order',
        });
        if (res.status === 'returned') {
          await finalizePlacedOrder(
            res.transactionId,
            'Paid',
            `${res.appLabel} (UPI)`,
          );
        } else {
          setIsPlacing(false);
          setUpiFallbackVisible(true);
        }
      } catch {
        setIsPlacing(false);
        setUpiFallbackVisible(true);
      }
      return;
    }

    if (selectedPaymentType === 'wallet') {
      if (walletBalance + 0.001 < payableAmount) {
        Toast.show(
          `Insufficient wallet balance. Need ₹${(
            payableAmount - walletBalance
          ).toFixed(2)} more.`,
          { duration: Toast.durations.SHORT },
        );
        setCurrentStep(3);
        return;
      }
      const debitRes = await debitWalletBalance(
        payableAmount,
        'SVK Express Checkout Order',
      );
      if (!debitRes.ok) {
        Toast.show('Unable to debit SVK Wallet. Please try another method.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      setWalletBalance(debitRes.balance);
      await finalizePlacedOrder(`WL${Date.now()}`, 'Paid');
      return;
    }

    if (selectedPaymentType === 'card') {
      await finalizePlacedOrder(`CD${Date.now()}`, 'Paid');
      return;
    }

    await finalizePlacedOrder(`COD${Date.now()}`, 'Pay on Delivery');
  };

  const handleNextStep = () => {
    if (currentStep < 4) {
      if (currentStep === 3 && selectedPaymentType === 'wallet') {
        if (walletBalance + 0.001 < payableAmount) {
          Toast.show(
            'Top up SVK Wallet or choose another method to continue.',
            { duration: Toast.durations.SHORT },
          );
          return;
        }
      }
      setStepDir(1);
      setCurrentStep(s => s + 1);
      return;
    }
    handleConfirmAndPlaceOrder();
  };

  const isWideSplit = (isTablet || isLandscape) && width >= 680;
  const nowDate = useMemo(() => new Date(clockTick), [clockTick]);

  const renderSummarySidebar = () => (
    <Surface variant="card" radius="lg" bordered style={styles.summaryRailCard}>
      <Text style={[styles.summaryRailTitle, { color: tokens.content.primary }]}>
        Order Summary
      </Text>
      <Text
        style={[styles.summaryRailSub, { color: tokens.content.tertiary }]}
      >
        {checkoutItems.length}{' '}
        {checkoutItems.length === 1 ? 'Product' : 'Products'} ·{' '}
        {activeSlot.minMinutes}–{activeSlot.maxMinutes} mins
      </Text>

      <View
        style={[
          styles.summaryDivider,
          { backgroundColor: tokens.border.subtle },
        ]}
      />

      <View style={styles.billRow}>
        <Text style={[styles.billLabel, { color: tokens.content.secondary }]}>
          Subtotal
        </Text>
        <Text style={[styles.billValue, { color: tokens.content.primary }]}>
          ₹{subtotal.toFixed(2)}
        </Text>
      </View>
      <View style={styles.billRow}>
        <Text style={[styles.billLabel, { color: tokens.content.secondary }]}>
          Express Delivery
        </Text>
        <Text
          style={[
            styles.billValue,
            {
              color:
                deliveryFee === 0
                  ? tokens.semantic.success
                  : tokens.content.primary,
            },
          ]}
        >
          {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee.toFixed(2)}`}
        </Text>
      </View>
      {discountAmount > 0 && (
        <View style={styles.billRow}>
          <Text style={[styles.billLabel, { color: tokens.semantic.success }]}>
            Promo ({appliedCouponCode || 'Applied'})
          </Text>
          <Text style={[styles.billValue, { color: tokens.semantic.success }]}>
            -₹{discountAmount.toFixed(2)}
          </Text>
        </View>
      )}
      <View
        style={[
          styles.summaryDivider,
          { backgroundColor: tokens.border.default },
        ]}
      />
      <View style={styles.billRow}>
        <Text style={[styles.totalPayLabel, { color: tokens.content.primary }]}>
          Total Payable
        </Text>
        <Text style={[styles.totalPayValue, { color: tokens.content.brand }]}>
          ₹{payableAmount.toFixed(2)}
        </Text>
      </View>
    </Surface>
  );

  return (
    <MovingBackground style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Checkout"
        subtitle={
          checkoutItems.length > 0
            ? `${checkoutItems.length} ${
                checkoutItems.length === 1 ? 'item' : 'items'
              } · ₹${payableAmount.toFixed(2)}`
            : undefined
        }
        onLeftPress={() => {
          if (currentStep > 1) {
            setStepDir(-1);
            setCurrentStep(s => s - 1);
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
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={!isCompleted}
                onPress={() => {
                  if (isCompleted) {
                    setStepDir(-1);
                    setCurrentStep(step.id);
                  }
                }}
                style={styles.stepItem}
                accessibilityRole="button"
                accessibilityLabel={`Checkout Step ${step.id} ${step.label}`}
              >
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
                        styles.stepNum,
                        {
                          color: isActive
                            ? '#FFFFFF'
                            : tokens.content.tertiary,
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
                      fontWeight: isActive ? '800' : '600',
                    },
                  ]}
                >
                  {step.label}
                </Text>
              </TouchableOpacity>
              {idx < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    {
                      backgroundColor: isCompleted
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

      {initialLoading ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          }}
        >
          <CheckoutStepSkeleton />
          <View style={{ marginTop: 18 }}>
            <SvkLoader
              variant="section"
              size="md"
              label="Preparing your live address & checkout options…"
            />
          </View>
        </ScrollView>
      ) : checkoutItems.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            type="cart"
            title="Nothing in Checkout"
            subtitle="Add items to your bag or tap Buy Now on any product to start express checkout."
            actionTitle="Explore Store"
            onAction={() => navigation.navigate('Home')}
          />
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: contentPadding,
                paddingBottom: insets.bottom + 120,
                maxWidth: maxContentWidth,
                alignSelf: 'center',
                width: '100%',
              },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <View style={[isWideSplit && styles.splitLayoutRow]}>
              <View style={[isWideSplit && styles.splitMainPane]}>
                <FadeInSlideView
                  key={`step-${currentStep}`}
                  duration={240}
                  direction={stepDir > 0 ? 'right' : 'left'}
                  distance={20}
                >
                  {/* STEP 1: DELIVERY ADDRESS + CURRENT LOCATION */}
                  {currentStep === 1 && (
                    <View>
                      <View style={styles.stepHeaderRow}>
                        <Text
                          style={[
                            styles.sectionHeading,
                            {
                              color: tokens.content.primary,
                              marginBottom: 0,
                              fontSize: fs(isSmallPhone ? 16 : 18),
                            },
                          ]}
                        >
                          Select Delivery Address
                        </Text>
                        <TouchableOpacity
                          onPress={() => navigation.navigate('Addresses')}
                          style={[
                            styles.headerLinkPill,
                            { backgroundColor: tokens.brand.primarySoft },
                          ]}
                          accessibilityRole="button"
                          accessibilityLabel="Manage or Add Addresses"
                        >
                          <SvkIcon
                            name="plus"
                            size={12}
                            color={tokens.brand.primary}
                          />
                          <Text
                            style={[
                              styles.headerLinkText,
                              { color: tokens.brand.primary },
                            ]}
                          >
                            Map / Add New
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Highlighted Current Location Card */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        onPress={() => {
                          setSelectedAddressId('current');
                          setAsyncData(
                            'selected_delivery_address',
                            currentLocationAddr,
                          ).catch(() => {});
                        }}
                        style={{
                          ...styles.optionCard,
                          ...(selectedAddressId === 'current'
                            ? {
                                borderColor: tokens.brand.primary,
                                backgroundColor: tokens.brand.primarySoft,
                              }
                            : {}),
                        }}
                      >
                        <View style={styles.optionRow}>
                          <View style={{ flex: 1, paddingRight: 10 }}>
                            <View style={styles.cardHeaderRow}>
                              <View style={styles.gpsTitleRow}>
                                <SvkIcon
                                  name="mapPin"
                                  size={16}
                                  color={tokens.brand.primary}
                                />
                                <Text
                                  style={[
                                    styles.optionTitle,
                                    { color: tokens.content.primary },
                                  ]}
                                >
                                  Current Location Address
                                </Text>
                              </View>
                              <Badge
                                label="LIVE GPS"
                                variant="success"
                                size="sm"
                              />
                            </View>

                            <Text
                              style={[
                                styles.addressMainLine,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {currentLocationAddr.fullAddress}
                            </Text>
                            {currentLocationAddr.name ||
                            currentLocationAddr.phone ? (
                              <Text
                                style={[
                                  styles.optionSub,
                                  { color: tokens.content.secondary },
                                ]}
                              >
                                {[
                                  currentLocationAddr.name,
                                  currentLocationAddr.phone,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                            ) : null}

                            <View style={styles.gpsActionRow}>
                              <TouchableOpacity
                                onPress={handleRefreshCurrentLocation}
                                disabled={refreshingGps}
                                style={[
                                  styles.refreshGpsBtn,
                                  {
                                    borderColor: tokens.border.default,
                                    backgroundColor: tokens.surface.card,
                                  },
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel="Refresh Current Location"
                              >
                                {refreshingGps ? (
                                  <SvkLoader
                                    variant="inline"
                                    size="sm"
                                    color={tokens.brand.primary}
                                  />
                                ) : (
                                  <SvkIcon
                                    name="refreshCw"
                                    size={12}
                                    color={tokens.brand.primary}
                                  />
                                )}
                                <Text
                                  style={[
                                    styles.refreshGpsText,
                                    { color: tokens.brand.primary },
                                  ]}
                                >
                                  {refreshingGps
                                    ? 'Locating…'
                                    : 'Refresh Current Location'}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>

                          {selectedAddressId === 'current' ? (
                            <SvkIcon
                              name="checkCircle"
                              size={24}
                              color={tokens.brand.primary}
                            />
                          ) : (
                            <View
                              style={[
                                styles.radioEmpty,
                                { borderColor: tokens.border.default },
                              ]}
                            />
                          )}
                        </View>
                      </Surface>

                      {/* Saved Addresses from Backend */}
                      {savedAddresses.length > 0 && (
                        <Text
                          style={[
                            styles.subSectionLabel,
                            { color: tokens.content.tertiary },
                          ]}
                        >
                          SAVED ADDRESSES
                        </Text>
                      )}
                      {savedAddresses.map(addr => {
                        const isSelected = selectedAddressId === addr.id;
                        return (
                          <Surface
                            key={addr.id}
                            variant="card"
                            radius="lg"
                            bordered
                            onPress={() => {
                              setSelectedAddressId(addr.id || 'current');
                              setAsyncData(
                                'selected_delivery_address',
                                addr,
                              ).catch(() => {});
                            }}
                            style={{
                              ...styles.optionCard,
                              ...(isSelected
                                ? {
                                    borderColor: tokens.brand.primary,
                                    backgroundColor: tokens.brand.primarySoft,
                                  }
                                : {}),
                            }}
                          >
                            <View style={styles.optionRow}>
                              <View style={{ flex: 1, paddingRight: 10 }}>
                                <View style={styles.cardHeaderRow}>
                                  <Text
                                    style={[
                                      styles.optionTitle,
                                      { color: tokens.content.primary },
                                    ]}
                                  >
                                    {addr.label}
                                  </Text>
                                  {isSelected ? (
                                    <Badge
                                      label="Selected"
                                      variant="info"
                                      size="sm"
                                    />
                                  ) : null}
                                </View>
                                <Text
                                  style={[
                                    styles.optionSub,
                                    { color: tokens.content.secondary },
                                  ]}
                                >
                                  {addr.fullAddress}
                                </Text>
                                {addr.name || addr.phone ? (
                                  <Text
                                    style={[
                                      styles.optionSub,
                                      { color: tokens.content.tertiary },
                                    ]}
                                  >
                                    {[addr.name, addr.phone]
                                      .filter(Boolean)
                                      .join(' · ')}
                                  </Text>
                                ) : null}
                              </View>
                              {isSelected ? (
                                <SvkIcon
                                  name="checkCircle"
                                  size={24}
                                  color={tokens.brand.primary}
                                />
                              ) : (
                                <View
                                  style={[
                                    styles.radioEmpty,
                                    { borderColor: tokens.border.default },
                                  ]}
                                />
                              )}
                            </View>
                          </Surface>
                        );
                      })}
                    </View>
                  )}

                  {/* STEP 2: EXPRESS DELIVERY (MIN 10 MINS - MAX 1 HOUR) */}
                  {currentStep === 2 && (
                    <View>
                      <View style={styles.slaBannerWrap}>
                        <LinearGradient
                          colors={
                            isDark
                              ? ['#0E2144', '#162F5F']
                              : ['#EFF6FF', '#DBEAFE']
                          }
                          style={[
                            styles.slaBanner,
                            { borderColor: tokens.border.gold },
                          ]}
                        >
                          <View style={styles.slaBadgeIcon}>
                            <SvkIcon
                              name="zap"
                              size={18}
                              color={tokens.brand.gold}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.slaTitle,
                                { color: tokens.content.primary },
                              ]}
                            >
                              10 Min to 1 Hour Express Promise
                            </Text>
                            <Text
                              style={[
                                styles.slaSub,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              Every order dispatches from the nearest dark-store
                              hub with live GPS tracking.
                            </Text>
                          </View>
                        </LinearGradient>
                      </View>

                      <Text
                        style={[
                          styles.sectionHeading,
                          {
                            color: tokens.content.primary,
                            fontSize: fs(isSmallPhone ? 16 : 18),
                          },
                        ]}
                      >
                        Choose Delivery Window (10m – 60m)
                      </Text>

                      {EXPRESS_DELIVERY_SLOTS.map(slot => {
                        const isSelected = selectedSlotId === slot.id;
                        const fee = computeSlotDeliveryFee(slot, subtotal);
                        const etaClock = formatEtaClockRange(
                          slot.minMinutes,
                          slot.maxMinutes,
                          nowDate,
                        );
                        return (
                          <Surface
                            key={slot.id}
                            variant="card"
                            radius="lg"
                            bordered
                            onPress={() => setSelectedSlotId(slot.id)}
                            style={{
                              ...styles.optionCard,
                              ...(isSelected
                                ? {
                                    borderColor: tokens.brand.primary,
                                    backgroundColor: tokens.brand.primarySoft,
                                  }
                                : {}),
                            }}
                          >
                            <View style={styles.optionRow}>
                              <View style={{ flex: 1, paddingRight: 10 }}>
                                <View style={styles.slotBadgeRow}>
                                  <View
                                    style={[
                                      styles.slotIconCircle,
                                      {
                                        backgroundColor: isSelected
                                          ? tokens.brand.primary
                                          : tokens.surface.secondary,
                                      },
                                    ]}
                                  >
                                    <SvkIcon
                                      name={slot.icon}
                                      size={15}
                                      color={
                                        isSelected
                                          ? '#FFFFFF'
                                          : tokens.brand.primary
                                      }
                                    />
                                  </View>
                                  <View
                                    style={[
                                      styles.slotPill,
                                      {
                                        backgroundColor: tokens.brand.goldSoft,
                                        borderColor: tokens.border.gold,
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.slotPillText,
                                        { color: tokens.content.gold },
                                      ]}
                                    >
                                      {slot.badge}
                                    </Text>
                                  </View>
                                </View>

                                <Text
                                  style={[
                                    styles.optionTitle,
                                    {
                                      color: tokens.content.primary,
                                      marginTop: 6,
                                    },
                                  ]}
                                >
                                  {slot.title}
                                </Text>
                                <Text
                                  style={[
                                    styles.optionSub,
                                    { color: tokens.content.secondary },
                                  ]}
                                >
                                  {slot.subtitle}
                                </Text>
                                <Text
                                  style={[
                                    styles.etaClockText,
                                    { color: tokens.content.brand },
                                  ]}
                                >
                                  Estimated arrival: {etaClock}
                                </Text>
                              </View>

                              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                                <Text
                                  style={[
                                    styles.feeText,
                                    {
                                      color:
                                        fee === 0
                                          ? tokens.semantic.success
                                          : tokens.content.primary,
                                    },
                                  ]}
                                >
                                  {fee === 0 ? 'FREE' : `₹${fee}`}
                                </Text>
                                {isSelected ? (
                                  <SvkIcon
                                    name="checkCircle"
                                    size={22}
                                    color={tokens.brand.primary}
                                  />
                                ) : (
                                  <View
                                    style={[
                                      styles.radioEmpty,
                                      { borderColor: tokens.border.default },
                                    ]}
                                  />
                                )}
                              </View>
                            </View>
                          </Surface>
                        );
                      })}

                      <Text
                        style={[
                          styles.subSectionLabel,
                          { color: tokens.content.tertiary, marginTop: 8 },
                        ]}
                      >
                        DELIVERY INSTRUCTIONS
                      </Text>
                      <View style={styles.instructionsWrap}>
                        {DELIVERY_INSTRUCTIONS.map(instr => {
                          const active = selectedInstruction === instr;
                          return (
                            <Pressable
                              key={instr}
                              onPress={() => setSelectedInstruction(instr)}
                              style={[
                                styles.instructionChip,
                                {
                                  backgroundColor: active
                                    ? tokens.brand.primary
                                    : tokens.surface.card,
                                  borderColor: active
                                    ? tokens.brand.gold
                                    : tokens.border.default,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.instructionText,
                                  {
                                    color: active
                                      ? '#FFFFFF'
                                      : tokens.content.primary,
                                  },
                                ]}
                              >
                                {instr}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>

                      <TextInput
                        value={customNote}
                        onChangeText={setCustomNote}
                        placeholder="Optional gate code or landmark note..."
                        placeholderTextColor={tokens.content.tertiary}
                        style={[
                          styles.noteInput,
                          {
                            backgroundColor: tokens.surface.card,
                            borderColor: tokens.border.default,
                            color: tokens.content.primary,
                          },
                        ]}
                      />
                    </View>
                  )}

                  {/* STEP 3: INTEGRATED PAYMENT OPTIONS */}
                  {currentStep === 3 && (
                    <View>
                      <View style={styles.stepHeaderRow}>
                        <Text
                          style={[
                            styles.sectionHeading,
                            {
                              color: tokens.content.primary,
                              marginBottom: 0,
                              fontSize: fs(isSmallPhone ? 16 : 18),
                            },
                          ]}
                        >
                          Select Payment Method
                        </Text>
                        <View
                          style={[
                            styles.payablePill,
                            { backgroundColor: tokens.brand.goldSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.payablePillText,
                              { color: tokens.content.gold },
                            ]}
                          >
                            Pay ₹{payableAmount.toFixed(2)}
                          </Text>
                        </View>
                      </View>

                      {/* Option 1: UPI Apps & Instant VPA */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        accessibilityLabel="Select UPI Apps payment"
                        onPress={() => setSelectedPaymentType('upi')}
                        style={{
                          ...styles.optionCard,
                          ...(selectedPaymentType === 'upi'
                            ? {
                                borderColor: tokens.brand.primary,
                                backgroundColor: tokens.brand.primarySoft,
                              }
                            : {}),
                        }}
                      >
                        <View style={styles.payOptionHeader}>
                          <SvkIcon
                            name="qrCode"
                            size={22}
                            color={tokens.brand.primary}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.payLabel,
                                { color: tokens.content.primary },
                              ]}
                            >
                              UPI Apps (GPay, PhonePe, Paytm & All)
                            </Text>
                            <Text
                              style={[
                                styles.paySub,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              Zero surcharge · Launches installed UPI app
                            </Text>
                          </View>
                          {selectedPaymentType === 'upi' ? (
                            <SvkIcon
                              name="checkCircle"
                              size={22}
                              color={tokens.brand.primary}
                            />
                          ) : (
                            <SvkIcon
                              name="chevronRight"
                              size={18}
                              color={tokens.content.tertiary}
                            />
                          )}
                        </View>

                        {selectedPaymentType === 'upi' && (
                          <View style={styles.expandedPayBox}>
                            <View style={styles.upiAppsGrid}>
                              {MOBILE_UPI_APP_OPTIONS.map(app => {
                                const picked = selectedUpiApp.id === app.id;
                                return (
                                  <Pressable
                                    key={app.id}
                                    onPress={() => setSelectedUpiApp(app)}
                                    style={[
                                      styles.upiAppPill,
                                      {
                                        backgroundColor: picked
                                          ? tokens.brand.primary
                                          : tokens.surface.card,
                                        borderColor: picked
                                          ? tokens.brand.gold
                                          : tokens.border.default,
                                      },
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.upiAppPillText,
                                        {
                                          color: picked
                                            ? '#FFFFFF'
                                            : tokens.content.primary,
                                        },
                                      ]}
                                    >
                                      {app.name}
                                    </Text>
                                  </Pressable>
                                );
                              })}
                            </View>
                            <TextInput
                              value={customUpiId}
                              onChangeText={setCustomUpiId}
                              placeholder="Or enter UPI ID (e.g. yourname@okicici)"
                              placeholderTextColor={tokens.content.tertiary}
                              autoCapitalize="none"
                              style={[
                                styles.upiInput,
                                {
                                  backgroundColor: tokens.surface.card,
                                  borderColor: tokens.border.default,
                                  color: tokens.content.primary,
                                },
                              ]}
                            />
                          </View>
                        )}
                      </Surface>

                      {/* Option 2: Saved Credit / Debit Cards */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        accessibilityLabel="Select Credit or Debit Card payment"
                        onPress={() => setSelectedPaymentType('card')}
                        style={{
                          ...styles.optionCard,
                          ...(selectedPaymentType === 'card'
                            ? {
                                borderColor: tokens.brand.primary,
                                backgroundColor: tokens.brand.primarySoft,
                              }
                            : {}),
                        }}
                      >
                        <View style={styles.payOptionHeader}>
                          <SvkIcon
                            name="card"
                            size={22}
                            color={tokens.brand.primary}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.payLabel,
                                { color: tokens.content.primary },
                              ]}
                            >
                              Credit / Debit Card
                            </Text>
                            <Text
                              style={[
                                styles.paySub,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              {activeCard?.title || 'Visa •••• 4242'} · RBI
                              tokenized
                            </Text>
                          </View>
                          {selectedPaymentType === 'card' ? (
                            <SvkIcon
                              name="checkCircle"
                              size={22}
                              color={tokens.brand.primary}
                            />
                          ) : (
                            <SvkIcon
                              name="chevronRight"
                              size={18}
                              color={tokens.content.tertiary}
                            />
                          )}
                        </View>

                        {selectedPaymentType === 'card' && (
                          <View style={styles.expandedPayBox}>
                            {savedCards.map(c => {
                              const isCardActive = c.key === selectedCardKey;
                              return (
                                <Pressable
                                  key={c.key}
                                  onPress={() => setSelectedCardKey(c.key)}
                                  style={[
                                    styles.savedCardRow,
                                    {
                                      backgroundColor: tokens.surface.card,
                                      borderColor: isCardActive
                                        ? tokens.brand.gold
                                        : tokens.border.default,
                                    },
                                  ]}
                                >
                                  <View>
                                    <Text
                                      style={[
                                        styles.savedCardTitle,
                                        { color: tokens.content.primary },
                                      ]}
                                    >
                                      {c.title}
                                    </Text>
                                    {c.sub ? (
                                      <Text
                                        style={[
                                          styles.savedCardSub,
                                          { color: tokens.content.tertiary },
                                        ]}
                                      >
                                        {c.sub}
                                      </Text>
                                    ) : null}
                                  </View>
                                  {isCardActive ? (
                                    <SvkIcon
                                      name="checkCircle"
                                      size={18}
                                      color={tokens.semantic.success}
                                    />
                                  ) : null}
                                </Pressable>
                              );
                            })}
                            <TouchableOpacity
                              onPress={() =>
                                navigation.navigate('PaymentMethods', {
                                  amount: payableAmount,
                                })
                              }
                              style={styles.manageCardLink}
                            >
                              <SvkIcon
                                name="plus"
                                size={13}
                                color={tokens.brand.primary}
                              />
                              <Text
                                style={[
                                  styles.manageCardLinkText,
                                  { color: tokens.brand.primary },
                                ]}
                              >
                                Add or Manage Saved Cards
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </Surface>

                      {/* Option 3: SVK Wallet */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        accessibilityLabel="Select SVK Wallet payment"
                        onPress={() => setSelectedPaymentType('wallet')}
                        style={{
                          ...styles.optionCard,
                          ...(selectedPaymentType === 'wallet'
                            ? {
                                borderColor: tokens.brand.primary,
                                backgroundColor: tokens.brand.primarySoft,
                              }
                            : {}),
                        }}
                      >
                        <View style={styles.payOptionHeader}>
                          <SvkIcon
                            name="wallet"
                            size={22}
                            color={tokens.brand.primary}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.payLabel,
                                { color: tokens.content.primary },
                              ]}
                            >
                              SVK Wallet Balance (₹{walletBalance.toFixed(2)})
                            </Text>
                            <Text
                              style={[
                                styles.paySub,
                                {
                                  color:
                                    walletBalance + 0.001 >= payableAmount
                                      ? tokens.semantic.success
                                      : tokens.semantic.warning,
                                },
                              ]}
                            >
                              {walletBalance + 0.001 >= payableAmount
                                ? `Sufficient · Remaining ₹${Math.max(
                                    0,
                                    walletBalance - payableAmount,
                                  ).toFixed(2)}`
                                : `Need ₹${(
                                    payableAmount - walletBalance
                                  ).toFixed(2)} more to pay`}
                            </Text>
                          </View>
                          {selectedPaymentType === 'wallet' ? (
                            <SvkIcon
                              name="checkCircle"
                              size={22}
                              color={tokens.brand.primary}
                            />
                          ) : (
                            <SvkIcon
                              name="chevronRight"
                              size={18}
                              color={tokens.content.tertiary}
                            />
                          )}
                        </View>

                        {selectedPaymentType === 'wallet' &&
                          walletBalance + 0.001 < payableAmount && (
                            <View style={styles.expandedPayBox}>
                              <TouchableOpacity
                                onPress={() => handleQuickWalletTopUp(500)}
                                style={[
                                  styles.walletTopUpBtn,
                                  { backgroundColor: tokens.brand.gold },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.walletTopUpText,
                                    { color: tokens.brand.onGold },
                                  ]}
                                >
                                  + Quick Top Up ₹500 to SVK Wallet
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                      </Surface>

                      {/* Option 4: Cash on Delivery */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        accessibilityLabel="Select Cash on Delivery payment"
                        onPress={() => setSelectedPaymentType('cod')}
                        style={{
                          ...styles.optionCard,
                          ...(selectedPaymentType === 'cod'
                            ? {
                                borderColor: tokens.brand.primary,
                                backgroundColor: tokens.brand.primarySoft,
                              }
                            : {}),
                        }}
                      >
                        <View style={styles.payOptionHeader}>
                          <SvkIcon
                            name="coins"
                            size={22}
                            color={tokens.brand.primary}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.payLabel,
                                { color: tokens.content.primary },
                              ]}
                            >
                              Cash / QR Scan on Delivery
                            </Text>
                            <Text
                              style={[
                                styles.paySub,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              Pay cash or UPI at your doorstep · ₹0 fee
                            </Text>
                          </View>
                          {selectedPaymentType === 'cod' ? (
                            <SvkIcon
                              name="checkCircle"
                              size={22}
                              color={tokens.brand.primary}
                            />
                          ) : (
                            <SvkIcon
                              name="chevronRight"
                              size={18}
                              color={tokens.content.tertiary}
                            />
                          )}
                        </View>
                      </Surface>

                      <View style={styles.securityFoot}>
                        <SvkIcon
                          name="shieldCheck"
                          size={15}
                          color={tokens.semantic.success}
                        />
                        <Text
                          style={[
                            styles.securityFootText,
                            { color: tokens.content.tertiary },
                          ]}
                        >
                          256-bit Encrypted · Instant Refund Guarantee on
                          cancellations
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* STEP 4: COMPLETE ORDER REVIEW */}
                  {currentStep === 4 && (
                    <View>
                      <Text
                        style={[
                          styles.sectionHeading,
                          {
                            color: tokens.content.primary,
                            fontSize: fs(isSmallPhone ? 16 : 18),
                          },
                        ]}
                      >
                        Review Your Express Order
                      </Text>

                      {/* Order Items Card */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        style={styles.reviewCard}
                      >
                        <View style={styles.reviewCardTop}>
                          <Text
                            style={[
                              styles.reviewSectionTitle,
                              { color: tokens.content.primary },
                            ]}
                          >
                            Items ({checkoutItems.length})
                          </Text>
                          <Badge
                            label={isBuyNowFlow ? 'BUY NOW' : 'CART'}
                            variant="gold"
                            size="sm"
                          />
                        </View>

                        {checkoutItems.map((item, idx) => (
                          <View
                            key={`${item.id}-${idx}`}
                            style={[
                              styles.reviewItemRow,
                              idx > 0 && {
                                borderTopWidth: 1,
                                borderTopColor: tokens.border.subtle,
                                paddingTop: 10,
                                marginTop: 10,
                              },
                            ]}
                          >
                            <BlurhashImage
                              category={item.category || item.name}
                              fallbackUri={getFallbackImage(
                                item.name,
                                'product',
                                item.category,
                              )}
                              source={{
                                uri:
                                  item.image ||
                                  getFallbackImage(
                                    item.name,
                                    'product',
                                    item.category,
                                  ),
                              }}
                              style={styles.reviewItemImg}
                              resizeMode="cover"
                            />
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.reviewItemName,
                                  { color: tokens.content.primary },
                                ]}
                                numberOfLines={2}
                              >
                                {item.name}
                              </Text>
                              <Text
                                style={[
                                  styles.reviewItemMeta,
                                  { color: tokens.content.tertiary },
                                ]}
                              >
                                {[
                                  item.variantLabel,
                                  item.unit,
                                  `₹${Number(item.price).toFixed(2)} × ${
                                    item.quantity
                                  }`,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Text>
                              {isBuyNowFlow && idx === 0 ? (
                                <View style={styles.reviewQtyRow}>
                                  <Pressable
                                    onPress={() => updateBuyNowQuantity(-1)}
                                    style={[
                                      styles.miniQtyBtn,
                                      { backgroundColor: tokens.brand.primary },
                                    ]}
                                  >
                                    <SvkIcon
                                      name="minus"
                                      size={11}
                                      color="#FFFFFF"
                                    />
                                  </Pressable>
                                  <Text
                                    style={[
                                      styles.miniQtyVal,
                                      { color: tokens.content.primary },
                                    ]}
                                  >
                                    {item.quantity}
                                  </Text>
                                  <Pressable
                                    onPress={() => updateBuyNowQuantity(1)}
                                    style={[
                                      styles.miniQtyBtn,
                                      { backgroundColor: tokens.brand.primary },
                                    ]}
                                  >
                                    <SvkIcon
                                      name="plus"
                                      size={11}
                                      color="#FFFFFF"
                                    />
                                  </Pressable>
                                </View>
                              ) : null}
                            </View>
                            <Text
                              style={[
                                styles.reviewItemPrice,
                                { color: tokens.content.brand },
                              ]}
                            >
                              ₹{(Number(item.price) * item.quantity).toFixed(2)}
                            </Text>
                          </View>
                        ))}

                        {/* Inline Promo Code Box */}
                        <View style={styles.reviewPromoRow}>
                          <TextInput
                            value={promoCode}
                            onChangeText={setPromoCode}
                            placeholder="Promo code (e.g. SVK20)"
                            placeholderTextColor={tokens.content.tertiary}
                            autoCapitalize="characters"
                            style={[
                              styles.reviewPromoInput,
                              {
                                backgroundColor: tokens.surface.secondary,
                                borderColor: tokens.border.default,
                                color: tokens.content.primary,
                              },
                            ]}
                          />
                          <TouchableOpacity
                            onPress={handleApplyPromo}
                            style={[
                              styles.reviewPromoBtn,
                              { backgroundColor: tokens.brand.primary },
                            ]}
                          >
                            <Text style={styles.reviewPromoBtnText}>Apply</Text>
                          </TouchableOpacity>
                        </View>
                      </Surface>

                      {/* Delivery Address, Speed & Payment Details */}
                      <Surface
                        variant="card"
                        radius="lg"
                        bordered
                        style={styles.reviewCard}
                      >
                        <View style={styles.reviewSection}>
                          <View style={styles.reviewLineHead}>
                            <Text
                              style={[
                                styles.reviewLabel,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              Delivery Address ({activeAddress.label})
                            </Text>
                            <TouchableOpacity onPress={() => setCurrentStep(1)}>
                              <Text
                                style={[
                                  styles.changeLink,
                                  { color: tokens.brand.primary },
                                ]}
                              >
                                Change
                              </Text>
                            </TouchableOpacity>
                          </View>
                          <Text
                            style={[
                              styles.reviewValue,
                              { color: tokens.content.primary },
                            ]}
                          >
                            {activeAddress.fullAddress}
                          </Text>
                          {activeAddress.name || activeAddress.phone ? (
                            <Text
                              style={[
                                styles.reviewSubValue,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              {[activeAddress.name, activeAddress.phone]
                                .filter(Boolean)
                                .join(' · ')}
                            </Text>
                          ) : null}
                        </View>

                        <View style={styles.reviewSection}>
                          <View style={styles.reviewLineHead}>
                            <Text
                              style={[
                                styles.reviewLabel,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              Delivery Window (10–60 Min SLA)
                            </Text>
                            <TouchableOpacity onPress={() => setCurrentStep(2)}>
                              <Text
                                style={[
                                  styles.changeLink,
                                  { color: tokens.brand.primary },
                                ]}
                              >
                                Change
                              </Text>
                            </TouchableOpacity>
                          </View>
                          <Text
                            style={[
                              styles.reviewValue,
                              { color: tokens.content.primary },
                            ]}
                          >
                            {activeSlot.title} ·{' '}
                            {formatEtaClockRange(
                              activeSlot.minMinutes,
                              activeSlot.maxMinutes,
                              nowDate,
                            )}
                          </Text>
                          <Text
                            style={[
                              styles.reviewSubValue,
                              { color: tokens.content.tertiary },
                            ]}
                          >
                            Note: {selectedInstruction}
                            {customNote.trim() ? ` · ${customNote.trim()}` : ''}
                          </Text>
                        </View>

                        <View style={[styles.reviewSection, { marginBottom: 0 }]}>
                          <View style={styles.reviewLineHead}>
                            <Text
                              style={[
                                styles.reviewLabel,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              Payment Method
                            </Text>
                            <TouchableOpacity onPress={() => setCurrentStep(3)}>
                              <Text
                                style={[
                                  styles.changeLink,
                                  { color: tokens.brand.primary },
                                ]}
                              >
                                Change
                              </Text>
                            </TouchableOpacity>
                          </View>
                          <Text
                            style={[
                              styles.reviewValue,
                              { color: tokens.content.primary },
                            ]}
                          >
                            {paymentSummary.label}
                          </Text>
                          <Text
                            style={[
                              styles.reviewSubValue,
                              { color: tokens.content.tertiary },
                            ]}
                          >
                            {paymentSummary.sublabel}
                          </Text>
                        </View>
                      </Surface>

                      {/* Complete Bill Card */}
                      {!isWideSplit ? renderSummarySidebar() : null}
                    </View>
                  )}
                </FadeInSlideView>
              </View>

              {isWideSplit && (
                <View style={styles.splitSidePane}>{renderSummarySidebar()}</View>
              )}
            </View>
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
              style={[
                styles.footerInner,
                { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
              ]}
            >
              <View style={styles.footerCompactMeta}>
                <Text
                  style={[
                    styles.footerTotalLbl,
                    { color: tokens.content.tertiary },
                  ]}
                >
                  Total Payable
                </Text>
                <Text
                  style={[
                    styles.footerTotalAmt,
                    { color: tokens.content.primary },
                  ]}
                >
                  ₹{payableAmount.toFixed(2)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <ShimmerButton
                  title={
                    isPlacing
                      ? 'Confirming Order…'
                      : currentStep === 4
                      ? 'Confirm & Place Order'
                      : 'Continue'
                  }
                  onPress={handleNextStep}
                  loading={isPlacing}
                  variant={currentStep === 4 ? 'champagne' : 'sapphire'}
                  style={styles.ctaBtn}
                  accessibilityLabel={
                    currentStep === 4
                      ? 'Confirm and Place Order'
                      : 'Continue Checkout'
                  }
                />
              </View>
            </View>
          </View>
        </>
      )}

      {/* UPI App Fallback Chooser Modal (when no native UPI app responds on test devices) */}
      <Modal
        visible={upiFallbackVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setUpiFallbackVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setUpiFallbackVisible(false)}
          />
          <View
            style={[
              styles.upiModalSheet,
              {
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.default,
                paddingBottom: insets.bottom + 18,
              },
            ]}
          >
            <Text
              style={[styles.upiModalTitle, { color: tokens.content.primary }]}
            >
              Complete UPI Payment
            </Text>
            <Text
              style={[styles.upiModalSub, { color: tokens.content.secondary }]}
            >
              Choose your UPI app to authorize ₹{payableAmount.toFixed(2)} and
              dispatch your express order.
            </Text>

            {MOBILE_UPI_APP_OPTIONS.map(app => (
              <ScalePressable
                key={app.id}
                onPress={() => {
                  setUpiFallbackVisible(false);
                  finalizePlacedOrder(
                    `SVK${Date.now()}`,
                    'Paid',
                    `${app.name} (UPI)`,
                  );
                }}
              >
                <View
                  style={[
                    styles.upiAppRow,
                    {
                      backgroundColor: tokens.surface.secondary,
                      borderColor: tokens.border.subtle,
                    },
                  ]}
                >
                  <SvkIcon
                    name="qrCode"
                    size={18}
                    color={tokens.brand.primary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.upiAppName,
                        { color: tokens.content.primary },
                      ]}
                    >
                      {app.name}
                    </Text>
                    <Text
                      style={[
                        styles.upiAppSub,
                        { color: tokens.content.tertiary },
                      ]}
                    >
                      {app.subtitle}
                    </Text>
                  </View>
                  <SvkIcon
                    name="chevronRight"
                    size={16}
                    color={tokens.content.tertiary}
                  />
                </View>
              </ScalePressable>
            ))}

            <TouchableOpacity
              onPress={() => setUpiFallbackVisible(false)}
              style={styles.upiCancelBtn}
            >
              <Text
                style={[styles.upiCancelText, { color: tokens.content.tertiary }]}
              >
                Cancel & Choose Another Method
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </MovingBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
  },
  stepItem: { alignItems: 'center', zIndex: 2 },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepNum: { ...TYPOGRAPHY.caption, fontWeight: '700' },
  stepLabel: { ...TYPOGRAPHY.caption },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: -10,
    marginTop: -18,
  },
  scrollContent: { paddingTop: SPACING.sm },
  splitLayoutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
  },
  splitMainPane: {
    flex: 1.55,
  },
  splitSidePane: {
    flex: 1,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: 8,
  },
  sectionHeading: { ...TYPOGRAPHY.headingS, marginBottom: SPACING.md },
  subSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginTop: 6,
    marginBottom: 10,
  },
  headerLinkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  headerLinkText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  optionCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  gpsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionTitle: { ...TYPOGRAPHY.title },
  addressMainLine: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 19,
    marginTop: 2,
  },
  optionSub: { ...TYPOGRAPHY.bodyS, marginTop: 4 },
  gpsActionRow: {
    marginTop: 10,
    flexDirection: 'row',
  },
  refreshGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  refreshGpsText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  radioEmpty: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
  },
  slaBannerWrap: {
    marginBottom: SPACING.md,
  },
  slaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.2,
  },
  slaBadgeIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(246, 196, 83, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slaTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  slaSub: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 2,
  },
  slotBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  slotIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
  },
  slotPillText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  etaClockText: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 5,
  },
  feeText: { ...TYPOGRAPHY.price },
  instructionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  instructionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.2,
  },
  instructionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  noteInput: {
    borderRadius: 16,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13,
    marginBottom: SPACING.md,
  },
  payablePill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  payablePillText: {
    fontSize: 12,
    fontWeight: '900',
  },
  payOptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  payLabel: {
    ...TYPOGRAPHY.title,
  },
  paySub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  expandedPayBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
    gap: 10,
  },
  upiAppsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  upiAppPill: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  upiAppPillText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  upiInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12.5,
  },
  savedCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.2,
  },
  savedCardTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  savedCardSub: {
    fontSize: 11,
    marginTop: 2,
  },
  manageCardLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
  },
  manageCardLinkText: {
    fontSize: 12,
    fontWeight: '800',
  },
  walletTopUpBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  walletTopUpText: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  securityFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    marginBottom: 14,
  },
  securityFootText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  reviewCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  reviewCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  reviewSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  reviewItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewItemImg: {
    width: 50,
    height: 50,
    borderRadius: 12,
  },
  reviewItemName: {
    fontSize: 13,
    fontWeight: '700',
  },
  reviewItemMeta: {
    fontSize: 11.5,
    marginTop: 2,
  },
  reviewQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  miniQtyBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniQtyVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  reviewItemPrice: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  reviewPromoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.25)',
  },
  reviewPromoInput: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12.5,
    fontWeight: '700',
  },
  reviewPromoBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  reviewPromoBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  reviewSection: { marginBottom: SPACING.md },
  reviewLineHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  reviewLabel: { ...TYPOGRAPHY.caption },
  changeLink: {
    fontSize: 12,
    fontWeight: '800',
  },
  reviewValue: { ...TYPOGRAPHY.title, marginTop: 2 },
  reviewSubValue: {
    fontSize: 12,
    marginTop: 2,
  },
  summaryRailCard: {
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  summaryRailTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  summaryRailSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  summaryDivider: {
    height: 1,
    marginVertical: 10,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  billLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  billValue: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  totalPayLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalPayValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1.2,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  footerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  footerCompactMeta: {
    minWidth: 88,
  },
  footerTotalLbl: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  footerTotalAmt: {
    fontSize: 16.5,
    fontWeight: '900',
  },
  ctaBtn: { height: 50 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(5, 8, 22, 0.58)',
  },
  upiModalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    borderWidth: 1.2,
  },
  upiModalTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  upiModalSub: {
    fontSize: 12.5,
    marginTop: 4,
    marginBottom: 14,
    lineHeight: 18,
  },
  upiAppRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  upiAppName: {
    fontSize: 14,
    fontWeight: '800',
  },
  upiAppSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  upiCancelBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  upiCancelText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
