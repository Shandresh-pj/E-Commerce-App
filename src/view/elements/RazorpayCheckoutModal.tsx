import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../shared/context/ThemeContext';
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
  const [verifying, setVerifying] = useState(false);
  const [gatewayTab, setGatewayTab] = useState<'upi' | 'card' | 'netbanking'>(
    'upi',
  );
  const [webLoading, setWebLoading] = useState(true);

  const canUseLiveWebView = Boolean(
    !simulated &&
      razorpayKeyId &&
      typeof razorpayKeyId === 'string' &&
      razorpayKeyId.startsWith('rzp_') &&
      WebViewComponent,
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
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 0; background: #070B19; color: #F8FAFC; display: flex; align-items: center; justify-content: center; height: 100vh; text-align: center; }
    .box { padding: 24px; }
    .title { font-size: 16px; font-weight: 700; margin-bottom: 6px; color: #D4AF37; }
    .sub { font-size: 13px; color: #94A3B8; }
  </style>
</head>
<body>
  <div class="box">
    <div class="title">Opening Razorpay Checkout...</div>
    <div class="sub">Secured 256-bit encrypted gateway</div>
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
          theme: { color: "#1E3A8A" },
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

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onCancel}
    >
      <View
        style={[
          s.root,
          { backgroundColor: isDark ? '#050816' : '#F8FAFC' },
        ]}
      >
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={isDark ? '#050816' : '#F8FAFC'}
        />

        {/* Gateway Header */}
        <View
          style={[
            s.header,
            {
              paddingTop: Math.max(insets.top + 8, 16),
              backgroundColor: isDark ? '#0B1328' : '#FFFFFF',
              borderBottomColor: isDark
                ? 'rgba(255,255,255,0.1)'
                : 'rgba(15,23,42,0.08)',
            },
          ]}
        >
          <Pressable
            onPress={onCancel}
            style={s.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Close Razorpay Checkout"
          >
            <SvkIcon name="close" size={18} color={tokens.content.primary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[s.headerTitle, { color: tokens.content.primary }]}>
              Razorpay Checkout
            </Text>
            <Text style={[s.headerSub, { color: tokens.content.tertiary }]}>
              Order #{orderId} · ₹{Number(amount || 0).toFixed(2)}
            </Text>
          </View>
          <View
            style={[
              s.secureChip,
              {
                backgroundColor: tokens.brand.goldSoft,
                borderColor: tokens.border.gold,
              },
            ]}
          >
            <SvkIcon name="shieldCheck" size={12} color={tokens.brand.gold} />
            <Text style={[s.secureText, { color: tokens.content.gold }]}>
              {canUseLiveWebView ? 'LIVE' : 'SANDBOX'}
            </Text>
          </View>
        </View>

        {canUseLiveWebView ? (
          <View style={{ flex: 1 }}>
            {webLoading && (
              <View style={s.loaderCenter}>
                <SvkLoader
                  variant="section"
                  size="lg"
                  label="Connecting to Razorpay..."
                />
              </View>
            )}
            <WebViewComponent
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
                  } else if (data.event === 'dismiss' || data.event === 'failed') {
                    onCancel();
                  }
                } catch {
                  onCancel();
                }
              }}
              style={{ flex: 1, backgroundColor: '#070B19' }}
            />
          </View>
        ) : (
          <View style={s.sandboxWrap}>
            <LinearGradient
              colors={['#091124', '#132248']}
              style={[s.gatewayCard, { borderColor: tokens.border.gold }]}
            >
              <View style={s.brandRow}>
                <View style={s.rzpMark}>
                  <Text style={s.rzpMarkText}>R</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.merchantTitle}>SVK MART</Text>
                  <Text style={s.merchantSub}>
                    Razorpay Ref · {razorpayOrderId}
                  </Text>
                </View>
                <Text style={s.amountBig}>
                  ₹{Number(amount || 0).toFixed(2)}
                </Text>
              </View>

              <View style={s.tabRow}>
                {(
                  [
                    { key: 'upi', label: 'UPI / QR' },
                    { key: 'card', label: 'Card' },
                    { key: 'netbanking', label: 'NetBanking' },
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
                          backgroundColor: tokens.brand.primary,
                          borderColor: tokens.brand.primary,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          s.tabText,
                          active && { color: '#FFFFFF', fontWeight: '900' },
                        ]}
                      >
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={s.methodInfoBox}>
                <Text style={s.methodInfoTitle}>
                  {gatewayTab === 'upi'
                    ? 'Instant UPI Payment (GPay / PhonePe / Paytm)'
                    : gatewayTab === 'card'
                    ? 'Credit / Debit Card (Visa · Mastercard · RuPay)'
                    : 'NetBanking (HDFC · ICICI · SBI · Axis)'}
                </Text>
                <Text style={s.methodInfoSub}>
                  {simulated
                    ? 'Merchant Razorpay keys are running in test sandbox on server. Authorizing verifies signature cleanly via POST /payments/razorpay/verify.'
                    : 'Authorizing verifies payment cleanly via Razorpay HMAC signature.'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={handleSimulatedAuthorize}
                disabled={verifying}
                accessibilityRole="button"
                accessibilityLabel="Authorize Razorpay Payment"
                style={s.payBtnWrap}
              >
                <LinearGradient
                  colors={['#2563EB', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.payBtn}
                >
                  {verifying ? (
                    <SvkLoader variant="inline" size="sm" color="#FFFFFF" />
                  ) : (
                    <Text style={s.payBtnText}>
                      Authorize & Pay ₹{Number(amount || 0).toFixed(2)}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity onPress={onCancel} style={s.cancelLink}>
                <Text style={s.cancelText}>Cancel Payment</Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
  },
  headerTitle: { fontSize: 15, fontWeight: '900' },
  headerSub: { fontSize: 11.5, fontWeight: '600', marginTop: 1 },
  secureChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  secureText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 0.6 },
  loaderCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  sandboxWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  gatewayCard: {
    borderRadius: 22,
    borderWidth: 1.2,
    padding: 20,
    elevation: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  rzpMark: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rzpMarkText: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  merchantTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '900' },
  merchantSub: { color: '#94A3B8', fontSize: 11, fontWeight: '600', marginTop: 2 },
  amountBig: { color: '#93C5FD', fontSize: 18, fontWeight: '900' },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
  },
  tabText: { color: '#CBD5E1', fontSize: 11.5, fontWeight: '700' },
  methodInfoBox: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
  },
  methodInfoTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', marginBottom: 4 },
  methodInfoSub: { color: '#CBD5E1', fontSize: 11.5, lineHeight: 16 },
  payBtnWrap: { width: '100%' },
  payBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  cancelLink: { marginTop: 14, alignItems: 'center' },
  cancelText: { color: '#94A3B8', fontSize: 12.5, fontWeight: '700' },
});
