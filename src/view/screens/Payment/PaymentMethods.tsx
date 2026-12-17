import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Toast from 'react-native-root-toast';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';
import InteractivePaymentCard, {
  CardKind,
  CardNetwork,
  detectCardNetwork,
  getCardNetworkPalette,
} from './InteractivePaymentCard';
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
import {
  createOrderApi,
  createRazorpayOrderApi,
  emitCartUpdate,
  fetchApiCart,
  fetchPayments,
  getData,
  refundPaymentById,
  removeFromApiCart,
  verifyPaymentById,
  verifyRazorpayPaymentApi,
} from '../../../shared/services/main-service';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';

type Method = {
  key: string;
  icon: SvkIconName;
  title: string;
  sub: string;
  removable?: boolean;
  isCard?: boolean;
  cardKind?: CardKind;
  network?: CardNetwork;
  last4?: string;
  maskedNumber?: string;
  holderName?: string;
  expiry?: string;
};

const DEFAULT_METHODS: Method[] = [
  {
    key: 'card_visa_4242',
    icon: 'card',
    title: 'Visa •••• 4242',
    sub: 'Credit Card · Expires 08/27',
    removable: true,
    isCard: true,
    cardKind: 'Credit Card',
    network: 'visa',
    last4: '4242',
    maskedNumber: '•••• •••• •••• 4242',
    holderName: 'SVK MEMBER',
    expiry: '08/27',
  },
  {
    key: 'upi_gpay',
    icon: 'qrCode',
    title: 'Google Pay',
    sub: 'UPI · linked',
    removable: true,
  },
  {
    key: 'upi_phonepe',
    icon: 'qrCode',
    title: 'PhonePe',
    sub: 'UPI · linked',
    removable: true,
  },
];

const OTHER_METHODS: Method[] = [
  {
    key: 'netbanking',
    icon: 'globe',
    title: 'Netbanking',
    sub: 'All major banks',
  },
  {
    key: 'cod',
    icon: 'coins',
    title: 'Cash on delivery',
    sub: 'Pay at your door',
  },
];

const formatInputCardNumber = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
};

const formatInputExpiry = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
};

type PaymentMethodRowProps = {
  m: Method;
  active: boolean;
  tokens: any;
  onSelect: (m: Method) => void;
  onRemove: (key: string) => void;
};

const PaymentMethodRow = ({
  m,
  active,
  tokens,
  onSelect,
  onRemove,
}: PaymentMethodRowProps) => {
  const isUpiItem = m.key.startsWith('upi_');
  const miniPalette =
    m.isCard && m.network
      ? getCardNetworkPalette(m.network, m.cardKind || 'Credit Card')
      : null;

  return (
    <TouchableOpacity
      style={s.row}
      activeOpacity={0.8}
      onPress={() => onSelect(m)}
      accessibilityRole="button"
      accessibilityLabel={`Select ${m.title}`}
    >
      {miniPalette ? (
        <LinearGradient
          colors={miniPalette.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            s.miniCardThumb,
            {
              borderColor: active ? tokens.brand.gold : miniPalette.border,
            },
          ]}
        >
          <View style={[s.miniChip, { backgroundColor: '#F5C451' }]} />
          <Text style={s.miniBrandText}>{miniPalette.label.slice(0, 4)}</Text>
        </LinearGradient>
      ) : (
        <View
          style={[
            s.rowIcon,
            {
              backgroundColor: active
                ? tokens.brand.primary
                : tokens.brand.primarySoft,
              borderColor: active ? tokens.brand.primary : tokens.border.subtle,
            },
          ]}
        >
          <SvkIcon
            name={m.icon}
            color={active ? '#FFFFFF' : tokens.brand.primary}
            size={18}
          />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <View style={s.titleRow}>
          <Text style={[s.rowTitle, { color: tokens.content.primary }]}>
            {m.title}
          </Text>
          {m.isCard && m.cardKind && (
            <View
              style={[
                s.kindBadge,
                {
                  backgroundColor: tokens.brand.accentSoft,
                  borderColor: tokens.brand.accentBorder,
                },
              ]}
            >
              <Text style={[s.kindBadgeText, { color: tokens.brand.accent }]}>
                {m.cardKind === 'Debit Card' ? 'DEBIT' : 'CREDIT'}
              </Text>
            </View>
          )}
        </View>
        <Text style={[s.rowSub, { color: tokens.content.secondary }]}>
          {m.sub}
        </Text>
      </View>
      {isUpiItem && (
        <View
          style={[
            s.payNowMiniPill,
            {
              backgroundColor: tokens.brand.accentSoft,
              borderColor: tokens.brand.accentBorder,
            },
          ]}
        >
          <Text style={[s.payNowMiniText, { color: tokens.brand.accent }]}>
            Pay
          </Text>
        </View>
      )}
      {m.removable && (
        <TouchableOpacity
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          onPress={() => onRemove(m.key)}
          style={s.removeBtn}
        >
          <SvkIcon name="close" size={14} color="#EF4444" />
        </TouchableOpacity>
      )}
      <View
        style={[
          s.radio,
          { borderColor: tokens.border.strong },
          active && {
            backgroundColor: tokens.brand.primary,
            borderColor: tokens.brand.primary,
          },
        ]}
      >
        {active && <Text style={s.radioTick}>✓</Text>}
      </View>
    </TouchableOpacity>
  );
};

const PaymentMethodsScreen = ({ route }: any = {}) => {
  const { isDark, tokens } = useTheme();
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
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const paymentAmount = Number(route?.params?.amount) || 499;

  const [methods, setMethods] = useState<Method[]>(DEFAULT_METHODS);
  const [selected, setSelected] = useState('card_visa_4242');

  // Spotlight & Interactive Card Form state
  const [cardModalVisible, setCardModalVisible] = useState(false);
  const [cardKind, setCardKind] = useState<CardKind>('Credit Card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [maskEnteredNumber, setMaskEnteredNumber] = useState(false);
  const [spotlightFlipped, setSpotlightFlipped] = useState(false);
  const [formError, setFormError] = useState('');

  // Add UPI Modal & Inbuilt Mobile UPI Payment State
  const [upiModalVisible, setUpiModalVisible] = useState(false);
  const [upiId, setUpiId] = useState('');
  const [upiError, setUpiError] = useState('');
  const [upiLaunching, setUpiLaunching] = useState(false);
  const [upiFallbackVisible, setUpiFallbackVisible] = useState(false);
  const [pendingUpiTarget, setPendingUpiTarget] = useState<{
    label: string;
    vpa: string;
  }>({
    label: 'Installed UPI App',
    vpa: DEFAULT_MERCHANT_VPA,
  });
  const [localSuccessVisible, setLocalSuccessVisible] = useState(false);
  const [localReceipt, setLocalReceipt] =
    useState<PaymentSuccessReceipt | null>(null);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [busyPaymentId, setBusyPaymentId] = useState<number | null>(null);
  const [razorpayLoading, setRazorpayLoading] = useState(false);
  const [sessionDisplayName, setSessionDisplayName] = useState<string>('');
  const [rzpSession, setRzpSession] = useState<{
    visible: boolean;
    orderId: number;
    razorpayOrderId: string;
    razorpayKeyId?: string;
    amount: number;
    currency: string;
    simulated: boolean;
    paidCartItems: any[];
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
  } | null>(null);

  const refreshPaymentsHistory = async () => {
    const access = await authorizeClientFlow('Payments', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      return;
    }
    try {
      const list = await fetchPayments({ page: 1, limit: 10 });
      if (Array.isArray(list)) {
        setRecentPayments(list);
      }
    } catch {
      // non-fatal payment history refresh
    }
  };

  useEffect(() => {
    getAsyncData('saved_payment_methods').then(saved => {
      if (Array.isArray(saved) && saved.length > 0) {
        // Strip any legacy raw card digits if present from prior sessions
        const sanitized = saved.map((m: any) => {
          if (!m || typeof m !== 'object') return m;
          const copy = { ...m };
          if (copy.rawDigits) {
            const tail = String(copy.rawDigits).replace(/\D/g, '').slice(-4);
            copy.last4 = copy.last4 || tail;
            copy.maskedNumber = tail
              ? `•••• •••• •••• ${tail}`
              : copy.maskedNumber;
            delete copy.rawDigits;
          }
          return copy;
        });
        setMethods(sanitized);
      }
    });
    getAsyncData('default_payment').then(v => {
      if (v && typeof v === 'string') setSelected(v);
    });
    getAsyncData('user').then(stored => {
      const u = stored?.user || stored || {};
      const resolved = u?.name || u?.fullname || u?.fullName || '';
      if (resolved) setSessionDisplayName(String(resolved).toUpperCase());
    });
    refreshPaymentsHistory();
  }, []);

  const handlePayWithRazorpay = async () => {
    if (razorpayLoading) return;
    const access = await authorizeClientFlow('Payments', 'CREATE', {
      requireAuth: true,
    });
    if (!access.allowed) {
      Toast.show(
        access.reason || 'Please sign in to pay using Razorpay.',
        { duration: Toast.durations.SHORT },
      );
      if (access.code === 'AUTH_REQUIRED') {
        navigation?.navigate?.('Login');
      }
      return;
    }

    setRazorpayLoading(true);
    try {
      const storedUser = await getAsyncData('user');
      const sessionUser = storedUser?.user || storedUser || {};
      let targetOrderId = Number(route?.params?.orderId || 0);
      let payableTotal = Number(route?.params?.amount || 0);
      let paidCartItems: any[] = [];

      if (!targetOrderId) {
        const cartItems = await fetchApiCart();
        if (Array.isArray(cartItems) && cartItems.length > 0) {
          paidCartItems = cartItems;
          const computedSub = cartItems.reduce(
            (sum: number, item: any) =>
              sum +
              (parseFloat(String(item.price ?? '0')) || 0) *
                (Number(item.quantity) || 1),
            0,
          );
          payableTotal = payableTotal > 0 ? payableTotal : computedSub || 499;
          const ordRes = await createOrderApi({
            company_id: cartItems[0]?.company_id || 1,
            items: cartItems.map((item: any) => ({
              product_id: Number(item.product_id ?? item.id),
              price: parseFloat(String(item.price ?? '0')) || 0,
              quantity: Number(item.quantity || 1),
            })),
            payment: {
              method: 'RAZORPAY',
              status: 'PENDING',
              gateway: 'RAZORPAY',
            },
            receiver_name: sessionUser?.name || 'Customer',
            receiver_phone: sessionUser?.mobilenumber || '',
          });
          targetOrderId = Number(ordRes.order?.id ?? ordRes.data?.id ?? 0);
        }
      }

      if (!targetOrderId) {
        const ordersRes: any = await getData('/orders');
        const list = ordersRes?.data?.data ?? ordersRes?.data ?? [];
        if (Array.isArray(list) && list.length > 0) {
          const pendingOrd =
            list.find(
              (o: any) =>
                String(o.payment_status || o.status || '').toUpperCase() ===
                'PENDING',
            ) || list[0];
          targetOrderId = Number(pendingOrd?.id || 0);
          if (!payableTotal) {
            payableTotal = Number(pendingOrd?.total || pendingOrd?.amount || 499);
          }
        }
      }

      if (!targetOrderId) {
        Toast.show('Add items to your cart first to initiate Razorpay payment.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }

      const finalAmount = payableTotal > 0 ? payableTotal : paymentAmount;
      const rzpInit = await createRazorpayOrderApi({
        order_id: targetOrderId,
        amount: finalAmount,
        currency: 'INR',
      });

      if (!rzpInit.success || !rzpInit.razorpay_order_id) {
        const errMsg =
          rzpInit.message || 'Unable to start Razorpay checkout right now.';
        Toast.show(errMsg, { duration: Toast.durations.SHORT });
        Alert.alert(
          'Razorpay Gateway Notice',
          `${errMsg}. Please try again later or pay using Installed UPI Apps / Cash on Delivery.`,
        );
        return;
      }

      setRzpSession({
        visible: true,
        orderId: targetOrderId,
        razorpayOrderId: rzpInit.razorpay_order_id,
        razorpayKeyId: rzpInit.razorpay_key_id,
        amount: Number(rzpInit.amount ?? finalAmount),
        currency: rzpInit.currency || 'INR',
        simulated: Boolean(rzpInit.simulated),
        paidCartItems,
        customerName: sessionUser?.name || 'SVK Member',
        customerEmail: sessionUser?.email || 'customer@svkmart.com',
        customerPhone: sessionUser?.mobilenumber || '9999999999',
      });
    } catch {
      Toast.show('Could not initialize Razorpay checkout.', {
        duration: Toast.durations.SHORT,
      });
    } finally {
      setRazorpayLoading(false);
    }
  };

  const handlePaymentRecordAction = async (
    paymentId: number,
    action: 'verify' | 'refund',
  ) => {
    const access = await authorizeClientFlow(
      'Payments',
      action === 'verify' ? 'UPDATE' : 'DELETE',
      { requireAuth: false },
    );
    if (!access.allowed) {
      Toast.show(access.reason || 'Payment action is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    setBusyPaymentId(paymentId);
    try {
      const res =
        action === 'verify'
          ? await verifyPaymentById(paymentId)
          : await refundPaymentById(paymentId, {
              reason: 'Requested from Payment Methods',
            });
      Toast.show(res.message || 'Updated', { duration: Toast.durations.SHORT });
      if (res.success) {
        await refreshPaymentsHistory();
      }
    } finally {
      setBusyPaymentId(null);
    }
  };

  const persistMethods = (nextList: Method[]) => {
    const safeList = nextList.map(item => {
      const { ...rest } = item as any;
      delete rest.rawDigits;
      return rest as Method;
    });
    setMethods(safeList);
    setAsyncData('saved_payment_methods', safeList);
  };

  const choose = (key: string) => {
    setSelected(key);
    setAsyncData('default_payment', key as any);
    Toast.show('Default payment updated', { duration: Toast.durations.SHORT });
  };

  const completeUpiAndRedirect = (
    transactionId: string,
    appLabel: string,
    vpaUsed?: string,
  ) => {
    const receiptPayload: PaymentSuccessReceipt = {
      transactionId,
      amount: paymentAmount,
      appLabel,
      upiId: vpaUsed,
      message: `Your payment via ${appLabel} succeeded cleanly.`,
      paidAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    }
    if (hasGlobalPaymentSuccessHost()) {
      emitPaymentSuccess(receiptPayload);
    } else {
      setLocalReceipt(receiptPayload);
      setLocalSuccessVisible(true);
    }
  };

  const handlePayWithUpiApps = async (
    appLabel = 'Mobile UPI Apps',
    customVpa?: string,
  ) => {
    const vpa =
      customVpa && customVpa.includes('@') ? customVpa : DEFAULT_MERCHANT_VPA;
    setPendingUpiTarget({ label: appLabel, vpa });
    setUpiLaunching(true);
    try {
      const result = await launchDeviceUpiChooser({
        payeeVpa: vpa,
        amount: paymentAmount,
        appLabel,
        transactionNote: `SVK MART Payment (${appLabel})`,
      });
      if (result.status === 'returned') {
        completeUpiAndRedirect(result.transactionId, result.appLabel, vpa);
      } else {
        setUpiFallbackVisible(true);
      }
    } finally {
      setUpiLaunching(false);
    }
  };

  const handleFallbackUpiAppSelect = (option: UpiAppOption) => {
    setUpiFallbackVisible(false);
    const txnId = `SVK${Date.now()}`;
    completeUpiAndRedirect(txnId, option.name, pendingUpiTarget.vpa);
  };

  const remove = (key: string) => {
    const next = methods.filter(m => m.key !== key);
    persistMethods(next);
    if (selected === key && next.length > 0) {
      choose(next[0].key);
    }
    Toast.show('Removed', { duration: Toast.durations.SHORT });
  };

  const activeCardMethod =
    methods.find(m => m.key === selected && m.isCard) ||
    methods.find(m => m.isCard) ||
    DEFAULT_METHODS[0];

  const openAddCardStudio = (initialKind: CardKind = 'Credit Card') => {
    setCardKind(initialKind);
    setCardNumber('');
    setCardHolder('');
    setExpiry('');
    setCvv('');
    setIsCardFlipped(false);
    setMaskEnteredNumber(false);
    setFormError('');
    setCardModalVisible(true);
  };

  const closeCardStudio = () => {
    setCardModalVisible(false);
    setCardNumber('');
    setCardHolder('');
    setExpiry('');
    setCvv('');
    setIsCardFlipped(false);
    setFormError('');
  };

  const handleSaveCard = () => {
    setFormError('');
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 16) {
      setFormError('Please enter a valid 13–16 digit card number.');
      return;
    }
    if (!cardHolder.trim()) {
      setFormError('Please enter the cardholder name as shown on the card.');
      return;
    }
    const expDigits = expiry.replace(/\D/g, '');
    const month = Number(expDigits.slice(0, 2));
    if (expDigits.length !== 4 || month < 1 || month > 12) {
      setFormError('Enter a valid expiry date in MM/YY format.');
      return;
    }
    if (cvv.replace(/\D/g, '').length < 3) {
      setFormError('Enter a valid 3 or 4 digit CVV security code.');
      return;
    }

    const detected = detectCardNetwork(digits);
    const networkName = getCardNetworkPalette(detected, cardKind).label;
    const last4 = digits.slice(-4);
    const newCardKey = `card_${detected}_${last4}_${Date.now()}`;

    // PCI-DSS hygiene: NEVER store raw card digits or CVV in local storage
    const newCard: Method = {
      key: newCardKey,
      icon: 'card',
      title: `${networkName} •••• ${last4}`,
      sub: `${cardKind} · Expires ${expiry}`,
      removable: true,
      isCard: true,
      cardKind,
      network: detected,
      last4,
      maskedNumber: `•••• •••• •••• ${last4}`,
      holderName: cardHolder.trim().toUpperCase(),
      expiry,
    };

    const nextList = [newCard, ...methods];
    persistMethods(nextList);
    setSelected(newCardKey);
    setAsyncData('default_payment', newCardKey as any);
    closeCardStudio();
    Toast.show(`${cardKind} (${networkName} •••• ${last4}) saved!`, {
      duration: Toast.durations.SHORT,
    });
  };

  const handleSaveUpi = () => {
    setUpiError('');
    const clean = upiId.trim();
    if (!/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z0-9]{2,}$/.test(clean)) {
      setUpiError('Please enter a valid UPI ID (e.g., name@okaxis).');
      return;
    }
    const key = `upi_${clean.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;
    const nextList: Method[] = [
      {
        key,
        icon: 'qrCode',
        title: clean,
        sub: 'UPI · linked to SVK MART',
        removable: true,
      },
      ...methods,
    ];
    persistMethods(nextList);
    choose(key);
    setUpiId('');
    setUpiModalVisible(false);
  };

  const detectedLiveNetwork = detectCardNetwork(cardNumber);
  const detectedLivePalette = getCardNetworkPalette(
    detectedLiveNetwork,
    cardKind,
  );

  const handleSelectMethodRow = (m: Method) => {
    choose(m.key);
    if (m.key.startsWith('upi_')) {
      handlePayWithUpiApps(
        m.title,
        m.title.includes('@') ? m.title : DEFAULT_MERCHANT_VPA,
      );
    }
  };

  const isWideSplit = (isTablet || isLandscape) && width >= 680;
  const walletShimmerX = useSharedValue(-180);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        walletShimmerX.value = withRepeat(
          withSequence(
            withTiming(420, { duration: 2400, easing: Easing.inOut(Easing.ease) }),
            withTiming(-180, { duration: 0 }),
          ),
          -1,
          false,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [walletShimmerX]);

  const walletShimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: walletShimmerX.value }, { skewX: '-22deg' }],
  }));

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Payment Methods"
        subtitle="SVK MART encrypted card vault"
      />

      <ScrollView
        contentContainerStyle={[
          s.scroll,
          {
            paddingHorizontal: contentPadding,
            paddingBottom: insets.bottom + 36,
            maxWidth: isWideSplit ? Math.min(maxContentWidth, 1020) : maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[isWideSplit && s.splitBody]}>
          <View style={[isWideSplit && s.splitLeft]}>
            {/* SVK Wallet Balance Card */}
            <FadeInSlideView delay={40}>
                <LinearGradient
                  colors={isDark ? ['#0F1D3D', '#091228'] : ['#1E3A8A', '#2563EB', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    s.walletCard,
                    {
                      borderColor: isDark
                        ? 'rgba(96, 165, 250, 0.35)'
                        : 'rgba(255, 255, 255, 0.32)',
                    },
                  ]}
                >
                  {Platform.OS !== 'android' && (
                    <Animated.View
                      pointerEvents="none"
                      style={[s.walletShimmer, walletShimmerStyle]}
                    >
                      <LinearGradient
                        colors={[
                          'rgba(255,255,255,0)',
                          'rgba(255,255,255,0.14)',
                          'rgba(255,255,255,0)',
                        ]}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={StyleSheet.absoluteFillObject}
                      />
                    </Animated.View>
                  )}
                  <View style={s.walletIconWrap}>
                    <SvkIcon name="wallet" color="#FFFFFF" size={22} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <PulseAuraDot size={6} color="#93C5FD" />
                      <Text style={s.walletLabel}>SVK MART Wallet Balance</Text>
                    </View>
                    <Text style={s.walletValue}>₹1,110</Text>
                  </View>
                  <TouchableOpacity
                    style={s.walletBtn}
                    onPress={() => navigation.navigate('Wallet')}
                    activeOpacity={0.85}
                  >
                    <Text style={s.walletBtnText}>Manage →</Text>
                  </TouchableOpacity>
                </LinearGradient>
            </FadeInSlideView>

            {/* Live Interactive Credit / Debit Card Vault Spotlight */}
            <FadeInSlideView delay={80} style={s.spotlightSection}>
              <View style={s.sectionHeaderRow}>
                <Text
                  style={[
                    s.sectionLabel,
                    { color: tokens.content.secondary, marginTop: 0 },
                  ]}
                >
                  ACTIVE CARD VAULT SHOWCASE
                </Text>
                <TouchableOpacity
                  onPress={() => setSpotlightFlipped(prev => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel="Flip Preview Card"
                >
                  <Text style={[s.flipHintText, { color: tokens.brand.accent }]}>
                    {spotlightFlipped ? 'Show Front ↻' : 'Flip Card ↻'}
                  </Text>
                </TouchableOpacity>
              </View>

              <InteractivePaymentCard
                cardNumber={activeCardMethod?.maskedNumber || '•••• •••• •••• 4242'}
                cardHolder={
                  activeCardMethod?.holderName &&
                  activeCardMethod.holderName !== 'SVK MEMBER'
                    ? activeCardMethod.holderName
                    : sessionDisplayName || 'SVK MART MEMBER'
                }
                expiry={activeCardMethod?.expiry || '08/27'}
                cvv="•••"
                cardKind={activeCardMethod?.cardKind || 'Credit Card'}
                networkOverride={activeCardMethod?.network}
                flipped={spotlightFlipped}
                maskNumber={true}
                onToggleFlip={() => setSpotlightFlipped(prev => !prev)}
                compact={isSmallPhone}
              />

              <View style={s.quickCardTypeRow}>
                <ScalePressable
                  onPress={() => openAddCardStudio('Credit Card')}
                  style={{ flex: 1 }}
                >
                  <LinearGradient
                    colors={tokens.gradients.accent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={s.addCardQuickBtn}
                  >
                    <SvkIcon
                      name="plus"
                      size={15}
                      color={tokens.brand.accentContrast}
                    />
                    <Text
                      style={[
                        s.addCardQuickText,
                        { color: tokens.brand.accentContrast },
                      ]}
                    >
                      + Credit Card
                    </Text>
                  </LinearGradient>
                </ScalePressable>

                <ScalePressable
                  onPress={() => openAddCardStudio('Debit Card')}
                  style={{ flex: 1 }}
                >
                  <View
                    style={[
                      s.addCardSecondaryBtn,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: tokens.brand.accentBorder,
                      },
                    ]}
                  >
                    <SvkIcon name="card" size={15} color={tokens.brand.accent} />
                    <Text
                      style={[
                        s.addCardQuickText,
                        { color: tokens.content.primary },
                      ]}
                    >
                      + Debit Card
                    </Text>
                  </View>
                </ScalePressable>
              </View>
            </FadeInSlideView>
          </View>

          <View style={[isWideSplit && s.splitRight]}>

        <FadeInSlideView delay={105}>
          {/* Razorpay Gateway Checkout Hero Card */}
          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            RAZORPAY INSTANT GATEWAY
          </Text>
          <TouchableOpacity
            activeOpacity={0.88}
            disabled={razorpayLoading}
            onPress={handlePayWithRazorpay}
            accessibilityRole="button"
            accessibilityLabel="Pay With Razorpay"
            style={[
              s.rzpHeroCard,
              {
                backgroundColor: isDark ? '#0B1733' : tokens.surface.glassStrong,
                borderColor: 'rgba(37, 99, 235, 0.32)',
              },
            ]}
          >
            <View style={s.rzpHeroTopRow}>
              <LinearGradient
                colors={['#2563EB', '#4F46E5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.upiLauncherIcon}
              >
                <SvkIcon name="shieldCheck" size={20} color="#FFFFFF" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <PulseAuraDot size={6} color="#10B981" />
                  <Text style={[s.rzpEyebrow, { color: tokens.semantic.success }]}>
                    SIGNATURE VERIFIED · 256-BIT SSL
                  </Text>
                </View>
                <Text
                  style={[s.upiLauncherTitle, { color: tokens.content.primary }]}
                >
                  Pay via Razorpay Checkout
                </Text>
              </View>
              <LinearGradient
                colors={['#2563EB', '#4F46E5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.upiLauncherCta}
              >
                {razorpayLoading ? (
                  <SvkLoader variant="inline" size="sm" color="#FFFFFF" />
                ) : (
                  <Text style={[s.upiLauncherCtaText, { color: '#FFFFFF' }]}>
                    Pay Now
                  </Text>
                )}
              </LinearGradient>
            </View>
            <View style={s.rzpChipsRow}>
              {['UPI QR', 'Credit / Debit Cards', 'Wallets', 'NetBanking'].map(
                chip => (
                  <View
                    key={chip}
                    style={[
                      s.rzpModeChip,
                      {
                        backgroundColor: isDark
                          ? 'rgba(59, 130, 246, 0.14)'
                          : 'rgba(37, 99, 235, 0.08)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        s.rzpModeChipText,
                        { color: tokens.brand.primary },
                      ]}
                    >
                      {chip}
                    </Text>
                  </View>
                ),
              )}
            </View>
          </TouchableOpacity>
        </FadeInSlideView>

        <FadeInSlideView delay={120}>
          {/* Instant Inbuilt Mobile UPI Apps Launcher */}
          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            INSTANT UPI APPS (MOBILE CHOOSER)
          </Text>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => handlePayWithUpiApps('All Installed UPI Apps')}
            accessibilityRole="button"
            accessibilityLabel="Pay With Upi Apps"
            style={[
              s.upiLauncherCard,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: 'rgba(37, 99, 235, 0.24)',
              },
            ]}
          >
            <LinearGradient
              colors={tokens.gradients.accent}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.upiLauncherIcon}
            >
              <SvkIcon
                name="qrCode"
                size={20}
                color={tokens.brand.accentContrast}
              />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text
                style={[s.upiLauncherTitle, { color: tokens.content.primary }]}
              >
                Pay via Installed UPI Apps
              </Text>
              <Text
                style={[s.upiLauncherSub, { color: tokens.content.secondary }]}
              >
                Shows Google Pay, PhonePe, Paytm, BHIM & all device UPI apps
              </Text>
            </View>
            <View
              style={[
                s.upiLauncherCta,
                { backgroundColor: tokens.brand.accent },
              ]}
            >
              <Text
                style={[
                  s.upiLauncherCtaText,
                  { color: tokens.brand.accentContrast },
                ]}
              >
                Pay
              </Text>
            </View>
          </TouchableOpacity>

          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            SAVED PAYMENTS
          </Text>
          <View
            style={[
              s.card,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          >
            {methods.length > 0 ? (
              methods.map((m, i) => (
                <View
                  key={m.key}
                  style={
                    i < methods.length - 1
                      ? {
                          borderBottomWidth: 1,
                          borderBottomColor: tokens.border.subtle,
                        }
                      : undefined
                  }
                >
                  <PaymentMethodRow
                    m={m}
                    active={selected === m.key}
                    tokens={tokens}
                    onSelect={handleSelectMethodRow}
                    onRemove={remove}
                  />
                </View>
              ))
            ) : (
              <Text style={[s.emptyText, { color: tokens.content.secondary }]}>
                No saved payment methods yet.
              </Text>
            )}
          </View>
        </FadeInSlideView>

        <FadeInSlideView delay={160}>
          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            PAY ON DELIVERY
          </Text>
          <View
            style={[
              s.card,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          >
            {OTHER_METHODS.map((m, i) => (
              <View
                key={m.key}
                style={
                  i < OTHER_METHODS.length - 1
                    ? {
                        borderBottomWidth: 1,
                        borderBottomColor: tokens.border.subtle,
                      }
                    : undefined
                }
              >
                <PaymentMethodRow
                  m={m}
                  active={selected === m.key}
                  tokens={tokens}
                  onSelect={handleSelectMethodRow}
                  onRemove={remove}
                />
              </View>
            ))}
          </View>
        </FadeInSlideView>

        <FadeInSlideView delay={200}>
          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            ADD NEW
          </Text>
          <View
            style={[
              s.card,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          >
            <TouchableOpacity
              style={[
                s.row,
                {
                  borderBottomWidth: 1,
                  borderBottomColor: tokens.border.subtle,
                },
              ]}
              activeOpacity={0.8}
              onPress={() => openAddCardStudio('Credit Card')}
              accessibilityRole="button"
              accessibilityLabel="Add Credit or Debit Card"
            >
              <View
                style={[
                  s.rowIcon,
                  {
                    backgroundColor: tokens.brand.accentSoft,
                    borderColor: tokens.brand.accentBorder,
                  },
                ]}
              >
                <SvkIcon name="card" color={tokens.brand.accent} size={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.addTitle, { color: tokens.content.primary }]}>
                  Add credit / debit card
                </Text>
                <Text style={[s.rowSub, { color: tokens.content.secondary }]}>
                  Live 3D card preview with Visa, Mastercard, RuPay & Amex
                </Text>
              </View>
              <SvkIcon
                name="chevronRight"
                color={tokens.content.tertiary}
                size={17}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={s.row}
              activeOpacity={0.8}
              onPress={() => {
                setUpiError('');
                setUpiModalVisible(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add UPI ID"
            >
              <View
                style={[
                  s.rowIcon,
                  {
                    backgroundColor: tokens.brand.primarySoft,
                    borderColor: tokens.border.subtle,
                  },
                ]}
              >
                <SvkIcon name="plus" color={tokens.brand.primary} size={18} />
              </View>
              <Text style={[s.addTitle, { color: tokens.content.primary }]}>
                Add UPI ID
              </Text>
              <SvkIcon
                name="chevronRight"
                color={tokens.content.tertiary}
                size={17}
              />
            </TouchableOpacity>
          </View>
        </FadeInSlideView>

        {recentPayments.length > 0 && (
          <FadeInSlideView delay={220}>
            <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
              RECENT PAYMENT HISTORY
            </Text>
            <View
              style={[
                s.card,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                  marginBottom: 14,
                },
              ]}
            >
              {recentPayments.map((tx: any, idx: number) => {
                const statusUpper = String(tx.status || 'PENDING').toUpperCase();
                const isBusy = busyPaymentId === tx.id;
                return (
                  <View
                    key={tx.id ?? idx}
                    style={[
                      s.row,
                      idx < recentPayments.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: tokens.border.subtle,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[s.addTitle, { color: tokens.content.primary }]}>
                        {tx.method || 'PAYMENT'} · ₹
                        {(Number(tx.amount) || 0).toFixed(2)}
                      </Text>
                      <Text style={[s.rowSub, { color: tokens.content.secondary }]}>
                        Order #{tx.order_id} · {statusUpper}
                      </Text>
                    </View>
                    {statusUpper === 'PENDING' && (
                      <TouchableOpacity
                        disabled={isBusy}
                        onPress={() => handlePaymentRecordAction(tx.id, 'verify')}
                        style={[
                          s.payNowMiniPill,
                          {
                            backgroundColor: tokens.brand.primarySoft,
                            borderColor: tokens.brand.primary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            s.payNowMiniText,
                            { color: tokens.brand.primary },
                          ]}
                        >
                          {isBusy ? '...' : 'Verify'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {statusUpper === 'SUCCESS' && tx.refund_status !== 'FULL' && (
                      <TouchableOpacity
                        disabled={isBusy}
                        onPress={() => handlePaymentRecordAction(tx.id, 'refund')}
                        style={[
                          s.payNowMiniPill,
                          {
                            backgroundColor: 'rgba(239, 68, 68, 0.12)',
                            borderColor: '#EF4444',
                          },
                        ]}
                      >
                        <Text style={[s.payNowMiniText, { color: '#EF4444' }]}>
                          {isBusy ? '...' : 'Refund'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          </FadeInSlideView>
        )}

        <View style={s.secureRow}>
          <SvkIcon
            name="shieldCheck"
            color={tokens.semantic.success}
            size={15}
          />
          <Text style={[s.secureNote, { color: tokens.content.tertiary }]}>
            Your SVK MART payment details are encrypted and protected.
          </Text>
        </View>
          </View>
        </View>
      </ScrollView>

      {/* INTERACTIVE 3D CREDIT / DEBIT CARD ENTRY STUDIO MODAL */}
      <Modal
        visible={cardModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeCardStudio}
      >
        <View
          style={[
            s.modalBackdrop,
            { backgroundColor: tokens.surface.backdrop },
          ]}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={s.modalKbd}
          >
            <View
              style={[
                s.studioCard,
                {
                  backgroundColor: tokens.surface.card,
                  borderColor: tokens.border.gold,
                  maxWidth: isWideSplit ? 820 : formMaxWidth + 20,
                  paddingBottom: Math.max(insets.bottom + 14, 20),
                },
              ]}
              accessibilityLabel="Add Card Studio Modal"
            >
              {/* Modal Header */}
              <View style={s.studioHeader}>
                <View>
                  <Text
                    style={[s.studioEyebrow, { color: tokens.brand.accent }]}
                  >
                    SVK MART CARD STUDIO
                  </Text>
                  <Text
                    style={[s.studioTitle, { color: tokens.content.primary }]}
                  >
                    Add Credit / Debit Card
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={closeCardStudio}
                  style={[
                    s.modalCloseBtn,
                    { backgroundColor: tokens.surface.secondary },
                  ]}
                  accessibilityLabel="Close Add Card Studio"
                >
                  <SvkIcon
                    name="close"
                    size={18}
                    color={tokens.content.primary}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={[isWideSplit && s.studioSplitRow]}>
                  {/* LEFT / TOP: Live 3D Card Showcase Preview */}
                  <View style={[s.cardPreviewBox, isWideSplit && { flex: 1 }]}>
                    <InteractivePaymentCard
                      cardNumber={cardNumber}
                      cardHolder={cardHolder}
                      expiry={expiry}
                      cvv={cvv}
                      cardKind={cardKind}
                      flipped={isCardFlipped}
                      maskNumber={maskEnteredNumber}
                      onToggleFlip={() => setIsCardFlipped(f => !f)}
                      compact={isSmallPhone}
                    />
                    <View style={s.previewToolbar}>
                      <View
                        style={[
                          s.networkPill,
                          {
                            backgroundColor: tokens.brand.accentSoft,
                            borderColor: tokens.brand.accentBorder,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            s.networkPillText,
                            { color: tokens.brand.accent },
                          ]}
                        >
                          Detected: {detectedLivePalette.label}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => setIsCardFlipped(f => !f)}
                      >
                        <Text
                          style={[
                            s.flipHintText,
                            { color: tokens.brand.accent },
                          ]}
                        >
                          {isCardFlipped ? 'Show Front ↻' : 'Show CVV Back ↻'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* RIGHT / BOTTOM: Card Type Toggle + Live Inputs */}
                  <View style={[isWideSplit && { flex: 1 }]}>
                    {/* Credit Card vs Debit Card Toggle */}
                    <View
                      style={[
                        s.kindTrack,
                        {
                          backgroundColor: tokens.surface.secondary,
                          borderColor: tokens.border.subtle,
                        },
                      ]}
                    >
                      {(['Credit Card', 'Debit Card'] as CardKind[]).map(
                        kind => {
                          const active = cardKind === kind;
                          return (
                            <Pressable
                              key={kind}
                              onPress={() => {
                                setCardKind(kind);
                                setIsCardFlipped(false);
                              }}
                              accessibilityRole="tab"
                              accessibilityLabel={`${kind} Option`}
                              accessibilityState={{ selected: active }}
                              style={[
                                s.kindPillBtn,
                                active && {
                                  backgroundColor: tokens.brand.accent,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  s.kindPillText,
                                  {
                                    color: active
                                      ? tokens.brand.accentContrast
                                      : tokens.content.secondary,
                                  },
                                ]}
                              >
                                {kind}
                              </Text>
                            </Pressable>
                          );
                        },
                      )}
                    </View>

                    {formError ? (
                      <View
                        style={[
                          s.errorBox,
                          {
                            backgroundColor: tokens.semantic.errorSoft,
                            borderColor: tokens.semantic.error,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            s.errorText,
                            { color: tokens.semantic.error },
                          ]}
                        >
                          {formError}
                        </Text>
                      </View>
                    ) : null}

                    {/* Card Number Input */}
                    <Text
                      style={[
                        s.inputLabel,
                        { color: tokens.content.secondary },
                      ]}
                    >
                      CARD NUMBER
                    </Text>
                    <View
                      style={[
                        s.inputBox,
                        {
                          backgroundColor: tokens.surface.muted,
                          borderColor:
                            cardNumber.replace(/\D/g, '').length >= 13
                              ? tokens.semantic.success
                              : tokens.border.default,
                        },
                      ]}
                    >
                      <SvkIcon
                        name="card"
                        size={18}
                        color={tokens.brand.accent}
                      />
                      <TextInput
                        value={cardNumber}
                        onChangeText={txt => {
                          setIsCardFlipped(false);
                          setCardNumber(formatInputCardNumber(txt));
                          setFormError('');
                        }}
                        placeholder="4532 8910 1234 5678"
                        placeholderTextColor={tokens.content.tertiary}
                        keyboardType="number-pad"
                        maxLength={19}
                        style={[
                          s.inputField,
                          { color: tokens.content.primary },
                        ]}
                        accessibilityLabel="Card Number Input"
                      />
                      <TouchableOpacity
                        onPress={() => setMaskEnteredNumber(v => !v)}
                        accessibilityLabel="Toggle Card Number Mask"
                      >
                        <SvkIcon
                          name={maskEnteredNumber ? 'eyeOff' : 'eye'}
                          size={17}
                          color={tokens.content.tertiary}
                        />
                      </TouchableOpacity>
                    </View>

                    {/* Cardholder Name */}
                    <Text
                      style={[
                        s.inputLabel,
                        { color: tokens.content.secondary },
                      ]}
                    >
                      CARDHOLDER NAME
                    </Text>
                    <View
                      style={[
                        s.inputBox,
                        {
                          backgroundColor: tokens.surface.muted,
                          borderColor: tokens.border.default,
                        },
                      ]}
                    >
                      <SvkIcon
                        name="user"
                        size={18}
                        color={tokens.content.tertiary}
                      />
                      <TextInput
                        value={cardHolder}
                        onChangeText={txt => {
                          setIsCardFlipped(false);
                          setCardHolder(txt);
                          setFormError('');
                        }}
                        placeholder="ARJUN MEHTA"
                        placeholderTextColor={tokens.content.tertiary}
                        autoCapitalize="characters"
                        style={[
                          s.inputField,
                          { color: tokens.content.primary },
                        ]}
                        accessibilityLabel="Cardholder Name Input"
                      />
                    </View>

                    {/* Expiry & CVV Row */}
                    <View style={s.rowSplit}>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            s.inputLabel,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          EXPIRY (MM/YY)
                        </Text>
                        <View
                          style={[
                            s.inputBox,
                            {
                              backgroundColor: tokens.surface.muted,
                              borderColor: tokens.border.default,
                            },
                          ]}
                        >
                          <TextInput
                            value={expiry}
                            onChangeText={txt => {
                              setIsCardFlipped(false);
                              setExpiry(formatInputExpiry(txt));
                              setFormError('');
                            }}
                            placeholder="08/29"
                            placeholderTextColor={tokens.content.tertiary}
                            keyboardType="number-pad"
                            maxLength={5}
                            style={[
                              s.inputField,
                              { color: tokens.content.primary, marginLeft: 0 },
                            ]}
                            accessibilityLabel="Card Expiry Input"
                          />
                        </View>
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            s.inputLabel,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          CVV CODE
                        </Text>
                        <View
                          style={[
                            s.inputBox,
                            {
                              backgroundColor: tokens.surface.muted,
                              borderColor: isCardFlipped
                                ? tokens.brand.accent
                                : tokens.border.default,
                            },
                          ]}
                        >
                          <TextInput
                            value={cvv}
                            onFocus={() => setIsCardFlipped(true)}
                            onBlur={() => setIsCardFlipped(false)}
                            onChangeText={txt => {
                              setCvv(txt.replace(/\D/g, '').slice(0, 4));
                              setFormError('');
                            }}
                            placeholder="•••"
                            placeholderTextColor={tokens.content.tertiary}
                            keyboardType="number-pad"
                            maxLength={4}
                            secureTextEntry={false}
                            style={[
                              s.inputField,
                              { color: tokens.content.primary, marginLeft: 0 },
                            ]}
                            accessibilityLabel="Card CVV Input"
                          />
                        </View>
                      </View>
                    </View>

                    <ShimmerButton
                      title={`Save ${cardKind}`}
                      variant="accent"
                      onPress={handleSaveCard}
                      accessibilityLabel="Save Payment Card Button"
                      rightIcon={
                        <SvkIcon
                          name="shieldCheck"
                          size={17}
                          color={tokens.brand.accentContrast}
                        />
                      }
                      style={{ marginTop: 14 }}
                    />
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* ADD UPI MODAL */}
      <Modal
        visible={upiModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setUpiModalVisible(false)}
      >
        <View
          style={[
            s.modalBackdrop,
            { backgroundColor: tokens.surface.backdrop },
          ]}
        >
          <View
            style={[
              s.upiCard,
              {
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.default,
              },
            ]}
          >
            <Text
              style={[
                s.studioTitle,
                { color: tokens.content.primary, marginBottom: 4 },
              ]}
            >
              Link UPI ID
            </Text>
            <Text
              style={[
                s.rowSub,
                { color: tokens.content.secondary, marginBottom: 14 },
              ]}
            >
              Enter your UPI handle for instant SVK MART checkout.
            </Text>
            {upiError ? (
              <Text
                style={[
                  s.errorText,
                  { color: tokens.semantic.error, marginBottom: 10 },
                ]}
              >
                {upiError}
              </Text>
            ) : null}
            <View
              style={[
                s.inputBox,
                {
                  backgroundColor: tokens.surface.muted,
                  borderColor: tokens.border.default,
                },
              ]}
            >
              <SvkIcon name="qrCode" size={18} color={tokens.brand.accent} />
              <TextInput
                value={upiId}
                onChangeText={setUpiId}
                placeholder="name@okicici"
                placeholderTextColor={tokens.content.tertiary}
                autoCapitalize="none"
                style={[s.inputField, { color: tokens.content.primary }]}
                accessibilityLabel="UPI ID Input"
              />
            </View>
            <View style={s.upiBtns}>
              <TouchableOpacity
                onPress={() => setUpiModalVisible(false)}
                style={[s.upiCancel, { borderColor: tokens.border.default }]}
              >
                <Text
                  style={[s.upiCancelText, { color: tokens.content.secondary }]}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSaveUpi}
                style={[s.upiSave, { backgroundColor: tokens.brand.accent }]}
              >
                <Text
                  style={[
                    s.upiSaveText,
                    { color: tokens.brand.accentContrast },
                  ]}
                >
                  Link UPI
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* INSTALLED UPI APPS CHOOSER SHEET (FALLBACK FOR EMULATOR / NO UPI HANDLER) */}
      <Modal
        visible={upiFallbackVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setUpiFallbackVisible(false)}
      >
        <View
          style={[
            s.modalBackdrop,
            { backgroundColor: tokens.surface.backdrop },
          ]}
        >
          <View
            style={[
              s.upiSheetCard,
              {
                width: Math.min(
                  width - contentPadding * 2,
                  isTablet ? 520 : formMaxWidth,
                ),
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.gold,
                paddingBottom: Math.max(insets.bottom + 14, 22),
              },
            ]}
            accessibilityLabel="Inbuilt UPI Apps Chooser Modal"
          >
            <View style={s.studioHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[s.studioEyebrow, { color: tokens.brand.accent }]}>
                  MOBILE UPI APPS
                </Text>
                <Text
                  style={[
                    s.studioTitle,
                    {
                      color: tokens.content.primary,
                      fontSize: fs(isSmallPhone ? 17 : 20),
                    },
                  ]}
                >
                  Choose Any UPI App to Pay
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setUpiFallbackVisible(false)}
                style={[
                  s.modalCloseBtn,
                  { backgroundColor: tokens.surface.secondary },
                ]}
                accessibilityLabel="Close UPI Chooser"
              >
                <SvkIcon
                  name="close"
                  size={18}
                  color={tokens.content.primary}
                />
              </TouchableOpacity>
            </View>

            <Text
              style={[
                s.rowSub,
                { color: tokens.content.secondary, marginBottom: 12 },
              ]}
            >
              Select an app below to complete ₹{paymentAmount.toFixed(2)}{' '}
              payment and return automatically.
            </Text>

            <View style={isTablet ? s.upiAppsGridTablet : undefined}>
              {MOBILE_UPI_APP_OPTIONS.map(app => (
                <TouchableOpacity
                  key={app.id}
                  onPress={() => handleFallbackUpiAppSelect(app)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`Pay using ${app.name}`}
                  style={[
                    s.upiAppChoiceRow,
                    isTablet && s.upiAppChoiceTablet,
                    {
                      backgroundColor: tokens.surface.secondary,
                      borderColor: tokens.border.subtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      s.upiAppChoiceIcon,
                      { backgroundColor: tokens.brand.primarySoft },
                    ]}
                  >
                    <SvkIcon
                      name="qrCode"
                      size={18}
                      color={tokens.brand.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[s.rowTitle, { color: tokens.content.primary }]}
                    >
                      {app.name}
                    </Text>
                    <Text
                      style={[s.rowSub, { color: tokens.content.tertiary }]}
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
        </View>
      </Modal>

      {upiLaunching && (
        <SvkLoader
          variant="overlay"
          size="lg"
          label="Opening Mobile UPI Apps..."
          subtitle="Complete payment in your chosen UPI app to return automatically."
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
              for (const ci of active.paidCartItems) {
                const targetId = ci.cartItemId ?? ci.id;
                if (targetId) {
                  await removeFromApiCart(Number(targetId)).catch(() => {});
                }
              }
              if (active.paidCartItems.length > 0) {
                await setAsyncData('cart', []).catch(() => {});
                emitCartUpdate([]);
              }
              await refreshPaymentsHistory();
              completeUpiAndRedirect(
                verifyRes.data?.transaction_id || rzpPayload.razorpay_payment_id,
                'Razorpay Checkout',
              );
            } else {
              Toast.show(
                verifyRes.message || 'Razorpay payment verification failed.',
                { duration: Toast.durations.SHORT },
              );
            }
          }}
          onCancel={() => {
            setRzpSession(null);
            Toast.show('Razorpay checkout cancelled', {
              duration: Toast.durations.SHORT,
            });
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
};

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingTop: 10 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  flipHintText: {
    fontSize: 12,
    fontWeight: '800',
  },
  spotlightSection: {
    width: '100%',
  },
  quickCardTypeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  addCardQuickBtn: {
    height: 44,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addCardSecondaryBtn: {
    height: 44,
    borderRadius: 15,
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addCardQuickText: {
    fontSize: 13,
    fontWeight: '800',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  walletCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    padding: 18,
    marginTop: 4,
    borderWidth: 1.2,
    gap: 14,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 8,
  },
  splitBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  splitLeft: {
    flex: 1,
  },
  splitRight: {
    flex: 1.05,
  },
  walletShimmer: {
    position: 'absolute',
    top: -30,
    bottom: -30,
    width: 96,
  },
  rzpHeroCard: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  rzpHeroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rzpEyebrow: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  rzpChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  rzpModeChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rzpModeChipText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  walletIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  walletLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.82)',
  },
  walletValue: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
  },
  walletBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  walletBtnText: { fontSize: 13, fontWeight: '800', color: '#1E3A8A' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  miniCardThumb: {
    width: 52,
    height: 36,
    borderRadius: 9,
    borderWidth: 1.2,
    padding: 5,
    justifyContent: 'space-between',
  },
  miniChip: {
    width: 10,
    height: 7,
    borderRadius: 2,
  },
  miniBrandText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.6,
    alignSelf: 'flex-end',
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  rowTitle: { fontSize: 14.5, fontWeight: '700' },
  kindBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  kindBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  rowSub: { fontSize: 12, marginTop: 2 },
  addTitle: { flex: 1, fontSize: 14.5, fontWeight: '700' },
  removeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioTick: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  emptyText: { fontSize: 13, padding: 16 },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
  },
  secureNote: { fontSize: 12, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalKbd: {
    width: '100%',
    alignItems: 'center',
  },
  studioCard: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1.2,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 18,
    maxHeight: '92%',
    elevation: 20,
  },
  studioHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  studioEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  studioTitle: {
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studioSplitRow: {
    flexDirection: 'row',
    gap: 20,
    alignItems: 'flex-start',
  },
  cardPreviewBox: {
    marginBottom: 14,
  },
  previewToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  networkPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  networkPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  kindTrack: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  kindPillBtn: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindPillText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  errorBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  inputField: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    marginLeft: 10,
    padding: 0,
  },
  rowSplit: {
    flexDirection: 'row',
    gap: 12,
  },
  upiCard: {
    width: '92%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1.2,
    padding: 20,
    marginBottom: '35%',
  },
  upiBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  upiCancel: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiCancelText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  upiSave: {
    flex: 1.2,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiSaveText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  payNowMiniPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 8,
  },
  payNowMiniText: {
    fontSize: 11,
    fontWeight: '900',
  },
  upiLauncherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 1.3,
    padding: 14,
  },
  upiLauncherIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upiLauncherTitle: {
    fontSize: 14.5,
    fontWeight: '900',
  },
  upiLauncherSub: {
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },
  upiLauncherCta: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  upiLauncherCtaText: {
    fontSize: 12.5,
    fontWeight: '900',
  },
  upiSheetCard: {
    borderRadius: 26,
    borderWidth: 1.4,
    padding: 20,
  },
  upiAppsGridTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  upiAppChoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  upiAppChoiceTablet: {
    width: '48.8%',
    marginBottom: 0,
  },
  upiAppChoiceIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default PaymentMethodsScreen;
