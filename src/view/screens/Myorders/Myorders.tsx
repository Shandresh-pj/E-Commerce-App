import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StatusBar,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getData } from '../../../shared/services/main-service';
import { setAsyncData } from '../../../shared/utils/storage';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { EmptyState } from '../../../design-system/components/EmptyState';
import {
  FadeInSlideView,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';

const STATUS_CONFIG: Record<
  number,
  { label: string; color: string; bg: string; dot: string }
> = {
  27: {
    label: 'Processing',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.14)',
    dot: '#F59E0B',
  },
  28: {
    label: 'Delivered',
    color: '#10B981',
    bg: 'rgba(16, 185, 129, 0.14)',
    dot: '#10B981',
  },
  29: {
    label: 'Cancelled',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    dot: '#EF4444',
  },
};

const DEFAULT_STATUS = {
  label: 'Pending',
  color: '#64748B',
  bg: 'rgba(100, 116, 139, 0.14)',
  dot: '#64748B',
};

const formatDateTime = (isoString: string) => {
  if (!isoString) return { date: '—', time: '—' };
  const d = new Date(isoString);
  const date = d.toLocaleDateString('en-IN', {
    weekday: 'short',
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

const formatCurrency = (amount: string | number) => {
  const num = parseFloat(String(amount));
  return `${num.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
};

const getStatusConfig = (item: any) => {
  if (item.StatusId !== undefined && STATUS_CONFIG[item.StatusId]) {
    return STATUS_CONFIG[item.StatusId];
  }
  const statusStr = String(item.status || item.StatusName || '').toUpperCase();
  if (statusStr === 'DELIVERED' || statusStr === 'SUCCESS')
    return STATUS_CONFIG[28];
  if (statusStr === 'CANCELLED' || statusStr === 'FAILED')
    return STATUS_CONFIG[29];
  if (statusStr === 'PROCESSING' || statusStr === 'PENDING')
    return STATUS_CONFIG[27];
  return DEFAULT_STATUS;
};

const OrderCard = ({ item, index, onView, onReorder }: any) => {
  const { tokens, isDark } = useTheme();
  const cfg = getStatusConfig(item);
  const { date, time } = formatDateTime(item.created_at ?? item.CreatedAt);

  const productNames =
    (item.items ?? item.OrderItems)?.map(
      (oi: any) =>
        oi.product?.name ||
        oi.ProductTranslations?.[0]?.Name ||
        oi.Products?.ProductTranslation?.Name ||
        'Unknown Product',
    ) ?? [];
  const productSummary =
    productNames.length > 0
      ? productNames.slice(0, 2).join(', ') +
        (productNames.length > 2 ? ` +${productNames.length - 2} more` : '')
      : 'No items';

  const totalAmount = item.total ?? item.TotalPoints ?? 'N/A';

  return (
    <FadeInSlideView delay={index * 45} style={{ flex: 1 }}>
      <View
        style={[
          s.card,
          {
            backgroundColor: tokens.surface.glassStrong,
            borderColor: tokens.surface.glassBorder,
          },
        ]}
      >
        <View
          style={[
            s.cardDateRow,
            { backgroundColor: isDark ? '#0A1229' : '#0B1220' },
          ]}
        >
          <SvkIcon name="clock" size={14} color="#F6C453" />
          <Text style={s.cardDate}>{date}</Text>
          <Text style={s.cardTime}>{time}</Text>
        </View>

        <View style={s.cardBody}>
          <View style={s.infoRow}>
            <Text style={[s.infoLabel, { color: tokens.content.tertiary }]}>
              Order ID
            </Text>
            <Text style={[s.infoValue, { color: tokens.content.primary }]}>
              {item.invoice_no ?? item.OrderNumber}
            </Text>
          </View>
          <View style={s.infoRow}>
            <Text style={[s.infoLabel, { color: tokens.content.tertiary }]}>
              Items
            </Text>
            <Text
              style={[
                s.infoValue,
                { color: tokens.content.primary, flex: 1, textAlign: 'right' },
              ]}
              numberOfLines={1}
            >
              {productSummary}
            </Text>
          </View>
          <View style={s.infoRow}>
            <Text style={[s.infoLabel, { color: tokens.content.tertiary }]}>
              Total Price
            </Text>
            <Text style={[s.infoValuePrice, { color: tokens.content.brand }]}>
              {totalAmount > 0 || parseFloat(totalAmount) > 0
                ? `₹${formatCurrency(totalAmount)}`
                : 'N/A'}
            </Text>
          </View>
          <View style={s.infoRow}>
            <Text style={[s.infoLabel, { color: tokens.content.tertiary }]}>
              Status
            </Text>
            <View style={[s.statusBadge, { backgroundColor: cfg.bg }]}>
              <View style={[s.statusDot, { backgroundColor: cfg.dot }]} />
              <Text style={[s.statusText, { color: cfg.color }]}>
                {cfg.label}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[s.cardDivider, { backgroundColor: tokens.border.subtle }]}
        />

        <View style={s.cardActions}>
          <ScalePressable style={{ flex: 1 }} onPress={() => onView(item)}>
            <View
              style={[
                s.btnView,
                {
                  borderColor: tokens.border.strong,
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : tokens.surface.secondary,
                },
              ]}
            >
              <Text style={[s.btnViewText, { color: tokens.content.primary }]}>
                View Order
              </Text>
            </View>
          </ScalePressable>
          <ScalePressable style={{ flex: 1 }} onPress={() => onReorder(item)}>
            <View
              style={[s.btnReorder, { backgroundColor: tokens.brand.primary }]}
            >
              <Text style={s.btnReorderText}>Reorder</Text>
            </View>
          </ScalePressable>
        </View>
      </View>
    </FadeInSlideView>
  );
};

const MyOrdersScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { maxContentWidth, contentPadding, isTablet } = useResponsive();

  const [activeFilter, setActiveFilter] = useState('All');
  const [myOrders, setMyOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const filters = ['All', 'Processing', 'Delivered', 'Cancelled'];

  useEffect(() => {
    fetchMyOrders();
  }, []);

  const fetchMyOrders = async () => {
    try {
      setLoading(true);
      const response = await getData('/orders');
      if (response && response.status) {
        const data = response.data?.data ?? response.data ?? [];
        setMyOrders(Array.isArray(data) ? data : []);
      }
    } catch {
      if (__DEV__) {
        console.warn('MyOrders fetch failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const filtered =
    activeFilter === 'All'
      ? myOrders
      : myOrders.filter(o => {
          const cfg = getStatusConfig(o);
          return cfg?.label === activeFilter;
        });

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="My Orders"
        right={
          <View style={[s.countBadge, { backgroundColor: tokens.brand.gold }]}>
            <Text style={s.countText}>{myOrders.length}</Text>
          </View>
        }
      />

      {/* Filter Pills */}
      <FadeInSlideView
        delay={40}
        direction="left"
        distance={14}
        style={[
          s.filterRow,
          {
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        {filters.map(f => {
          const isActive = f === activeFilter;
          const cfg = Object.values(STATUS_CONFIG).find(sc => sc.label === f);
          return (
            <TouchableOpacity
              key={f}
              style={[
                s.filterPill,
                {
                  backgroundColor: isActive
                    ? tokens.brand.primary
                    : tokens.surface.glassStrong,
                  borderColor: isActive
                    ? tokens.brand.primary
                    : tokens.surface.glassBorder,
                },
              ]}
              onPress={() => setActiveFilter(f)}
              activeOpacity={0.8}
            >
              {cfg && isActive && (
                <View style={[s.filterDot, { backgroundColor: cfg.dot }]} />
              )}
              <Text
                style={[
                  s.filterText,
                  { color: isActive ? '#FFFFFF' : tokens.content.secondary },
                ]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          );
        })}
      </FadeInSlideView>

      {loading ? (
        <View style={s.center}>
          <SvkLoader variant="section" size="lg" label="Loading orders…" />
        </View>
      ) : filtered.length === 0 ? (
        <View style={s.center}>
          <EmptyState
            type="orders"
            title="No Orders Found"
            subtitle={
              activeFilter !== 'All'
                ? 'Try another filter'
                : 'Explore our collection and place your first order.'
            }
          />
        </View>
      ) : (
        <FlatList
          key={isTablet ? 'orders-2col' : 'orders-1col'}
          numColumns={isTablet ? 2 : 1}
          columnWrapperStyle={isTablet ? { gap: 12 } : undefined}
          data={filtered}
          keyExtractor={(item, index) => String(item.id ?? item.Id ?? index)}
          renderItem={({ item, index }) => (
            <OrderCard
              item={item}
              index={index}
              onView={(o: any) =>
                navigation?.navigate('ViewOrder', { order: o })
              }
              onReorder={async (o: any) => {
                try {
                  const orderItems = o.items ?? o.OrderItems;
                  if (!orderItems || orderItems.length === 0) {
                    Toast.show('No items found in this order', {
                      duration: Toast.durations.SHORT,
                    });
                    return;
                  }
                  const reorderItems = orderItems.map((oi: any) => {
                    const pName =
                      oi.product?.name ||
                      oi.ProductTranslations?.[0]?.Name ||
                      oi.Products?.ProductTranslation?.Name ||
                      'Unknown Product';
                    const pImage =
                      oi.product?.image ||
                      oi.ProductImage?.ImageName ||
                      oi.Products?.ProductImages?.[0]?.ImagePath;
                    return {
                      id: oi.product_id || oi.ProductId,
                      variantId: oi.ProductVariantId,
                      name: pName,
                      variantCode: oi.ProductVariants?.VariantCode ?? '',
                      points: oi.price || oi.UnitPrice || 0,
                      images: pImage ? [pImage] : [],
                    };
                  });
                  await setAsyncData('cart_items', reorderItems);
                  navigation?.navigate('PlaceOrder');
                } catch {
                  if (__DEV__) {
                    console.warn('Reorder error');
                  }
                  Toast.show('Failed to reorder', {
                    duration: Toast.durations.SHORT,
                  });
                }
              }}
            />
          )}
          contentContainerStyle={[
            s.listContent,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 36,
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
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 12,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterDot: { width: 6, height: 6, borderRadius: 3 },
  filterText: { fontSize: 12.5, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 10 },
  loadingText: { fontSize: 14, fontWeight: '600' },
  listContent: { gap: 12, paddingTop: 4 },
  card: {
    borderWidth: 1.2,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  cardDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  cardDate: { fontSize: 12.5, fontWeight: '700', color: '#FFFFFF', flex: 1 },
  cardTime: { fontSize: 11, color: 'rgba(255,255,255,0.65)' },
  cardBody: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoLabel: { fontSize: 12.5, fontWeight: '600' },
  infoValue: { fontSize: 13, fontWeight: '700', maxWidth: '65%' },
  infoValuePrice: { fontSize: 15, fontWeight: '900' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontWeight: '800' },
  cardDivider: { height: 1, marginHorizontal: 16 },
  cardActions: { flexDirection: 'row', padding: 14, gap: 10 },
  btnView: {
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
    borderWidth: 1.2,
  },
  btnViewText: { fontSize: 13, fontWeight: '700' },
  btnReorder: {
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  btnReorderText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
});
