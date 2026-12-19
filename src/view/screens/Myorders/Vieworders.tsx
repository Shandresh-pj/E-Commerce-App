import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import {
  emitCartUpdate,
  extractRawImage,
  fetchPayments,
  getData,
  refundPaymentById,
  verifyPaymentById,
} from '../../../shared/services/main-service';
import { setAsyncData } from '../../../shared/utils/storage';
import Toast from 'react-native-root-toast';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import { useTheme } from '../../../shared/context/ThemeContext';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';

const STATUS_CONFIG: Record<
  number,
  { label: string; icon: 'clock' | 'checkCircle' | 'close'; tile: string }
> = {
  27: { label: 'Order processing', icon: 'clock', tile: '#F59E0B' },
  28: { label: 'Delivered on time', icon: 'checkCircle', tile: '#10B981' },
  29: { label: 'Order cancelled', icon: 'close', tile: '#EF4444' },
};
const DEFAULT_STATUS = {
  label: 'Order placed',
  icon: 'bag' as const,
  tile: '#F6C453',
};

const formatDateTime = (iso: string) => {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${date} · ${time}`;
};

const formatCurrency = (amount: string | number) =>
  `₹${parseFloat(String(amount ?? '0')).toLocaleString('en-IN')}`;

const itemName = (oi: any) =>
  oi.product?.name ||
  oi.ProductTranslations?.[0]?.Name ||
  oi.Products?.ProductTranslation?.Name ||
  oi.Products?.Name ||
  oi.ProductName ||
  oi.Name ||
  `Product #${oi.ProductId || oi.product_id}`;

const getStatusConfig = (order: any) => {
  if (!order) return DEFAULT_STATUS;
  if (order.StatusId !== undefined && STATUS_CONFIG[order.StatusId]) {
    return STATUS_CONFIG[order.StatusId];
  }
  const statusStr = String(order.status || '').toUpperCase();
  if (statusStr === 'DELIVERED' || statusStr === 'SUCCESS')
    return STATUS_CONFIG[28];
  if (statusStr === 'CANCELLED' || statusStr === 'FAILED')
    return STATUS_CONFIG[29];
  if (statusStr === 'PROCESSING' || statusStr === 'PENDING')
    return STATUS_CONFIG[27];
  return DEFAULT_STATUS;
};

const ViewOrderScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { maxContentWidth, contentPadding } = useResponsive();

  const paramOrder = route?.params?.order ?? null;
  const orderId = route?.params?.orderId ?? paramOrder?.Id ?? null;

  const [order, setOrder] = useState<any>(paramOrder);
  const [loading, setLoading] = useState(!paramOrder);
  const [error, setError] = useState<string | null>(null);
  const [orderPayments, setOrderPayments] = useState<any[]>([]);
  const [paymentActionId, setPaymentActionId] = useState<number | null>(null);

  useEffect(() => {
    if (orderId) {
      fetchOrderDetail(orderId);
      fetchPayments({ order_id: Number(orderId) })
        .then(list => setOrderPayments(Array.isArray(list) ? list : []))
        .catch(() => {});
    }
  }, [orderId]);

  const handlePaymentAction = async (
    paymentId: number,
    action: 'verify' | 'refund',
  ) => {
    setPaymentActionId(paymentId);
    try {
      const res =
        action === 'verify'
          ? await verifyPaymentById(paymentId)
          : await refundPaymentById(paymentId, {
              reason: 'Requested from Order Details',
            });
      if (res.success) {
        Toast.show(res.message || 'Updated successfully', {
          duration: Toast.durations.SHORT,
        });
        if (orderId) {
          await fetchOrderDetail(orderId);
          const refreshed = await fetchPayments({ order_id: Number(orderId) });
          setOrderPayments(Array.isArray(refreshed) ? refreshed : []);
        }
      } else {
        Toast.show(res.message || 'Action failed', {
          duration: Toast.durations.SHORT,
        });
      }
    } finally {
      setPaymentActionId(null);
    }
  };

  const fetchOrderDetail = async (id: number | string) => {
    try {
      setLoading(true);
      setError(null);
      const response = await getData(`/orders/${id}`);
      if (response && response.status) {
        const data = response.data?.data ?? response.data ?? null;
        if (data) setOrder(data);
        else setError('Order not found.');
      } else {
        setError('Failed to load order details.');
      }
    } catch {
      if (__DEV__) {
        console.warn('ViewOrderScreen error');
      }
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const cfg = getStatusConfig(order);
  const address =
    order?.Address ??
    order?.Users?.Address ??
    order?.user?.Address ??
    order?.user?.address ??
    null;
  const items: any[] = order?.items ?? order?.OrderItems ?? [];
  const itemCount = items.reduce(
    (sum, oi) => sum + parseFloat(String(oi.quantity ?? oi.Qty ?? '0')),
    0,
  );

  const calculatedTotal = items.reduce(
    (sum, oi) =>
      sum +
      parseFloat(String(oi.quantity ?? oi.Qty ?? '0')) *
        parseFloat(String(oi.price ?? oi.UnitPrice ?? '0')),
    0,
  );
  const taxAmount = parseFloat(String(order?.TaxAmount ?? '0'));
  const discAmount = parseFloat(
    String(order?.discount ?? order?.DiscAmount ?? '0'),
  );
  const grandTotal =
    calculatedTotal > 0
      ? calculatedTotal + taxAmount - discAmount
      : parseFloat(String(order?.total ?? order?.TotalAmount ?? '0'));
  const paymentMethod =
    (order?.payment_method ?? order?.PaymentMethod) || 'Online';

  const reorder = async () => {
    const cart = items.map((oi: any) => ({
      id: oi.product_id || oi.ProductId,
      name: itemName(oi),
      points: parseFloat(String(oi.price ?? oi.UnitPrice ?? '0')),
      quantity: parseFloat(String(oi.quantity ?? oi.Qty ?? '1')) || 1,
      image:
        oi.product?.image ||
        oi.ProductImage?.ImageName ||
        oi.Products?.ProductImages?.[0]?.ImagePath ||
        '',
    }));
    const cartNormalized = cart.map((ri: any) => ({
      id: Number(ri.id),
      product_id: Number(ri.id),
      name: ri.name,
      title: ri.name,
      price: parseFloat(String(ri.points ?? 0)) || 0,
      quantity: Number(ri.quantity || 1),
      image: buildImageUrl(ri.image, ri.name, 'product'),
    }));
    await setAsyncData('cart_items', cart as any);
    await setAsyncData('cart', cartNormalized as any);
    emitCartUpdate(cartNormalized);
    Toast.show('Items added to cart', { duration: Toast.durations.SHORT });
    navigation.navigate('Cart');
  };

  if (loading) {
    return (
      <MovingBackground style={s.root}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          translucent
          backgroundColor="transparent"
        />
        <View style={s.center}>
          <SvkLoader
            variant="section"
            size="lg"
            label="Loading order details..."
          />
        </View>
      </MovingBackground>
    );
  }

  if (error || !order) {
    return (
      <MovingBackground style={s.root}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          translucent
          backgroundColor="transparent"
        />
        <AppHeader title="Order Details" />
        <View style={s.center}>
          <SvkIcon name="alertCircle" size={44} color={tokens.semantic.error} />
          <Text style={[s.errorTitle, { color: tokens.content.primary }]}>
            {error || 'Order not found'}
          </Text>
          <TouchableOpacity
            style={[s.errorBtn, { backgroundColor: tokens.brand.primary }]}
            onPress={() => navigation?.goBack()}
          >
            <Text style={s.errorBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </MovingBackground>
    );
  }

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      <AppHeader
        title={`Order #${order.invoice_no ?? order.OrderNumber ?? orderId}`}
        subtitle={formatDateTime(order.created_at ?? order.CreatedAt)}
      />

      <ScrollView
        contentContainerStyle={[
          s.scroll,
          {
            paddingHorizontal: contentPadding,
            paddingBottom: insets.bottom + 32,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Sapphire Status Banner */}
        <FadeInSlideView delay={50}>
          <LinearGradient
            colors={[
              BRAND_COLORS.navyLight,
              BRAND_COLORS.navyElevated,
              BRAND_COLORS.primaryDeep,
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.banner}
          >
            <View style={[s.bannerTile, { backgroundColor: cfg.tile }]}>
              <SvkIcon name={cfg.icon} size={22} color="#050816" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <PulseAuraDot size={6} color={cfg.tile} />
                <Text style={s.bannerTitle}>{cfg.label}</Text>
              </View>
              <Text style={s.bannerSub}>
                {itemCount} item{itemCount === 1 ? '' : 's'} · {paymentMethod}
              </Text>
            </View>
            <Text style={[s.bannerAmount]}>
              {formatCurrency(grandTotal)}
            </Text>
          </LinearGradient>
        </FadeInSlideView>

        {/* Items */}
        <FadeInSlideView delay={100}>
          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            ITEMS IN THIS ORDER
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
            {items.map((oi: any, i: number) => {
              const name = itemName(oi);
              const rawProd = oi?.product ?? oi?.Product ?? oi?.Products ?? null;
              const rawImg =
                (rawProd ? extractRawImage(rawProd) : '') ||
                extractRawImage(oi) ||
                oi.ProductImage?.ImageName ||
                oi.Products?.ProductImages?.[0]?.ImagePath ||
                '';
              const img = rawImg
                ? buildImageUrl(rawImg, name, 'product')
                : getFallbackImage(name, 'product');
              return (
                <View
                  key={oi.id ?? oi.Id ?? i}
                  style={[
                    s.itemRow,
                    i < items.length - 1 && {
                      borderBottomWidth: 1,
                      borderBottomColor: tokens.border.subtle,
                    },
                  ]}
                >
                  <View
                    style={[
                      s.itemThumb,
                      { backgroundColor: tokens.brand.primarySoft },
                    ]}
                  >
                    {img ? (
                      <BlurhashImage
                        category={name}
                        fallbackUri={getFallbackImage(name, 'product')}
                        source={{ uri: img }}
                        style={s.itemImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <Text
                        style={[s.itemLetter, { color: tokens.brand.primary }]}
                      >
                        {name[0]?.toUpperCase() || 'P'}
                      </Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[s.itemName, { color: tokens.content.primary }]}
                      numberOfLines={2}
                    >
                      {name}
                    </Text>
                    <Text
                      style={[s.itemQty, { color: tokens.content.tertiary }]}
                    >
                      {oi.quantity ?? oi.Qty} × unit
                    </Text>
                  </View>
                  <Text style={[s.itemPrice, { color: tokens.content.brand }]}>
                    {formatCurrency(
                      parseFloat(String(oi.quantity ?? oi.Qty ?? '1')) *
                        parseFloat(String(oi.price ?? oi.UnitPrice ?? '0')),
                    )}
                  </Text>
                </View>
              );
            })}
          </View>
        </FadeInSlideView>

        {/* Bill Summary */}
        <FadeInSlideView delay={150}>
          <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
            BILL SUMMARY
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
            <View style={s.billRow}>
              <Text style={[s.billLabel, { color: tokens.content.secondary }]}>
                Item total
              </Text>
              <Text style={[s.billValue, { color: tokens.content.primary }]}>
                {formatCurrency(calculatedTotal)}
              </Text>
            </View>
            <View style={s.billRow}>
              <Text style={[s.billLabel, { color: tokens.content.secondary }]}>
                Delivery fee
              </Text>
              <Text
                style={[
                  s.billValue,
                  { color: tokens.semantic.success, fontWeight: '800' },
                ]}
              >
                FREE
              </Text>
            </View>
            {discAmount > 0 && (
              <View style={s.billRow}>
                <Text
                  style={[s.billLabel, { color: tokens.content.secondary }]}
                >
                  Discount
                </Text>
                <Text
                  style={[
                    s.billValue,
                    { color: tokens.semantic.success, fontWeight: '800' },
                  ]}
                >
                  − {formatCurrency(discAmount)}
                </Text>
              </View>
            )}
            {taxAmount > 0 && (
              <View style={s.billRow}>
                <Text
                  style={[s.billLabel, { color: tokens.content.secondary }]}
                >
                  Tax{order.TaxPer ? ` (${order.TaxPer}%)` : ''}
                </Text>
                <Text style={[s.billValue, { color: tokens.content.primary }]}>
                  {formatCurrency(taxAmount)}
                </Text>
              </View>
            )}
            <View
              style={[s.billDivider, { borderTopColor: tokens.border.default }]}
            />
            <View style={s.billRow}>
              <Text
                style={[s.billTotalLabel, { color: tokens.content.primary }]}
              >
                Total paid
              </Text>
              <Text style={[s.billTotalValue, { color: tokens.content.brand }]}>
                {formatCurrency(grandTotal)}
              </Text>
            </View>
          </View>
        </FadeInSlideView>

        {(address || order.delivery_address) && (
          <FadeInSlideView delay={190}>
            <View
              style={[
                s.card,
                s.addressCard,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
            >
              <View
                style={[
                  s.addrIcon,
                  { backgroundColor: tokens.brand.primarySoft },
                ]}
              >
                <SvkIcon name="mapPin" size={20} color={tokens.brand.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[s.addressLabel, { color: tokens.content.primary }]}
                >
                  {order.delivery_address
                    ? `Delivered to: ${order.receiver_name || 'Customer'} (${
                        (order.receiver_type || 'myself') === 'myself'
                          ? 'Myself'
                          : 'Someone else'
                      })`
                    : `Delivered to ${address?.Label || 'Home'}`}
                </Text>
                <Text
                  style={[s.addressText, { color: tokens.content.secondary }]}
                >
                  {order.delivery_address
                    ? `${order.delivery_address}${
                        order.pincode ? ', Pincode: ' + order.pincode : ''
                      }`
                    : [
                        address?.Street,
                        address?.City,
                        address?.State,
                        address?.Pincode,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                </Text>
                {order.delivery_address && order.receiver_phone ? (
                  <Text
                    style={[
                      s.addressText,
                      {
                        marginTop: 4,
                        color: tokens.content.primary,
                        fontWeight: '600',
                      },
                    ]}
                  >
                    Phone: {order.receiver_phone}
                  </Text>
                ) : null}
              </View>
            </View>
          </FadeInSlideView>
        )}

        {orderPayments.length > 0 && (
          <FadeInSlideView delay={210}>
            <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
              PAYMENT TRANSACTIONS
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
              {orderPayments.map((p: any, idx: number) => {
                const statusUpper = String(p.status || 'PENDING').toUpperCase();
                const isBusy = paymentActionId === p.id;
                return (
                  <View
                    key={p.id || idx}
                    style={[
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 10,
                      },
                      idx < orderPayments.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: tokens.border.subtle,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: tokens.content.primary,
                        }}
                      >
                        {p.method || 'PAYMENT'} · {formatCurrency(p.amount || 0)}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11.5,
                          color: tokens.content.secondary,
                          marginTop: 2,
                        }}
                      >
                        Status: {statusUpper}
                        {p.transaction_id ? ` · ${p.transaction_id}` : ''}
                      </Text>
                    </View>
                    {statusUpper === 'PENDING' && (
                      <TouchableOpacity
                        disabled={isBusy}
                        onPress={() => handlePaymentAction(p.id, 'verify')}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                          backgroundColor: tokens.brand.primarySoft,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: tokens.brand.primary,
                          }}
                        >
                          {isBusy ? '...' : 'Verify'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {statusUpper === 'SUCCESS' && p.refund_status !== 'FULL' && (
                      <TouchableOpacity
                        disabled={isBusy}
                        onPress={() => handlePaymentAction(p.id, 'refund')}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                          backgroundColor: 'rgba(239, 68, 68, 0.12)',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '700',
                            color: '#EF4444',
                          }}
                        >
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

        <View style={s.actionRow}>
          <ScalePressable
            style={{ flex: 1 }}
            onPress={() =>
              Toast.show('Invoice download coming soon', {
                duration: Toast.durations.SHORT,
              })
            }
          >
            <View
              style={[
                s.secondaryBtn,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
            >
              <Text style={[s.secondaryText, { color: tokens.content.primary }]}>
                Invoice
              </Text>
            </View>
          </ScalePressable>
          <ScalePressable
            style={{ flex: 1 }}
            onPress={() =>
              navigation.navigate('OrderTracking', {
                order,
                orderNumber: order.invoice_no ?? order.OrderNumber ?? orderId,
              })
            }
          >
            <View
              style={[
                s.secondaryBtn,
                {
                  backgroundColor: tokens.brand.primarySoft,
                  borderColor: tokens.brand.primary,
                },
              ]}
            >
              <Text style={[s.secondaryText, { color: tokens.brand.primary }]}>
                Track Order
              </Text>
            </View>
          </ScalePressable>
          <ScalePressable
            style={{ flex: 1 }}
            onPress={() => navigation.navigate('ContactUs')}
          >
            <View
              style={[
                s.secondaryBtn,
                {
                  backgroundColor: tokens.surface.glassStrong,
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
            >
              <Text style={[s.secondaryText, { color: tokens.content.primary }]}>
                Need help?
              </Text>
            </View>
          </ScalePressable>
        </View>

        <ShimmerButton
          title="Reorder These Items"
          variant={isDark ? 'champagne' : 'sapphire'}
          onPress={reorder}
          style={{ marginTop: 14 }}
          leftIcon={
            <SvkIcon
              name="refreshCw"
              size={16}
              color={isDark ? '#0B1220' : '#FFFFFF'}
            />
          }
        />
      </ScrollView>
    </MovingBackground>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    padding: 24,
  },
  scroll: { paddingTop: 10 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  bannerTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  bannerSub: { fontSize: 12.5, color: '#B4C0D3', marginTop: 3 },
  bannerAmount: {
    fontSize: 18,
    fontWeight: '900',
    color: '#F5C451',
    marginLeft: 8,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 20,
    marginBottom: 10,
  },
  card: {
    borderRadius: 20,
    padding: 15,
    borderWidth: 1.2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
  },
  itemThumb: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  itemImg: { width: 48, height: 48 },
  itemLetter: { fontSize: 20, fontWeight: '800' },
  itemName: { fontSize: 14, fontWeight: '700', lineHeight: 18 },
  itemQty: { fontSize: 12, marginTop: 2 },
  itemPrice: { fontSize: 15, fontWeight: '800' },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  billLabel: { fontSize: 14, fontWeight: '500' },
  billValue: { fontSize: 14, fontWeight: '700' },
  billDivider: {
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    marginVertical: 8,
  },
  billTotalLabel: { fontSize: 16, fontWeight: '800' },
  billTotalValue: { fontSize: 19, fontWeight: '900' },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
  },
  addrIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressLabel: { fontSize: 14.5, fontWeight: '700' },
  addressText: { fontSize: 13, marginTop: 3, lineHeight: 18 },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 18 },
  secondaryBtn: {
    flex: 1,
    height: 50,
    borderWidth: 1.2,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 14.5, fontWeight: '700' },
  errorTitle: { fontSize: 17, fontWeight: '700' },
  errorBtn: { borderRadius: 14, paddingHorizontal: 28, paddingVertical: 13 },
  errorBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});

export default ViewOrderScreen;
