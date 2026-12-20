import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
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
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Toast from 'react-native-root-toast';
import {
  emitCartUpdate,
  extractRawImage,
  getData,
} from '../../../shared/services/main-service';
import { getLocalOrders } from '../../../shared/services/orderService';
import { setAsyncData } from '../../../shared/utils/storage';
import { useTheme } from '../../../shared/context/ThemeContext';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { EmptyState } from '../../../design-system/components/EmptyState';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';

type StatusVisual = {
  label: 'Processing' | 'Delivered' | 'Cancelled' | 'Pending';
  color: string;
  barColors: [string, string];
  bg: string;
  dot: string;
  stepIndex: number;
};

const STATUS_CONFIG: Record<number, StatusVisual> = {
  27: {
    label: 'Processing',
    color: BRAND_COLORS.primary,
    barColors: [BRAND_COLORS.primary, BRAND_COLORS.primaryHover],
    bg: 'rgba(37, 99, 235, 0.11)',
    dot: BRAND_COLORS.primary,
    stepIndex: 1,
  },
  28: {
    label: 'Delivered',
    color: BRAND_COLORS.auroraEmerald,
    barColors: [BRAND_COLORS.auroraEmerald, '#059669'],
    bg: 'rgba(16, 185, 129, 0.12)',
    dot: BRAND_COLORS.auroraEmerald,
    stepIndex: 3,
  },
  29: {
    label: 'Cancelled',
    color: BRAND_COLORS.roseDeep,
    barColors: [BRAND_COLORS.roseDeep, BRAND_COLORS.roseCrimson],
    bg: 'rgba(244, 63, 94, 0.12)',
    dot: BRAND_COLORS.roseDeep,
    stepIndex: 0,
  },
};

const DEFAULT_STATUS: StatusVisual = {
  label: 'Pending',
  color: BRAND_COLORS.goldPressed,
  barColors: [BRAND_COLORS.gold, BRAND_COLORS.goldPressed],
  bg: 'rgba(245, 196, 81, 0.16)',
  dot: BRAND_COLORS.goldPressed,
  stepIndex: 0,
};

const TIMELINE_STEPS = ['Placed', 'Packed', 'On Way', 'Delivered'];

const formatDateTime = (isoString: string) => {
  if (!isoString) return { date: '—', time: '—' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '—' };
  const date = d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = d
    .toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    .toUpperCase();
  return { date, time };
};

const parseOrderAmount = (item: any): number => {
  const raw =
    item?.total ?? item?.total_amount ?? item?.totalAmount ?? item?.TotalPoints;
  const num = parseFloat(String(raw ?? '0'));
  return Number.isFinite(num) && num > 0 ? num : 0;
};

const formatCurrency = (amount: number) =>
  amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

const getStatusConfig = (item: any): StatusVisual => {
  if (item?.StatusId !== undefined && STATUS_CONFIG[item.StatusId]) {
    return STATUS_CONFIG[item.StatusId];
  }
  const statusStr = String(item?.status || item?.StatusName || '').toUpperCase();
  if (statusStr === 'DELIVERED' || statusStr === 'SUCCESS') {
    return STATUS_CONFIG[28];
  }
  if (statusStr === 'CANCELLED' || statusStr === 'FAILED') {
    return STATUS_CONFIG[29];
  }
  if (
    statusStr === 'PROCESSING' ||
    statusStr === 'PENDING' ||
    statusStr === 'PACKED' ||
    statusStr === 'OUT_FOR_DELIVERY'
  ) {
    return STATUS_CONFIG[27];
  }
  return DEFAULT_STATUS;
};

const extractOrderItems = (item: any): any[] => {
  const list = item?.items ?? item?.OrderItems ?? item?.orderItems ?? [];
  return Array.isArray(list) ? list : [];
};

const extractItemName = (oi: any): string =>
  oi?.product?.name ||
  oi?.ProductTranslations?.[0]?.Name ||
  oi?.Products?.ProductTranslation?.Name ||
  oi?.ProductName ||
  oi?.name ||
  'Product Item';

const extractItemImage = (oi: any): string => {
  const prod = oi?.product ?? oi?.Product ?? oi?.Products ?? null;
  const raw =
    (prod ? extractRawImage(prod) : '') ||
    extractRawImage(oi) ||
    oi?.ProductImage?.ImageName ||
    oi?.Products?.ProductImages?.[0]?.ImagePath ||
    oi?.image ||
    oi?.images?.[0] ||
    '';
  const label = extractItemName(oi);
  if (raw) {
    return buildImageUrl(raw, label, 'product');
  }
  return getFallbackImage(label, 'product');
};

const extractPaymentLabel = (item: any): string => {
  const raw =
    item?.payment_method ||
    item?.PaymentMethod ||
    item?.payment?.method ||
    item?.payment?.methodType ||
    '';
  if (!raw) return '';
  const up = String(raw).toUpperCase();
  if (up.includes('RAZORPAY')) return 'Razorpay';
  if (up.includes('UPI')) return 'UPI';
  if (up.includes('CASH') || up.includes('COD')) return 'COD';
  if (up.includes('CARD')) return 'Card';
  if (up.includes('WALLET')) return 'Wallet';
  return String(raw).slice(0, 10);
};

interface OrderCardProps {
  item: any;
  index: number;
  onView: (o: any) => void;
  onReorder: (o: any) => void;
  onTrack?: (o: any) => void;
}

const OrderCard: React.FC<OrderCardProps> = ({
  item,
  index,
  onView,
  onReorder,
  onTrack,
}) => {
  const { tokens, isDark } = useTheme();
  const { isSmallPhone, fs } = useResponsive();
  const cfg = getStatusConfig(item);
  const { date } = formatDateTime(item.created_at ?? item.CreatedAt);
  const isActiveOrder = cfg.label === 'Processing' || cfg.label === 'Pending';

  const itemsList = extractOrderItems(item);
  const thumbs = itemsList.slice(0, 3).map(extractItemImage);
  const extraItemsCount = Math.max(0, itemsList.length - 3);
  const productNames = itemsList.map(extractItemName);
  const productSummary =
    productNames.length > 0
      ? productNames.slice(0, 2).join(', ') +
        (productNames.length > 2 ? ` +${productNames.length - 2} more` : '')
      : 'Order details available';

  const totalAmount = parseOrderAmount(item);
  const paymentLabel = extractPaymentLabel(item);
  const invoiceNum = item.invoice_no ?? item.OrderNumber ?? item.id ?? '—';
  const addressSnippet =
    item.delivery_address ||
    item.address?.fullAddress ||
    item.address?.line1 ||
    '';

  const stepIndex =
    typeof item?.stageIndex === 'number'
      ? Math.max(0, Math.min(3, item.stageIndex))
      : cfg.stepIndex;

  return (
    <FadeInSlideView delay={Math.min(index * 45, 220)} style={s.cardOuter}>
      <View
        style={[
          s.card,
          {
            backgroundColor: isDark
              ? 'rgba(11, 19, 38, 0.94)'
              : 'rgba(255, 255, 255, 0.98)',
            borderColor: isActiveOrder
              ? isDark
                ? 'rgba(245, 196, 81, 0.36)'
                : 'rgba(245, 158, 11, 0.38)'
              : tokens.surface.glassBorder,
            shadowColor: isDark ? '#020617' : '#1E3A8A',
          },
        ]}
      >
        {/* Top Status Accent Ribbon */}
        <LinearGradient
          colors={cfg.barColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={s.accentBar}
        />

        {/* Minimal Ticket Header */}
        <View
          style={[
            s.cardHeader,
            {
              backgroundColor: isDark
                ? 'rgba(15, 23, 42, 0.5)'
                : 'rgba(248, 250, 252, 0.85)',
              borderBottomColor: tokens.border.subtle,
            },
          ]}
        >
          <Text
            style={[
              s.orderNumPill,
              { color: tokens.content.primary, fontSize: fs(12.5) },
            ]}
            numberOfLines={1}
          >
            #{invoiceNum}
          </Text>

          <View style={[s.statusBadge, { backgroundColor: cfg.bg }]}>
            {isActiveOrder ? (
              <PulseAuraDot color={cfg.dot} size={6} />
            ) : (
              <View style={[s.statusDot, { backgroundColor: cfg.dot }]} />
            )}
            <Text style={[s.statusText, { color: cfg.color, fontSize: fs(10.5) }]}>
              {cfg.label}
            </Text>
          </View>
        </View>

        {/* Compact Body */}
        <View style={s.cardBody}>
          <View style={s.itemRow}>
            {/* Stacked Product Thumbnails */}
            <View style={s.thumbStack}>
              {thumbs.length > 0 ? (
                thumbs.map((uri, tIdx) => (
                  <View
                    key={`${invoiceNum}-thumb-${tIdx}`}
                    style={[
                      s.thumbFrame,
                      {
                        marginLeft: tIdx === 0 ? 0 : -12,
                        zIndex: 10 - tIdx,
                        borderColor: isDark ? '#0B1326' : '#FFFFFF',
                        backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                      },
                    ]}
                  >
                    <BlurhashImage
                      fallbackUri={getFallbackImage('Order', 'product')}
                      source={{ uri }}
                      style={s.thumbImg}
                      resizeMode="cover"
                    />
                  </View>
                ))
              ) : (
                <View
                  style={[
                    s.thumbFallback,
                    {
                      backgroundColor: isDark
                        ? 'rgba(37, 99, 235, 0.16)'
                        : '#EFF6FF',
                    },
                  ]}
                >
                  <SvkIcon name="bag" size={16} color={tokens.brand.primary} />
                </View>
              )}
              {extraItemsCount > 0 && (
                <View
                  style={[
                    s.thumbExtraBadge,
                    {
                      borderColor: isDark ? '#0B1326' : '#FFFFFF',
                      backgroundColor: isDark ? '#1E3A8A' : '#0F172A',
                    },
                  ]}
                >
                  <Text style={s.thumbExtraText}>+{extraItemsCount}</Text>
                </View>
              )}
            </View>

            <View style={s.itemInfoCol}>
              <Text
                style={[
                  s.productTitle,
                  { color: tokens.content.primary, fontSize: fs(12.5) },
                ]}
                numberOfLines={1}
              >
                {productSummary}
              </Text>
              <Text
                style={[
                  s.itemCountMeta,
                  { color: tokens.content.tertiary, fontSize: fs(10.5) },
                ]}
                numberOfLines={1}
              >
                {[
                  `${itemsList.length} ${itemsList.length === 1 ? 'item' : 'items'}`,
                  paymentLabel,
                  date,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>

            <Text
              style={[
                s.priceValue,
                {
                  color: isDark ? '#93C5FD' : '#1E3A8A',
                  fontSize: fs(isSmallPhone ? 14 : 15.5),
                },
              ]}
            >
              {totalAmount > 0 ? `₹${formatCurrency(totalAmount)}` : '—'}
            </Text>
          </View>

          {addressSnippet ? (
            <View style={s.addressLineRow}>
              <SvkIcon
                name="mapPin"
                size={11}
                color={tokens.content.tertiary}
              />
              <Text
                style={[
                  s.addressLineText,
                  { color: tokens.content.tertiary, fontSize: fs(10.5) },
                ]}
                numberOfLines={1}
              >
                {addressSnippet}
              </Text>
            </View>
          ) : null}

          {/* Ultra-Slim Hairline Fulfillment Rail */}
          {cfg.label !== 'Cancelled' && (
            <View style={s.timelineBox}>
              {TIMELINE_STEPS.map((label, sIdx) => {
                const reached = sIdx <= stepIndex;
                const isCurrent = sIdx === stepIndex && isActiveOrder;
                return (
                  <React.Fragment key={label}>
                    <View style={s.stepNode}>
                      <View
                        style={[
                          s.stepDot,
                          {
                            backgroundColor: reached
                              ? cfg.color
                              : isDark
                              ? 'rgba(148,163,184,0.28)'
                              : '#CBD5E1',
                          },
                          isCurrent && s.stepDotCurrent,
                        ]}
                      />
                      <Text
                        style={[
                          s.stepLabel,
                          {
                            color: reached
                              ? tokens.content.primary
                              : tokens.content.tertiary,
                            fontSize: fs(isSmallPhone ? 8.5 : 9.5),
                          },
                          reached && { fontWeight: '800' },
                        ]}
                      >
                        {label}
                      </Text>
                    </View>
                    {sIdx < TIMELINE_STEPS.length - 1 && (
                      <View
                        style={[
                          s.stepLine,
                          {
                            backgroundColor:
                              sIdx < stepIndex
                                ? cfg.color
                                : isDark
                                ? 'rgba(148,163,184,0.2)'
                                : '#CBD5E1',
                          },
                        ]}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </View>
          )}
        </View>

        {/* Perforated Ticket Divider with Side Notches */}
        <View style={s.ticketDividerWrap}>
          <View
            style={[
              s.ticketNotch,
              s.ticketNotchLeft,
              {
                backgroundColor: isDark
                  ? BRAND_COLORS.navy
                  : BRAND_COLORS.lightBase,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          />
          <View
            style={[
              s.cardDividerDashed,
              { borderColor: tokens.border.subtle },
            ]}
          />
          <View
            style={[
              s.ticketNotch,
              s.ticketNotchRight,
              {
                backgroundColor: isDark
                  ? BRAND_COLORS.navy
                  : BRAND_COLORS.lightBase,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          />
        </View>
        <View style={s.cardActions}>
          <ScalePressable style={s.actionFlex} onPress={() => onView(item)}>
            <View
              style={[
                s.btnSecondary,
                {
                  borderColor: tokens.border.strong,
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.05)'
                    : '#F8FAFC',
                },
              ]}
            >
              <Text
                style={[
                  s.btnSecondaryText,
                  { color: tokens.content.primary, fontSize: fs(12.5) },
                ]}
              >
                Details
              </Text>
              <SvkIcon
                name="chevronRight"
                size={13}
                color={tokens.content.secondary}
              />
            </View>
          </ScalePressable>

          {isActiveOrder && onTrack ? (
            <ScalePressable style={s.actionFlex} onPress={() => onTrack(item)}>
              <LinearGradient
                colors={[BRAND_COLORS.primary, BRAND_COLORS.primaryDeep]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.btnPrimary}
              >
                <SvkIcon name="truck" size={14} color="#FFFFFF" />
                <Text style={[s.btnPrimaryText, { fontSize: fs(12.5) }]}>
                  Track Live
                </Text>
              </LinearGradient>
            </ScalePressable>
          ) : (
            <ScalePressable style={s.actionFlex} onPress={() => onReorder(item)}>
              <LinearGradient
                colors={['#1E3A8A', '#1E3A8A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.btnPrimary}
              >
                <SvkIcon name="refreshCw" size={13} color="#FFFFFF" />
                <Text style={[s.btnPrimaryText, { fontSize: fs(12.5) }]}>
                  Reorder
                </Text>
              </LinearGradient>
            </ScalePressable>
          )}
        </View>
      </View>
    </FadeInSlideView>
  );
};

const MyOrdersScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { maxContentWidth, contentPadding, isTablet, isSmallPhone, fs } =
    useResponsive();

  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const heroShimmerX = useSharedValue(-180);

  useEffect(() => {
    heroShimmerX.value = withRepeat(
      withTiming(460, { duration: 2800, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
  }, [heroShimmerX]);

  const heroShimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: heroShimmerX.value }, { skewX: '-22deg' }],
  }));

  const fetchMyOrders = useCallback(async (isPull = false) => {
    const access = await authorizeClientFlow('Orders', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      setLoading(false);
      setRefreshing(false);
      Toast.show(access.reason || 'Orders access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    try {
      if (!isPull) setLoading(true);
      const [localList, response] = await Promise.all([
        getLocalOrders(),
        getData('/orders').catch(() => null),
      ]);
      const remoteData = response?.status
        ? response.data?.data ?? response.data ?? []
        : [];
      const remoteArr = Array.isArray(remoteData) ? remoteData : [];
      const mappedLocal = localList.map(lo => ({
        ...lo,
        Id: lo.id,
        OrderNumber: lo.orderNumber,
        invoice_no: lo.invoice_no,
        total_amount: lo.totalAmount,
        created_at: lo.createdAt,
        delivery_address: lo.address?.fullAddress,
        orderItems: lo.items.map(it => ({
          ProductId: it.id,
          ProductName: it.name,
          Quantity: it.quantity,
          Price: it.price,
          product: it,
        })),
      }));
      const seenNums = new Set(mappedLocal.map(m => String(m.orderNumber)));
      const merged = [
        ...mappedLocal,
        ...remoteArr.filter(
          (r: any) =>
            !seenNums.has(String(r.invoice_no || r.OrderNumber || r.id || '')),
        ),
      ];
      setMyOrders(merged);
    } catch {
      if (__DEV__) {
        console.warn('MyOrders fetch failed');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMyOrders(myOrders.length > 0);
    }, [fetchMyOrders, myOrders.length]),
  );

  const metrics = useMemo(() => {
    let delivered = 0;
    let active = 0;
    let cancelled = 0;
    let totalSpend = 0;
    let firstActiveOrder: any = null;

    for (const ord of myOrders) {
      const lbl = getStatusConfig(ord).label;
      if (lbl === 'Delivered') delivered += 1;
      else if (lbl === 'Processing' || lbl === 'Pending') {
        active += 1;
        if (!firstActiveOrder) firstActiveOrder = ord;
      } else if (lbl === 'Cancelled') cancelled += 1;
      if (lbl !== 'Cancelled') {
        totalSpend += parseOrderAmount(ord);
      }
    }
    return { delivered, active, cancelled, totalSpend, firstActiveOrder };
  }, [myOrders]);

  const filterTabs = useMemo(
    () => [
      { key: 'All', count: myOrders.length, dot: tokens.brand.primary },
      { key: 'Processing', count: metrics.active, dot: '#F59E0B' },
      { key: 'Delivered', count: metrics.delivered, dot: '#10B981' },
      { key: 'Cancelled', count: metrics.cancelled, dot: '#EF4444' },
    ],
    [myOrders.length, metrics.active, metrics.delivered, metrics.cancelled, tokens.brand.primary],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myOrders.filter(o => {
      const lbl = getStatusConfig(o).label;
      const matchesTab =
        activeFilter === 'All' ||
        (activeFilter === 'Processing'
          ? lbl === 'Processing' || lbl === 'Pending'
          : lbl === activeFilter);
      if (!matchesTab) return false;
      if (!q) return true;
      const inv = String(o.invoice_no ?? o.OrderNumber ?? o.id ?? '').toLowerCase();
      if (inv.includes(q)) return true;
      return extractOrderItems(o).some(oi =>
        extractItemName(oi).toLowerCase().includes(q),
      );
    });
  }, [myOrders, activeFilter, searchQuery]);

  const handleReorder = useCallback(
    async (o: any) => {
      try {
        const orderItems = extractOrderItems(o);
        if (orderItems.length === 0) {
          Toast.show('No items found in this order', {
            duration: Toast.durations.SHORT,
          });
          return;
        }
        const reorderItems = orderItems.map((oi: any) => {
          const pName = extractItemName(oi);
          const pImage =
            oi.product?.image ||
            oi.ProductImage?.ImageName ||
            oi.Products?.ProductImages?.[0]?.ImagePath;
          return {
            id: oi.product_id || oi.ProductId || oi.id,
            variantId: oi.ProductVariantId,
            name: pName,
            variantCode: oi.ProductVariants?.VariantCode ?? '',
            points: oi.price || oi.UnitPrice || oi.Price || 0,
            images: pImage ? [pImage] : [],
          };
        });
        await setAsyncData('cart_items', reorderItems);
        const cartNormalized = reorderItems.map((ri: any) => ({
          id: Number(ri.id),
          product_id: Number(ri.id),
          name: ri.name,
          title: ri.name,
          price: parseFloat(String(ri.points ?? 0)) || 0,
          quantity: 1,
          image: ri.images?.[0] || '',
        }));
        await setAsyncData('cart', cartNormalized);
        emitCartUpdate(cartNormalized);
        navigation?.navigate('PlaceOrder');
      } catch {
        if (__DEV__) {
          console.warn('Reorder error');
        }
        Toast.show('Failed to reorder', {
          duration: Toast.durations.SHORT,
        });
      }
    },
    [navigation],
  );

  const renderListHeader = () => (
    <View style={s.headerSection}>
      {/* Luxury Sapphire Hero Summary Card */}
      {myOrders.length > 0 && (
        <FadeInSlideView delay={20}>
          <LinearGradient
            colors={['#081430', '#132B66', '#1E3A8A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.heroCard}
          >
            <Animated.View
              pointerEvents="none"
              style={[s.heroShimmer, heroShimmerStyle]}
            />
            <View style={s.heroOrb} />
            <View style={s.heroTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.heroEyebrow}>SVK CONCIERGE ORDERS</Text>
                <Text
                  style={[
                    s.heroSpend,
                    { fontSize: fs(isSmallPhone ? 24 : 28) },
                  ]}
                >
                  ₹{formatCurrency(metrics.totalSpend)}
                </Text>
                <Text style={s.heroSub}>Lifetime order value</Text>
              </View>
              <View style={s.heroCountCircle}>
                <Text style={s.heroCountNum}>{myOrders.length}</Text>
                <Text style={s.heroCountLabel}>ORDERS</Text>
              </View>
            </View>

            <View style={s.heroKpiRow}>
              <View style={s.heroKpiPill}>
                <View style={[s.kpiDot, { backgroundColor: '#10B981' }]} />
                <Text style={s.heroKpiText}>
                  {metrics.delivered} Delivered
                </Text>
              </View>
              <View style={s.heroKpiPill}>
                <View style={[s.kpiDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={s.heroKpiText}>{metrics.active} Active</Text>
              </View>
              {metrics.cancelled > 0 && (
                <View style={s.heroKpiPill}>
                  <View style={[s.kpiDot, { backgroundColor: '#EF4444' }]} />
                  <Text style={s.heroKpiText}>
                    {metrics.cancelled} Cancelled
                  </Text>
                </View>
              )}
            </View>

            {metrics.firstActiveOrder && (
              <ScalePressable
                onPress={() =>
                  navigation?.navigate('OrderTracking', {
                    order: metrics.firstActiveOrder,
                    orderId:
                      metrics.firstActiveOrder.invoice_no ??
                      metrics.firstActiveOrder.OrderNumber ??
                      metrics.firstActiveOrder.id,
                  })
                }
              >
                <View style={s.liveBanner}>
                  <PulseAuraDot color="#34D399" size={7} />
                  <Text style={s.liveBannerText} numberOfLines={1}>
                    Active order #
                    {metrics.firstActiveOrder.invoice_no ??
                      metrics.firstActiveOrder.OrderNumber ??
                      metrics.firstActiveOrder.id}{' '}
                    in progress
                  </Text>
                  <Text style={s.liveBannerCta}>Track Live →</Text>
                </View>
              </ScalePressable>
            )}
          </LinearGradient>
        </FadeInSlideView>
      )}

      {/* Search Bar */}
      <FadeInSlideView delay={35}>
        <View
          style={[
            s.searchWrap,
            {
              backgroundColor: isDark
                ? 'rgba(15, 23, 42, 0.85)'
                : 'rgba(255, 255, 255, 0.94)',
              borderColor: tokens.surface.glassBorder,
            },
          ]}
        >
          <SvkIcon name="search" size={16} color={tokens.content.tertiary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search order ID or item name..."
            placeholderTextColor={tokens.content.tertiary}
            style={[
              s.searchInput,
              { color: tokens.content.primary, fontSize: fs(13) },
            ]}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
              <SvkIcon name="close" size={15} color={tokens.content.tertiary} />
            </TouchableOpacity>
          )}
        </View>
      </FadeInSlideView>

      {/* Scrollable Filter Chips with Counts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.filterRail}
      >
        {filterTabs.map(tab => {
          const isActive = tab.key === activeFilter;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.82}
              onPress={() => setActiveFilter(tab.key)}
              style={[
                s.filterPill,
                {
                  backgroundColor: isActive
                    ? tokens.brand.primary
                    : isDark
                    ? 'rgba(15, 23, 42, 0.8)'
                    : '#FFFFFF',
                  borderColor: isActive
                    ? tokens.brand.primary
                    : tokens.surface.glassBorder,
                },
              ]}
            >
              <View
                style={[
                  s.filterDot,
                  { backgroundColor: isActive ? '#F5C451' : tab.dot },
                ]}
              />
              <Text
                style={[
                  s.filterText,
                  {
                    color: isActive ? '#FFFFFF' : tokens.content.secondary,
                    fontSize: fs(12.5),
                  },
                ]}
              >
                {tab.key}
              </Text>
              <View
                style={[
                  s.filterCountBadge,
                  {
                    backgroundColor: isActive
                      ? 'rgba(255,255,255,0.2)'
                      : isDark
                      ? 'rgba(255,255,255,0.08)'
                      : '#F1F5F9',
                  },
                ]}
              >
                <Text
                  style={[
                    s.filterCountText,
                    { color: isActive ? '#FFFFFF' : tokens.content.primary },
                  ]}
                >
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="My Orders"
        subtitle="Track deliveries, invoices & instant reorder"
        right={
          <View style={[s.countBadge, { backgroundColor: tokens.brand.gold }]}>
            <Text style={s.countText}>{myOrders.length}</Text>
          </View>
        }
      />

      {loading ? (
        <View style={s.center}>
          <SvkLoader variant="section" size="lg" label="Loading your orders…" />
        </View>
      ) : (
        <FlatList
          key={isTablet ? 'orders-2col' : 'orders-1col'}
          numColumns={isTablet ? 2 : 1}
          columnWrapperStyle={isTablet ? s.tabletRow : undefined}
          data={filtered}
          keyExtractor={(item, index) => String(item.id ?? item.Id ?? index)}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={
            <View style={s.emptyWrap}>
              <EmptyState
                type="orders"
                title="No Orders Found"
                subtitle={
                  searchQuery.trim()
                    ? 'No orders matched your search.'
                    : activeFilter !== 'All'
                    ? 'Try switching to another status filter.'
                    : 'Explore our collection and place your first order.'
                }
              />
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchMyOrders(true);
              }}
              tintColor={tokens.brand.primary}
              colors={[tokens.brand.primary, tokens.brand.gold]}
            />
          }
          renderItem={({ item, index }) => (
            <OrderCard
              item={item}
              index={index}
              onView={o => navigation?.navigate('ViewOrder', { order: o })}
              onTrack={o =>
                navigation?.navigate('OrderTracking', {
                  order: o,
                  orderId: o.invoice_no ?? o.OrderNumber ?? o.id,
                })
              }
              onReorder={handleReorder}
            />
          )}
          contentContainerStyle={[
            s.listContent,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 115,
              maxWidth: maxContentWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
        />
      )}
    </MovingBackground>
  );
};

export default MyOrdersScreen;

const s = StyleSheet.create({
  root: { flex: 1 },
  countBadge: {
    borderRadius: 12,
    minWidth: 30,
    height: 28,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countText: { fontSize: 12.5, fontWeight: '900', color: '#050816' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  emptyWrap: { paddingVertical: 48, alignItems: 'center' },
  listContent: { gap: 14, paddingTop: 10 },
  tabletRow: { gap: 14 },
  headerSection: { gap: 12, marginBottom: 4 },

  heroCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(245, 196, 81, 0.34)',
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#081430',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  heroOrb: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(245, 196, 81, 0.12)',
    top: -65,
    right: -45,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroEyebrow: {
    color: '#F5C451',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  heroSpend: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginTop: 4,
  },
  heroSub: {
    color: '#BFDBFE',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  heroCountCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 196, 81, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCountNum: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  heroCountLabel: {
    color: '#FDE68A',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
  heroKpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  heroKpiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  kpiDot: { width: 7, height: 7, borderRadius: 3.5 },
  heroKpiText: { color: '#F1F5F9', fontSize: 11.5, fontWeight: '700' },
  liveBanner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.42)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  liveBannerText: {
    flex: 1,
    color: '#ECFDF5',
    fontSize: 11.5,
    fontWeight: '700',
  },
  liveBannerCta: {
    color: '#F5C451',
    fontSize: 11.5,
    fontWeight: '900',
  },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontWeight: '600',
  },

  filterRail: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterDot: { width: 6, height: 6, borderRadius: 3 },
  filterText: { fontWeight: '700' },
  filterCountBadge: {
    minWidth: 22,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterCountText: {
    fontSize: 10.5,
    fontWeight: '800',
  },

  cardOuter: { flex: 1 },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  accentBar: { height: 3, width: '100%' },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  cardHeaderLeft: { flex: 1, gap: 2 },
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'wrap',
  },
  orderNumPill: { fontWeight: '900', letterSpacing: 0.2 },
  paymentChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  paymentChipText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cardDateSub: { fontWeight: '600' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontWeight: '800' },

  cardBody: {
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 7,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumbStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbFrame: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  thumbImg: { width: '100%', height: '100%' },
  thumbFallback: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbExtraBadge: {
    marginLeft: -12,
    zIndex: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbExtraText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  itemInfoCol: { flex: 1, gap: 2 },
  productTitle: { fontWeight: '800', lineHeight: 17 },
  itemCountMeta: { fontWeight: '600' },
  priceCol: { alignItems: 'flex-end' },
  priceCaption: { fontWeight: '800', letterSpacing: 0.7 },
  priceValue: { fontWeight: '900', marginTop: 1 },

  addressLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  addressLineText: { flex: 1, fontWeight: '600' },

  timelineBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingTop: 4,
    paddingBottom: 2,
  },
  stepNode: {
    alignItems: 'center',
    gap: 3,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepDotCurrent: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stepLabel: {
    fontWeight: '600',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginHorizontal: 4,
    marginBottom: 13,
    borderRadius: 1,
  },

  cardDivider: { height: 1, marginHorizontal: 15 },
  ticketDividerWrap: {
    height: 16,
    justifyContent: 'center',
    position: 'relative',
  },
  cardDividerDashed: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    marginHorizontal: 18,
  },
  ticketNotch: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1,
  },
  ticketNotchLeft: {
    left: -8,
  },
  ticketNotchRight: {
    right: -8,
  },
  heroShimmer: {
    position: 'absolute',
    top: -30,
    bottom: -30,
    left: 0,
    width: 82,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardActions: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 10, paddingTop: 2, gap: 8 },
  actionFlex: { flex: 1 },
  btnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 11,
    height: 36,
    borderWidth: 1,
  },
  btnSecondaryText: { fontWeight: '800' },
  btnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 11,
    height: 36,
  },
  btnPrimaryText: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
