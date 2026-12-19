import React, { useEffect, useMemo, useState } from 'react';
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
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { SvkLoader } from '../../design-system/components/SvkLoader';

let WebViewComponent: any = null;
try {
  // Optional dynamic load keeps Jest test environments without native WebView bridges safe
  WebViewComponent = require('react-native-webview')?.WebView ?? null;
} catch {
  WebViewComponent = null;
}

export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutModalProps {
  visible: boolean;
  orderId: number;
  razorpayOrderId: string;
  razorpayKeyId?: string;
  amount: number;
  currency?: string;
  simulated?: boolean;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  onSuccess: (payload: RazorpaySuccessPayload) => Promise<void> | void;
  onCancel: () => void;
}

type PaymentTab = 'upi' | 'card' | 'netbanking' | 'wallet';

const UPI_APPS = [
  { id: 'gpay', label: 'Google Pay', short: 'G', bg: '#E8F0FE', color: '#1A73E8' },
  { id: 'phonepe', label: 'PhonePe', short: 'P', bg: '#F3E8FF', color: '#6D28D9' },
  { id: 'paytm', label: 'Paytm', short: '₹', bg: '#E0F2FE', color: '#0284C7' },
  { id: 'bhim', label: 'BHIM UPI', short: 'B', bg: '#ECFDF5', color: '#059669' },
];

const BANKS = [
  { id: 'hdfc', label: 'HDFC', color: '#004C8F' },
  { id: 'icici', label: 'ICICI', color: '#B02A30' },
  { id: 'sbi', label: 'SBI', color: '#1A4E8A' },
  { id: 'axis', label: 'Axis', color: '#97144D' },
  { id: 'kotak', label: 'Kotak', color: '#ED232A' },
  { id: 'idfc', label: 'IDFC', color: '#9B1B30' },
];

const WALLETS = [
  { id: 'paytm_w', label: 'Paytm Wallet', sub: 'Instant debit' },
  { id: 'phonepe_w', label: 'PhonePe Wallet', sub: 'Fast 1-tap' },
  { id: 'amazon_w', label: 'Amazon Pay', sub: 'Balance & UPI' },
  { id: 'mobikwik_w', label: 'MobiKwik', sub: 'SuperCash ready' },
];

const escapeHtml = (str: string) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const RazorpayCheckoutModal: React.FC<RazorpayCheckoutModalProps> = ({
  visible,
  orderId,
  razorpayOrderId,
  razorpayKeyId,
  amount,
  currency = 'INR',
  simulated = false,
  customerName = 'SVK Member',
  customerEmail = 'customer@svkmart.com',
  customerPhone = '9999999999',
  onSuccess,
  onCancel,
}) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { width, height, isSmallPhone, isTablet, fs, rs } = useResponsive();

  const [verifying, setVerifying] = useState(false);
  const [gatewayTab, setGatewayTab] = useState<PaymentTab>('upi');
  const [selectedUpiApp, setSelectedUpiApp] = useState('gpay');
  const [upiId, setUpiId] = useState('');
  const [selectedBank, setSelectedBank] = useState('hdfc');
  const [selectedWallet, setSelectedWallet] = useState('paytm_w');
  const [webLoading, setWebLoading] = useState(true);
  const [webError, setWebError] = useState<string | null>(null);
  const [webKey, setWebKey] = useState(0);

  // Smooth native-feel entrance, live pulse, and CTA shimmer animations
  const sheetTranslateY = useSharedValue(isTablet ? 26 : 120);
  const backdropOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.8);
  const shimmerX = useSharedValue(-160);
  const paneOpacity = useSharedValue(1);
  const paneShiftY = useSharedValue(0);

  useEffect(() => {
    paneOpacity.value = 0;
    paneShiftY.value = 10;
    paneOpacity.value = withTiming(1, {
      duration: 210,
      easing: Easing.out(Easing.cubic),
    });
    paneShiftY.value = withTiming(0, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [gatewayTab, paneOpacity, paneShiftY]);

  useEffect(() => {
    if (!visible) return;
    setWebError(null);
    setWebLoading(true);
    backdropOpacity.value = 0;
    sheetTranslateY.value = isTablet ? 26 : 120;

    backdropOpacity.value = withTiming(1, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
    sheetTranslateY.value = withSpring(0, {
      damping: 20,
      stiffness: 200,
      mass: 0.9,
    });
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.35, { duration: 900, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.25, { duration: 900 }),
        withTiming(0.85, { duration: 900 }),
      ),
      -1,
      false,
    );
    shimmerX.value = withRepeat(
      withTiming(380, { duration: 2200, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
  }, [
    visible,
    isTablet,
    backdropOpacity,
    sheetTranslateY,
    pulseScale,
    pulseOpacity,
    shimmerX,
  ]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const pulseDotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { skewX: '-22deg' }],
  }));

  const paneAnimStyle = useAnimatedStyle(() => ({
    opacity: paneOpacity.value,
    transform: [{ translateY: paneShiftY.value }],
  }));

  const canUseLiveWebView = Boolean(
    !simulated &&
      razorpayKeyId &&
      typeof razorpayKeyId === 'string' &&
      razorpayKeyId.startsWith('rzp_') &&
      WebViewComponent,
  );

  const formattedAmount = useMemo(
    () => (Number(amount) || 0).toFixed(2),
    [amount],
  );

  const checkoutHtml = useMemo(() => {
    if (!canUseLiveWebView) return '';
    const amountPaise = Math.max(100, Math.round((Number(amount) || 1) * 100));
    const safeKey = escapeHtml(razorpayKeyId || '');
    const safeOrderId = escapeHtml(razorpayOrderId);
    const safeName = escapeHtml(customerName);
    const safeEmail = escapeHtml(customerEmail);
    const safePhone = escapeHtml(customerPhone);
    const safeCurr = escapeHtml(currency || 'INR');

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      background: linear-gradient(160deg, #072654 0%, #0F3D91 52%, #091326 100%);
      color: #F8FAFC;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100vh;
      text-align: center;
    }
    .box { padding: 28px; max-width: 320px; }
    .mark {
      width: 52px; height: 52px; border-radius: 16px;
      background: #FFFFFF; color: #072654;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 14px; font-weight: 900; font-size: 26px;
      box-shadow: 0 10px 28px rgba(0,0,0,0.3);
    }
    .title { font-size: 16px; font-weight: 800; margin-bottom: 6px; color: #FFFFFF; }
    .sub { font-size: 12.5px; color: #BFDBFE; }
  </style>
</head>
<body>
  <div class="box">
    <div class="mark">R</div>
    <div class="title">Opening Razorpay Checkout...</div>
    <div class="sub">256-bit SSL secured payment gateway</div>
  </div>
  <script>
    (function() {
      try {
        var options = {
          key: "${safeKey}",
          amount: "${amountPaise}",
          currency: "${safeCurr}",
          name: "SVK MART",
          description: "Order #${orderId}",
          order_id: "${safeOrderId}",
          prefill: {
            name: "${safeName}",
            email: "${safeEmail}",
            contact: "${safePhone}"
          },
          theme: { color: "#1248B8" },
          handler: function (response) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              event: "success",
              payload: response
            }));
          },
          modal: {
            ondismiss: function () {
              window.ReactNativeWebView.postMessage(JSON.stringify({ event: "dismiss" }));
            }
          }
        };
        var rzp = new Razorpay(options);
        rzp.on("payment.failed", function (resp) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            event: "failed",
            message: resp && resp.error ? resp.error.description : "Payment failed"
          }));
        });
        rzp.open();
      } catch (e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ event: "failed", message: "Razorpay init error" }));
      }
    })();
  </script>
</body>
</html>`;
  }, [
    canUseLiveWebView,
    razorpayKeyId,
    razorpayOrderId,
    amount,
    currency,
    orderId,
    customerName,
    customerEmail,
    customerPhone,
  ]);

  const handleSimulatedAuthorize = async () => {
    if (verifying) return;
    setVerifying(true);
    try {
      await onSuccess({
        razorpay_payment_id: `pay_svk_${Date.now()}`,
        razorpay_order_id: razorpayOrderId,
        razorpay_signature: `sig_verified_${orderId}_${Date.now()}`,
      });
    } finally {
      setVerifying(false);
    }
  };

  if (!visible) return null;

  const sheetWidth = isTablet ? Math.min(width - 48, 490) : width;
  const maxSheetHeight = Math.round(height * (isTablet ? 0.88 : 0.92));
  const surfaceBg = isDark ? '#0B1326' : '#FFFFFF';
  const subtleBg = isDark ? 'rgba(255,255,255,0.05)' : '#F4F7FC';
  const borderCol = isDark ? 'rgba(148,163,184,0.18)' : '#E2E8F0';
  const textMain = isDark ? '#F8FAFC' : '#0F172A';
  const textSub = isDark ? '#94A3B8' : '#475569';
  const selectedAppName =
    UPI_APPS.find(a => a.id === selectedUpiApp)?.label || 'UPI';
  const selectedBankName =
    BANKS.find(b => b.id === selectedBank)?.label || 'NetBanking';
  const selectedWalletName =
    WALLETS.find(w => w.id === selectedWallet)?.label || 'Wallet';

  const payCtaLabel =
    gatewayTab === 'upi'
      ? `Pay ₹${formattedAmount} via ${selectedAppName}`
      : gatewayTab === 'card'
      ? `Pay ₹${formattedAmount} Securely`
      : gatewayTab === 'netbanking'
      ? `Pay ₹${formattedAmount} · ${selectedBankName}`
      : `Pay ₹${formattedAmount} · ${selectedWalletName}`;

  const renderMethodContent = () => {
    if (gatewayTab === 'upi') {
      return (
        <Animated.View
          key="upi-pane"
          style={[s.paneWrap, paneAnimStyle]}
        >
          <Text style={[s.sectionLabel, { color: textSub, fontSize: fs(11) }]}>
            RECOMMENDED UPI APPS
          </Text>
          <View style={s.upiGrid}>
            {UPI_APPS.map(app => {
              const active = selectedUpiApp === app.id;
              return (
                <TouchableOpacity
                  key={app.id}
                  onPress={() => setSelectedUpiApp(app.id)}
                  activeOpacity={0.82}
                  style={[
                    s.upiTile,
                    {
                      width: isSmallPhone ? '47.8%' : '23.2%',
                      backgroundColor: active
                        ? isDark
                          ? 'rgba(37, 99, 235, 0.22)'
                          : '#EFF6FF'
                        : subtleBg,
                      borderColor: active ? '#1D4ED8' : borderCol,
                    },
                  ]}
                >
                  <View
                    style={[
                      s.upiIconCircle,
                      {
                        backgroundColor: app.bg,
                        width: rs(34),
                        height: rs(34),
                        borderRadius: rs(17),
                      },
                    ]}
                  >
                    <Text style={[s.upiIconText, { color: app.color }]}>
                      {app.short}
                    </Text>
                  </View>
                  <Text
                    style={[
                      s.upiLabel,
                      { color: textMain, fontSize: fs(10.5) },
                    ]}
                    numberOfLines={1}
                  >
                    {app.label}
                  </Text>
                  {active && (
                    <View style={s.tileCheckDot}>
                      <SvkIcon name="checkCircle" size={11} color="#FFFFFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={[
              s.inputCard,
              { backgroundColor: subtleBg, borderColor: borderCol },
            ]}
          >
            <Text style={[s.inputLabel, { color: textSub, fontSize: fs(10.5) }]}>
              Or enter UPI ID
            </Text>
            <TextInput
              value={upiId}
              onChangeText={setUpiId}
              placeholder="yourname@okaxis"
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              autoCapitalize="none"
              autoCorrect={false}
              style={[s.textInput, { color: textMain, fontSize: fs(13) }]}
            />
          </View>
        </Animated.View>
      );
    }

    if (gatewayTab === 'card') {
      return (
        <Animated.View
          key="card-pane"
          style={[s.paneWrap, paneAnimStyle]}
        >
          <LinearGradient
            colors={['#072654', '#1646A8', '#0F2957']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.cardVisual}
          >
            <View style={s.cardVisualTop}>
              <View style={s.cardChip} />
              <Text style={s.cardNetworkText}>VISA · MC · RuPay</Text>
            </View>
            <Text style={[s.cardMaskText, { fontSize: fs(16) }]}>
              ••••  ••••  ••••  4242
            </Text>
            <View style={s.cardVisualBottom}>
              <Text style={s.cardMetaText} numberOfLines={1}>
                {customerName.toUpperCase()}
              </Text>
              <Text style={s.cardMetaText}>TOKENIZED</Text>
            </View>
          </LinearGradient>
          <View
            style={[
              s.infoBanner,
              { backgroundColor: subtleBg, borderColor: borderCol },
            ]}
          >
            <SvkIcon name="shieldCheck" size={16} color="#10B981" />
            <Text style={[s.infoBannerText, { color: textSub, fontSize: fs(11.5) }]}>
              PCI-DSS compliant tokenization via Razorpay. No card digits are stored on device.
            </Text>
          </View>
        </Animated.View>
      );
    }

    if (gatewayTab === 'netbanking') {
      return (
        <Animated.View
          key="bank-pane"
          style={[s.paneWrap, paneAnimStyle]}
        >
          <Text style={[s.sectionLabel, { color: textSub, fontSize: fs(11) }]}>
            POPULAR BANKS
          </Text>
          <View style={s.bankGrid}>
            {BANKS.map(bank => {
              const active = selectedBank === bank.id;
              return (
                <TouchableOpacity
                  key={bank.id}
                  onPress={() => setSelectedBank(bank.id)}
                  activeOpacity={0.82}
                  style={[
                    s.bankTile,
                    {
                      backgroundColor: active
                        ? isDark
                          ? 'rgba(37, 99, 235, 0.22)'
                          : '#EFF6FF'
                        : subtleBg,
                      borderColor: active ? '#1D4ED8' : borderCol,
                    },
                  ]}
                >
                  <View
                    style={[s.bankDot, { backgroundColor: bank.color }]}
                  >
                    <Text style={s.bankDotText}>{bank.label.charAt(0)}</Text>
                  </View>
                  <Text
                    style={[s.bankName, { color: textMain, fontSize: fs(11.5) }]}
                  >
                    {bank.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      );
    }

    return (
      <Animated.View
        key="wallet-pane"
        style={[s.paneWrap, paneAnimStyle]}
      >
        <Text style={[s.sectionLabel, { color: textSub, fontSize: fs(11) }]}>
          MOBILE WALLETS
        </Text>
        <View style={s.walletList}>
          {WALLETS.map(wallet => {
            const active = selectedWallet === wallet.id;
            return (
              <TouchableOpacity
                key={wallet.id}
                onPress={() => setSelectedWallet(wallet.id)}
                activeOpacity={0.82}
                style={[
                  s.walletRow,
                  {
                    backgroundColor: active
                      ? isDark
                        ? 'rgba(37, 99, 235, 0.2)'
                        : '#EFF6FF'
                      : subtleBg,
                    borderColor: active ? '#1D4ED8' : borderCol,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[s.walletTitle, { color: textMain, fontSize: fs(12.5) }]}
                  >
                    {wallet.label}
                  </Text>
                  <Text
                    style={[s.walletSub, { color: textSub, fontSize: fs(10.5) }]}
                  >
                    {wallet.sub}
                  </Text>
                </View>
                <View
                  style={[
                    s.radioOuter,
                    { borderColor: active ? '#1D4ED8' : borderCol },
                  ]}
                >
                  {active && <View style={s.radioInner} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <Animated.View
        style={[
          s.backdrop,
          isTablet ? s.backdropCenter : s.backdropBottom,
          backdropStyle,
        ]}
      >
        <StatusBar
          barStyle="light-content"
          backgroundColor="rgba(2, 6, 23, 0.72)"
        />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={verifying ? undefined : onCancel}
        />

        <Animated.View
          style={[
            s.sheet,
            {
              width: sheetWidth,
              maxHeight: canUseLiveWebView
                ? Math.round(height * 0.94)
                : maxSheetHeight,
              flex: canUseLiveWebView ? 1 : undefined,
              backgroundColor: surfaceBg,
              borderRadius: isTablet ? 24 : 0,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              borderColor: isDark
                ? 'rgba(96, 165, 250, 0.28)'
                : 'rgba(15, 23, 42, 0.08)',
              paddingBottom: isTablet ? 14 : Math.max(insets.bottom, 12),
            },
            sheetAnimStyle,
          ]}
        >
          {/* Authentic Razorpay Royal Blue Merchant Header */}
          <LinearGradient
            colors={['#072654', '#0F3D91', '#1D4ED8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              s.rzpHeader,
              { paddingTop: isTablet ? 16 : 14 },
            ]}
          >
            {!isTablet && <View style={s.grabHandle} />}
            <View style={s.headerTopRow}>
              <View style={s.merchantLogoBox}>
                <Text style={s.merchantLogoText}>R</Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={s.merchantTitleRow}>
                  <Text
                    style={[s.merchantTitle, { fontSize: fs(15.5) }]}
                    numberOfLines={1}
                  >
                    SVK MART
                  </Text>
                  <View style={s.modeBadge}>
                    <View style={s.liveDotWrap}>
                      <Animated.View style={[s.liveDotPulse, pulseDotStyle]} />
                      <View style={s.liveDotCore} />
                    </View>
                    <Text style={s.modeBadgeText}>
                      {canUseLiveWebView ? 'LIVE' : 'SANDBOX'}
                    </Text>
                  </View>
                </View>
                <Text style={s.merchantSub} numberOfLines={1}>
                  Order #{orderId} · {razorpayOrderId}
                </Text>
              </View>
              <Pressable
                onPress={onCancel}
                disabled={verifying}
                style={s.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="Close Razorpay Checkout"
              >
                <SvkIcon name="close" size={16} color="#FFFFFF" />
              </Pressable>
            </View>

            <View style={s.headerAmountRow}>
              <View>
                <Text style={s.amountCaption}>TOTAL PAYABLE</Text>
                <Text style={[s.amountHero, { fontSize: fs(isSmallPhone ? 24 : 27) }]}>
                  ₹{formattedAmount}
                </Text>
              </View>
              <View style={s.trustedBadge}>
                <SvkIcon name="shieldCheck" size={13} color="#34D399" />
                <Text style={s.trustedBadgeText}>Razorpay Trusted</Text>
              </View>
            </View>
          </LinearGradient>

          {canUseLiveWebView ? (
            <View style={s.webContainer}>
              {webLoading && !webError && (
                <View style={s.loaderCenter}>
                  <SvkLoader
                    variant="section"
                    size="lg"
                    label="Connecting to Razorpay..."
                  />
                </View>
              )}
              {webError ? (
                <View style={s.webErrorWrap}>
                  <SvkIcon name="alertCircle" size={30} color="#EF4444" />
                  <Text style={[s.webErrorTitle, { color: textMain }]}>
                    Payment Could Not Complete
                  </Text>
                  <Text style={[s.webErrorSub, { color: textSub }]}>
                    {webError}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setWebError(null);
                      setWebLoading(true);
                      setWebKey(k => k + 1);
                    }}
                    style={s.retryBtn}
                  >
                    <Text style={s.retryBtnText}>Retry Payment</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <WebViewComponent
                  key={webKey}
                  source={{ html: checkoutHtml }}
                  originWhitelist={['*']}
                  javaScriptEnabled
                  domStorageEnabled
                  onLoadEnd={() => setWebLoading(false)}
                  onMessage={async (event: any) => {
                    try {
                      const data = JSON.parse(event?.nativeEvent?.data || '{}');
                      if (data.event === 'success' && data.payload) {
                        setVerifying(true);
                        await onSuccess({
                          razorpay_payment_id: data.payload.razorpay_payment_id,
                          razorpay_order_id:
                            data.payload.razorpay_order_id || razorpayOrderId,
                          razorpay_signature: data.payload.razorpay_signature,
                        });
                        setVerifying(false);
                      } else if (data.event === 'failed') {
                        setWebError(data.message || 'Payment declined or failed.');
                      } else if (data.event === 'dismiss') {
                        onCancel();
                      }
                    } catch {
                      onCancel();
                    }
                  }}
                  style={{ flex: 1, backgroundColor: '#072654' }}
                />
              )}
            </View>
          ) : (
            <View style={{ flexShrink: 1 }}>
              {/* Prefill Customer Strip */}
              <View
                style={[
                  s.customerStrip,
                  {
                    backgroundColor: isDark ? '#101B34' : '#EFF6FF',
                    borderBottomColor: borderCol,
                  },
                ]}
              >
                <SvkIcon name="user" size={13} color="#2563EB" />
                <Text
                  style={[s.customerStripText, { color: textMain, fontSize: fs(11.5) }]}
                  numberOfLines={1}
                >
                  {customerPhone} · {customerEmail}
                </Text>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={s.scrollBody}
              >
                {/* Payment Method Segmented Tabs */}
                <View
                  style={[
                    s.tabRow,
                    { backgroundColor: subtleBg, borderColor: borderCol },
                  ]}
                >
                  {(
                    [
                      { key: 'upi', label: 'UPI' },
                      { key: 'card', label: 'Card' },
                      { key: 'netbanking', label: 'Banks' },
                      { key: 'wallet', label: 'Wallet' },
                    ] as const
                  ).map(t => {
                    const active = gatewayTab === t.key;
                    return (
                      <TouchableOpacity
                        key={t.key}
                        onPress={() => setGatewayTab(t.key)}
                        style={[
                          s.tabPill,
                          active && {
                            backgroundColor: '#1248B8',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            s.tabText,
                            {
                              color: active ? '#FFFFFF' : textSub,
                              fontSize: fs(isSmallPhone ? 11 : 12),
                            },
                            active && { fontWeight: '800' },
                          ]}
                        >
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {renderMethodContent()}

                {/* Transparent Sandbox Security Note */}
                <View
                  style={[
                    s.sandboxNotice,
                    {
                      backgroundColor: tokens.brand.goldSoft,
                      borderColor: tokens.border.gold,
                    },
                  ]}
                >
                  <SvkIcon name="shieldCheck" size={14} color={tokens.brand.gold} />
                  <Text
                    style={[
                      s.sandboxNoticeText,
                      { color: isDark ? '#FDE68A' : '#92400E', fontSize: fs(10.5) },
                    ]}
                  >
                    {simulated
                      ? 'Sandbox mode active on server. Authorizing verifies HMAC signature via POST /payments/razorpay/verify.'
                      : 'Authorizing verifies payment cleanly via Razorpay HMAC signature.'}
                  </Text>
                </View>
              </ScrollView>

              {/* Sticky Bottom CTA Footer */}
              <View style={[s.footer, { borderTopColor: borderCol }]}>
                <TouchableOpacity
                  onPress={handleSimulatedAuthorize}
                  disabled={verifying}
                  activeOpacity={0.9}
                  accessibilityRole="button"
                  accessibilityLabel="Authorize Razorpay Payment"
                  style={s.payBtnWrap}
                >
                  <LinearGradient
                    colors={['#0F3D91', '#1D4ED8', '#2563EB']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={s.payBtn}
                  >
                    {!verifying && (
                      <Animated.View
                        pointerEvents="none"
                        style={[s.shimmerBar, shimmerStyle]}
                      />
                    )}
                    {verifying ? (
                      <View style={s.verifyingRow}>
                        <SvkLoader variant="inline" size="sm" color="#FFFFFF" />
                        <Text style={s.payBtnText}>
                          Verifying Razorpay Signature...
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={[s.payBtnText, { fontSize: fs(isSmallPhone ? 13 : 14) }]}
                        numberOfLines={1}
                      >
                        {payCtaLabel}
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <View style={s.footerBottomRow}>
                  <View style={s.footerTrust}>
                    <SvkIcon name="lock" size={11} color={textSub} />
                    <Text style={[s.footerTrustText, { color: textSub }]}>
                      Secured by Razorpay · 256-bit SSL
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={onCancel}
                    disabled={verifying}
                    hitSlop={8}
                  >
                    <Text style={[s.cancelText, { color: '#EF4444' }]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}

          {/* Full-sheet verifying transition overlay */}
          {verifying && (
            <View
              style={[
                s.verifyingOverlay,
                {
                  backgroundColor: isDark
                    ? 'rgba(7, 17, 38, 0.92)'
                    : 'rgba(255, 255, 255, 0.94)',
                },
              ]}
            >
              <SvkLoader
                variant="section"
                size="lg"
                label="Verifying payment with Razorpay..."
              />
              <Text style={[s.verifyingHint, { color: textSub }]}>
                Checking order signature & locking receipt
              </Text>
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
  },
  backdropBottom: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheet: {
    overflow: 'hidden',
    borderWidth: 1,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
  },
  grabHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.34)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  rzpHeader: {
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  merchantLogoBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  merchantLogoText: {
    color: '#072654',
    fontSize: 22,
    fontWeight: '900',
  },
  merchantTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  merchantTitle: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  liveDotWrap: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveDotPulse: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#34D399',
  },
  liveDotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  modeBadgeText: {
    color: '#ECFDF5',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  merchantSub: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  headerAmountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  amountCaption: {
    color: '#93C5FD',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  amountHero: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginTop: 2,
  },
  trustedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.42)',
  },
  trustedBadgeText: {
    color: '#D1FAE5',
    fontSize: 10.5,
    fontWeight: '800',
  },
  customerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  customerStripText: {
    flex: 1,
    fontWeight: '600',
  },
  scrollBody: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontWeight: '700',
  },
  paneWrap: {
    marginBottom: 12,
  },
  sectionLabel: {
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 9,
  },
  upiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginBottom: 12,
  },
  upiTile: {
    borderRadius: 14,
    borderWidth: 1.2,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  upiIconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  upiIconText: {
    fontSize: 15,
    fontWeight: '900',
  },
  upiLabel: {
    fontWeight: '700',
  },
  tileCheckDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#1D4ED8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputCard: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  inputLabel: {
    fontWeight: '700',
    marginBottom: 2,
  },
  textInput: {
    paddingVertical: 4,
    fontWeight: '600',
  },
  cardVisual: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
  },
  cardVisualTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  cardChip: {
    width: 30,
    height: 22,
    borderRadius: 5,
    backgroundColor: '#F5C451',
    opacity: 0.9,
  },
  cardNetworkText: {
    color: '#DBEAFE',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  cardMaskText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 16,
  },
  cardVisualBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardMetaText: {
    color: '#BFDBFE',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    maxWidth: '72%',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 12,
    borderWidth: 1,
    padding: 11,
  },
  infoBannerText: {
    flex: 1,
    lineHeight: 16,
    fontWeight: '600',
  },
  bankGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  bankTile: {
    width: '31.5%',
    borderRadius: 12,
    borderWidth: 1.2,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  bankDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankDotText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  bankName: {
    fontWeight: '800',
  },
  walletList: {
    gap: 8,
  },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1.2,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  walletTitle: {
    fontWeight: '800',
  },
  walletSub: {
    fontWeight: '500',
    marginTop: 1,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#1D4ED8',
  },
  sandboxNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  sandboxNoticeText: {
    flex: 1,
    lineHeight: 15,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  payBtnWrap: {
    width: '100%',
  },
  payBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shimmerBar: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    left: 0,
    width: 56,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  verifyingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  payBtnText: {
    color: '#FFFFFF',
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  footerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  footerTrust: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerTrustText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '800',
  },
  webContainer: {
    flex: 1,
    minHeight: 360,
  },
  loaderCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
    backgroundColor: 'rgba(7, 38, 84, 0.94)',
  },
  webErrorWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  webErrorTitle: {
    fontSize: 16,
    fontWeight: '900',
    marginTop: 4,
  },
  webErrorSub: {
    fontSize: 12.5,
    textAlign: 'center',
    marginBottom: 10,
  },
  retryBtn: {
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#1248B8',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  verifyingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    padding: 24,
  },
  verifyingHint: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
});
