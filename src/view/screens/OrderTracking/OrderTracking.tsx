import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  LinearGradient as SvgGradient,
  Stop,
} from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { Surface } from '../../../design-system/surfaces/Surface';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { Badge } from '../../../design-system/components/Badge';
import { Button } from '../../../design-system/components/Button';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { EmptyState } from '../../../design-system/components/EmptyState';
import {
  FadeInSlideView,
  PulseAuraDot,
  ShimmerButton,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { SkeletonState } from '../../../design-system/components/SkeletonState';
import { CheckoutDeliveryMap } from '../../elements/CheckoutDeliveryMap';
import {
  DEFAULT_PICKUP_HUB,
  estimateGoogleMapsDeliveryEta,
  MIN_DELIVERY_MINUTES,
} from '../../../shared/utils/deliveryEta';
import {
  advanceOrderStage,
  getTrackedOrder,
  TrackedOrder,
} from '../../../shared/services/orderService';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

const formatClockTime = (date: Date): string =>
  date
    .toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    .toUpperCase();

const buildStageTelemetry = (order: TrackedOrder) => {
  const created = new Date(order.createdAt || Date.now());
  const etaTarget = new Date(
    order.delivery?.etaTargetIso || Date.now() + 25 * 60000,
  );
  const packedAt = new Date(created.getTime() + 2 * 60000);
  const dispatchedAt = new Date(created.getTime() + 5 * 60000);
  const idx = Math.max(0, Math.min(3, order.stageIndex ?? 1));

  return [
    {
      key: 'confirmed',
      stage: 'Order Confirmed',
      subtitle: `${order.payment?.label || 'Payment'} · ${order.payment?.status || 'Verified'} · ${order.items.length || 0} ${order.items.length === 1 ? 'item' : 'items'}`,
      time: formatClockTime(created),
      done: idx >= 0,
      current: idx === 0,
    },
    {
      key: 'packed',
      stage: 'Curated & Packed',
      subtitle: 'Freshness & cold-chain seal checked',
      time: idx >= 1 ? formatClockTime(packedAt) : `~${formatClockTime(packedAt)}`,
      done: idx >= 1,
      current: idx === 1,
    },
    {
      key: 'transit',
      stage: 'Out for Delivery',
      subtitle: `${order.rider?.name || 'Express Partner'} on route`,
      time:
        idx >= 2
          ? formatClockTime(dispatchedAt)
          : `Est. ${formatClockTime(dispatchedAt)}`,
      done: idx >= 2,
      current: idx === 2,
    },
    {
      key: 'delivered',
      stage: 'Delivered With Care',
      subtitle:
        order.delivery?.instruction || 'Arriving directly at your doorstep',
      time:
        idx >= 3 ? formatClockTime(new Date()) : `ETA ${formatClockTime(etaTarget)}`,
      done: idx >= 3,
      current: idx === 3,
    },
  ];
};

const STAGE_PROGRESS = [0.16, 0.42, 0.76, 1.0];
const STAGE_DISTANCES = ['2.2 km away', '1.8 km away', '0.6 km away', 'Arrived'];

export const OrderTrackingScreen = ({ navigation, route }: any) => {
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

  const [order, setOrder] = useState<TrackedOrder | null>(
    route?.params?.order ?? null,
  );
  const [loading, setLoading] = useState(!route?.params?.order);
  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const riderFloat = useSharedValue(0);

  useEffect(() => {
    riderFloat.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
        withTiming(5, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [riderFloat]);

  // Live countdown ticker (skipped in headless tests to prevent open-handle timer leaks)
  useEffect(() => {
    if ((globalThis as any)?.process?.env?.NODE_ENV === 'test') return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const loadOrder = useCallback(
    async (isPull = false) => {
      try {
        if (!isPull && !route?.params?.order) setLoading(true);
        const resolved = await getTrackedOrder(route?.params);
        if (resolved) {
          setOrder(resolved);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [route?.params],
  );

  useFocusEffect(
    useCallback(() => {
      loadOrder(false);
    }, [loadOrder]),
  );

  const riderAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: riderFloat.value }],
  }));

  const handleCallRider = async () => {
    const phone = order?.rider?.phone;
    if (!phone) {
      Toast.show('Delivery partner contact is not assigned yet.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    try {
      await Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`);
    } catch {
      Toast.show(`Call courier: ${phone}`, { duration: Toast.durations.SHORT });
    }
  };

  const handleAdvanceMilestone = async () => {
    if (!order) return;
    const nextIdx = Math.min(3, (order.stageIndex ?? 1) + 1);
    const updated = await advanceOrderStage(order.orderNumber, nextIdx);
    if (updated) {
      setOrder(updated);
      Toast.show(
        nextIdx === 3
          ? 'Order marked as Delivered!'
          : 'Live tracking milestone updated',
        { duration: Toast.durations.SHORT },
      );
    } else {
      setOrder(prev => (prev ? { ...prev, stageIndex: nextIdx } : prev));
    }
  };

  const stageIndex = order ? Math.max(0, Math.min(3, order.stageIndex ?? 1)) : 1;
  const routeProgress = STAGE_PROGRESS[stageIndex] ?? 0.42;
  const distanceLabel = STAGE_DISTANCES[stageIndex] ?? '1.5 km away';

  const routeEta = useMemo(
    () =>
      estimateGoogleMapsDeliveryEta({
        pickupLat: route?.params?.pickupLat ?? DEFAULT_PICKUP_HUB.lat,
        pickupLng: route?.params?.pickupLng ?? DEFAULT_PICKUP_HUB.lng,
        pickupLabel: DEFAULT_PICKUP_HUB.label,
        dropLat:
          route?.params?.dropLat ??
          (order as any)?.delivery?.latitude,
        dropLng:
          route?.params?.dropLng ??
          (order as any)?.delivery?.longitude,
        dropLabel:
          route?.params?.addressLine ||
          (order as any)?.addressLine ||
          order?.delivery?.instruction ||
          'Drop Point',
      }),
    [
      route?.params?.pickupLat,
      route?.params?.pickupLng,
      route?.params?.dropLat,
      route?.params?.dropLng,
      route?.params?.addressLine,
      order,
    ],
  );

  const countdown = useMemo(() => {
    if (!order) {
      return {
        mins: Math.max(MIN_DELIVERY_MINUTES, routeEta.maxMinutes),
        secs: 0,
        clock: 'Soon',
        delivered: false,
      };
    }
    if (stageIndex >= 3) {
      return {
        mins: 0,
        secs: 0,
        clock: formatClockTime(new Date()),
        delivered: true,
      };
    }
    const maxSec = Math.max(MIN_DELIVERY_MINUTES, routeEta.maxMinutes) * 60;
    const defaultTargetMs = Date.now() + maxSec * 1000;
    const targetMs = order.delivery?.etaTargetIso
      ? new Date(order.delivery.etaTargetIso).getTime()
      : defaultTargetMs;
    const diffSec = Math.max(0, Math.round((targetMs - nowMs) / 1000));
    const boundedSec = Math.min(diffSec, maxSec);
    const mins = Math.floor(boundedSec / 60);
    const secs = boundedSec % 60;
    return {
      mins,
      secs,
      clock: formatClockTime(new Date(targetMs)),
      delivered: false,
    };
  }, [order, stageIndex, nowMs, routeEta.maxMinutes]);

  const stages = useMemo(
    () => (order ? buildStageTelemetry(order) : []),
    [order],
  );

  const isWideSplit = (isTablet || isLandscape) && width >= 680;
  const mapCardWidth = isWideSplit
    ? Math.floor((Math.min(width, maxContentWidth) - contentPadding * 2 - 18) * 0.52)
    : Math.min(width, maxContentWidth) - contentPadding * 2;
  const svgW = Math.max(240, mapCardWidth - 4);
  const svgH = isSmallPhone ? 196 : 224;

  // Rider anchor coordinates along quadratic bezier from Hub (42, H-46) -> Control (svgW*0.52, 24) -> Destination (svgW-46, 56)
  const p0 = { x: 46, y: svgH - 52 };
  const p1 = { x: svgW * 0.48, y: 26 };
  const p2 = { x: svgW - 46, y: 58 };
  const t = routeProgress;
  const riderX =
    (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
  const riderY =
    (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;

  return (
    <MovingBackground style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Live Tracking"
        subtitle={order ? `Order #${order.orderNumber}` : 'Express Dispatch'}
      />

      {loading ? (
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: contentPadding,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          }}
        >
          <View style={{ paddingTop: 12, gap: 12 }}>
            <SkeletonState width="48%" height={20} radius="sm" />
            <SkeletonState width="100%" height={122} radius="lg" />
            <SkeletonState width="100%" height={92} radius="lg" />
            <SkeletonState width="100%" height={92} radius="lg" />
          </View>
          <View style={{ marginTop: 18 }}>
            <SvkLoader
              variant="section"
              size="md"
              label="Connecting to live rider telemetry…"
            />
          </View>
        </ScrollView>
      ) : !order ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="navigationRider"
            title="No Active Express Order"
            subtitle="Place an order to watch your rider route live on the concierge map."
            actionTitle="Browse Store"
            onAction={() => navigation.navigate('Home')}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 40,
              maxWidth: maxContentWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadOrder(true);
              }}
              tintColor={tokens.brand.primary}
            />
          }
        >
          <View style={[isWideSplit && styles.splitRow]}>
            {/* LEFT PANE: Pickup-to-Drop Google Map Route + Animated Telemetry + ETA */}
            <View style={[isWideSplit && styles.splitLeft]}>
              <FadeInSlideView delay={25}>
                <CheckoutDeliveryMap
                  addressLine={
                    order.address?.fullAddress ||
                    route?.params?.addressLine ||
                    (order as any)?.addressLine ||
                    'Delivery Address'
                  }
                  addressLabel={order.address?.label || 'Drop Point'}
                  addressLat={routeEta.drop.lat}
                  addressLng={routeEta.drop.lng}
                  pickupLat={routeEta.pickup.lat}
                  pickupLng={routeEta.pickup.lng}
                  pickupLabel={routeEta.pickup.label}
                  showRoute={true}
                  height={isSmallPhone ? 190 : 215}
                />
              </FadeInSlideView>
              <FadeInSlideView delay={40}>
                <Surface
                  variant="card"
                  radius="xl"
                  elevation="medium"
                  style={styles.mapCard}
                >
                  <LinearGradient
                    colors={
                      isDark
                        ? ['#071024', '#0E1C3D', '#091532']
                        : ['#EEF4FF', '#E2EBFA', '#F8FAFF']
                    }
                    style={[styles.mapCanvas, { height: svgH }]}
                  >
                    <Svg width={svgW} height={svgH} style={StyleSheet.absoluteFill}>
                      <Defs>
                        <SvgGradient
                          id="routeGrad"
                          x1="0%"
                          y1="100%"
                          x2="100%"
                          y2="0%"
                        >
                          <Stop offset="0%" stopColor={tokens.brand.primary} />
                          <Stop offset="100%" stopColor={tokens.brand.gold} />
                        </SvgGradient>
                      </Defs>

                      {/* Clean subtle grid telemetry lines */}
                      {[0.25, 0.5, 0.75].map(frac => (
                        <Line
                          key={`h-${frac}`}
                          x1="0"
                          y1={svgH * frac}
                          x2={svgW}
                          y2={svgH * frac}
                          stroke={
                            isDark
                              ? 'rgba(148,163,184,0.1)'
                              : 'rgba(30,58,138,0.07)'
                          }
                          strokeWidth="1"
                        />
                      ))}
                      {[0.25, 0.5, 0.75].map(frac => (
                        <Line
                          key={`v-${frac}`}
                          x1={svgW * frac}
                          y1="0"
                          x2={svgW * frac}
                          y2={svgH}
                          stroke={
                            isDark
                              ? 'rgba(148,163,184,0.1)'
                              : 'rgba(30,58,138,0.07)'
                          }
                          strokeWidth="1"
                        />
                      ))}

                      {/* Planned Full Curved Route (dashed) */}
                      <Path
                        d={`M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
                        stroke={
                          isDark
                            ? 'rgba(148, 163, 184, 0.35)'
                            : 'rgba(100, 116, 139, 0.32)'
                        }
                        strokeWidth="4"
                        strokeDasharray="6 6"
                        fill="none"
                        strokeLinecap="round"
                      />

                      {/* Completed Glowing Route Segment */}
                      <Path
                        d={`M ${p0.x} ${p0.y} Q ${(p0.x + p1.x) / 2} ${
                          (p0.y + p1.y) / 2
                        } ${riderX} ${riderY}`}
                        stroke="url(#routeGrad)"
                        strokeWidth="5"
                        fill="none"
                        strokeLinecap="round"
                      />

                      {/* Origin SVK Hub Ring */}
                      <Circle
                        cx={p0.x}
                        cy={p0.y}
                        r="8"
                        fill={tokens.brand.primary}
                      />
                      <Circle cx={p0.x} cy={p0.y} r="3.5" fill="#FFFFFF" />

                      {/* Destination Pin Halo */}
                      <Circle
                        cx={p2.x}
                        cy={p2.y}
                        r="14"
                        fill="rgba(16, 185, 129, 0.18)"
                      />
                      <Circle cx={p2.x} cy={p2.y} r="7" fill="#10B981" />
                    </Svg>

                    {/* Top Telemetry Strip */}
                    <View style={styles.mapTopStrip}>
                      <View
                        style={[
                          styles.mapLivePill,
                          {
                            backgroundColor: tokens.surface.glassStrong,
                            borderColor: tokens.border.gold,
                          },
                        ]}
                      >
                        <PulseAuraDot
                          size={6}
                          color={
                            countdown.delivered
                              ? tokens.semantic.success
                              : tokens.brand.gold
                          }
                        />
                        <Text
                          style={[
                            styles.mapLivePillText,
                            { color: tokens.content.primary },
                          ]}
                        >
                          {countdown.delivered
                            ? 'DELIVERED'
                            : 'LIVE ROUTE TELEMETRY'}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.mapDistPill,
                          { backgroundColor: tokens.brand.primary },
                        ]}
                      >
                        <Text style={styles.mapDistText}>{distanceLabel}</Text>
                      </View>
                    </View>

                    {/* Hub Origin Label */}
                    <View
                      style={[
                        styles.mapNodeTag,
                        {
                          left: 12,
                          bottom: 12,
                          backgroundColor: tokens.surface.glassStrong,
                          borderColor: tokens.border.subtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.mapNodeLabel,
                          { color: tokens.content.tertiary },
                        ]}
                      >
                        SVK HUB
                      </Text>
                      <Text
                        style={[
                          styles.mapNodeValue,
                          { color: tokens.content.primary },
                        ]}
                      >
                        Express Dispatch
                      </Text>
                    </View>

                    {/* Destination Address Tag */}
                    <View
                      style={[
                        styles.mapNodeTag,
                        {
                          right: 12,
                          top: 48,
                          maxWidth: 168,
                          backgroundColor: tokens.surface.glassStrong,
                          borderColor: tokens.semantic.success,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.mapNodeLabel,
                          { color: tokens.semantic.success },
                        ]}
                      >
                        DESTINATION
                      </Text>
                      <Text
                        style={[
                          styles.mapNodeValue,
                          { color: tokens.content.primary },
                        ]}
                        numberOfLines={1}
                      >
                        {order.address?.line1 ||
                          order.address?.city ||
                          'Your Location'}
                      </Text>
                    </View>

                    {/* Moving Animated Express Rider */}
                    <Animated.View
                      style={[
                        styles.riderPin,
                        {
                          left: riderX - 19,
                          top: riderY - 19,
                          backgroundColor: tokens.brand.gold,
                        },
                        riderAnimStyle,
                      ]}
                    >
                      <SvkIcon
                        name="navigationRider"
                        size={19}
                        color="#0B1220"
                      />
                    </Animated.View>
                  </LinearGradient>
                </Surface>
              </FadeInSlideView>

              {/* Dynamic ETA Card */}
              <FadeInSlideView delay={80}>
                <Surface
                  variant="card"
                  radius="lg"
                  bordered
                  style={styles.etaCard}
                >
                  <View style={styles.etaRow}>
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <View style={styles.etaBadgeRow}>
                        <Badge
                          label={
                            countdown.delivered
                              ? 'DELIVERED'
                              : stageIndex === 2
                              ? 'ON THE WAY'
                              : 'EXPRESS SLA ACTIVE'
                          }
                          variant={countdown.delivered ? 'success' : 'info'}
                          size="sm"
                        />
                        <Text
                          style={[
                            styles.slaChipText,
                            { color: tokens.content.gold },
                          ]}
                        >
                          {order.delivery?.minMinutes || 10}–
                          {order.delivery?.maxMinutes || 60} min window
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.etaTitle,
                          {
                            color: tokens.content.primary,
                            fontSize: fs(isSmallPhone ? 20 : 23),
                          },
                        ]}
                      >
                        {countdown.delivered
                          ? 'Delivered With Care'
                          : `Arriving in ${countdown.mins}m ${
                              countdown.secs < 10 ? '0' : ''
                            }${countdown.secs}s`}
                      </Text>
                      <Text
                        style={[
                          styles.orderIdText,
                          { color: tokens.content.tertiary },
                        ]}
                      >
                        Expected by {countdown.clock} · Order #
                        {order.orderNumber}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.etaTruckOrb,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                    >
                      <SvkIcon
                        name={countdown.delivered ? 'checkCircle' : 'truck'}
                        size={28}
                        color={
                          countdown.delivered
                            ? tokens.semantic.success
                            : tokens.brand.primary
                        }
                      />
                    </View>
                  </View>
                </Surface>
              </FadeInSlideView>

              {/* Delivery Partner Card */}
              <FadeInSlideView delay={120}>
                <Surface
                  variant="card"
                  radius="lg"
                  bordered
                  style={styles.partnerCard}
                >
                  <View style={styles.partnerRow}>
                    <Image
                      source={{ uri: order.rider?.avatarUrl }}
                      style={styles.partnerAvatar}
                    />
                    <View style={{ flex: 1, marginLeft: SPACING.md }}>
                      <Text
                        style={[
                          styles.partnerName,
                          { color: tokens.content.primary },
                        ]}
                      >
                        {order.rider?.name || 'Delivery Partner'}
                      </Text>
                      <Text
                        style={[
                          styles.vehicleText,
                          { color: tokens.content.tertiary },
                        ]}
                        numberOfLines={1}
                      >
                        {order.rider?.vehicle || 'SVK EV Express'}
                      </Text>
                      <View style={styles.ratingRow}>
                        <SvkIcon name="star" size={13} color="#F59E0B" />
                        <Text
                          style={[
                            styles.partnerRating,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          {order.rider?.rating || '4.9'} (
                          {order.rider?.deliveries || 640} Deliveries)
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={handleCallRider}
                      style={[
                        styles.phoneBtn,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Call delivery partner"
                    >
                      <SvkIcon
                        name="phone"
                        size={19}
                        color={tokens.brand.primary}
                      />
                    </Pressable>
                  </View>
                </Surface>
              </FadeInSlideView>
            </View>

            {/* RIGHT PANE: Upgraded Animated Delivery Progress + Dynamic Customer & Payment Details */}
            <View style={[isWideSplit && styles.splitRight]}>
              <FadeInSlideView delay={160}>
                <Surface
                  variant="card"
                  radius="xl"
                  bordered
                  style={[
                    styles.timelineCard,
                    {
                      borderColor: isDark
                        ? 'rgba(245, 196, 81, 0.28)'
                        : 'rgba(37, 99, 235, 0.16)',
                    },
                  ]}
                >
                  <View style={styles.timelineTopRow}>
                    <View>
                      <Text
                        style={[
                          styles.timelineHeader,
                          { color: tokens.content.primary, marginBottom: 2 },
                        ]}
                      >
                        Delivery Progress
                      </Text>
                      <Text
                        style={{
                          fontSize: fs(11),
                          fontWeight: '700',
                          color: tokens.content.tertiary,
                        }}
                      >
                        {Math.round(routeProgress * 100)}% Complete · Step{' '}
                        {stageIndex + 1} of 4
                      </Text>
                    </View>
                    {stageIndex < 3 ? (
                      <TouchableOpacity
                        onPress={handleAdvanceMilestone}
                        style={[
                          styles.simMilestoneBtn,
                          {
                            backgroundColor: tokens.brand.goldSoft,
                            borderColor: tokens.border.gold,
                          },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Update Delivery Milestone"
                      >
                        <Text
                          style={[
                            styles.simMilestoneText,
                            { color: tokens.content.gold },
                          ]}
                        >
                          Next Stage →
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View
                        style={[
                          styles.simMilestoneBtn,
                          {
                            backgroundColor: 'rgba(16, 185, 129, 0.14)',
                            borderColor: 'rgba(16, 185, 129, 0.35)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.simMilestoneText,
                            { color: '#10B981' },
                          ]}
                        >
                          ✓ Completed
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Gradient Progress Track */}
                  <View
                    style={{
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.08)'
                        : '#E2E8F0',
                      overflow: 'hidden',
                      marginTop: 12,
                      marginBottom: 14,
                    }}
                  >
                    <LinearGradient
                      colors={['#1E3A8A', '#F5C451', '#10B981']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={{
                        height: '100%',
                        width: `${Math.round(routeProgress * 100)}%`,
                        borderRadius: 3,
                      }}
                    />
                  </View>

                  <View>
                    {stages.map((step, idx) => (
                      <View key={step.key} style={styles.timelineRow}>
                        <View style={styles.timelineIconColumn}>
                          <View
                            style={[
                              styles.timelineDot,
                              {
                                width: step.current ? 30 : 26,
                                height: step.current ? 30 : 26,
                                borderRadius: step.current ? 15 : 13,
                                backgroundColor: step.current
                                  ? tokens.brand.gold
                                  : step.done
                                  ? tokens.semantic.success
                                  : isDark
                                  ? 'rgba(255,255,255,0.08)'
                                  : '#E2E8F0',
                              },
                            ]}
                          >
                            {step.current ? (
                              <PulseAuraDot color="#0B1220" size={8} />
                            ) : (
                              <SvkIcon
                                name={step.done ? 'checkCircle' : 'clock'}
                                size={13}
                                color={
                                  step.done
                                    ? '#FFFFFF'
                                    : tokens.content.tertiary
                                }
                              />
                            )}
                          </View>
                          {idx < stages.length - 1 && (
                            <View
                              style={[
                                styles.timelineLine,
                                {
                                  backgroundColor:
                                    idx < stageIndex
                                      ? tokens.semantic.success
                                      : isDark
                                      ? 'rgba(255,255,255,0.12)'
                                      : '#CBD5E1',
                                },
                              ]}
                            />
                          )}
                        </View>

                        <View
                          style={[
                            styles.timelineTextColumn,
                            step.current && {
                              backgroundColor: isDark
                                ? 'rgba(245, 196, 81, 0.1)'
                                : 'rgba(245, 196, 81, 0.12)',
                              borderWidth: 1,
                              borderColor: 'rgba(245, 196, 81, 0.32)',
                              borderRadius: 12,
                              paddingHorizontal: 10,
                              paddingVertical: 8,
                              marginBottom: 10,
                            },
                          ]}
                        >
                          <View style={styles.stageHeadLine}>
                            <Text
                              style={[
                                styles.stageTitle,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {step.stage}
                            </Text>
                            <Text
                              style={[
                                styles.stageTime,
                                {
                                  color: step.current
                                    ? tokens.content.gold
                                    : tokens.content.tertiary,
                                  fontWeight: step.current ? '800' : '600',
                                },
                              ]}
                            >
                              {step.time}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.stageSubtitle,
                              { color: tokens.content.secondary },
                            ]}
                          >
                            {step.subtitle}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </Surface>
              </FadeInSlideView>

              {/* Dynamic Customer, Address & Payment Summary */}
              <FadeInSlideView delay={200}>
                <Surface
                  variant="card"
                  radius="xl"
                  bordered
                  style={styles.detailsCard}
                >
                  {/* Customer Details (API Dynamic) */}
                  {(order.customer?.name ||
                    order.customer?.phone ||
                    order.customer?.email) && (
                    <>
                      <View style={styles.detailRowBlock}>
                        <SvkIcon
                          name="user"
                          size={16}
                          color={tokens.brand.primary}
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.detailLbl,
                              { color: tokens.content.tertiary },
                            ]}
                          >
                            Customer Details
                          </Text>
                          <Text
                            style={[
                              styles.detailVal,
                              { color: tokens.content.primary },
                            ]}
                          >
                            {order.customer?.name || 'Customer'}
                          </Text>
                          {(order.customer?.phone || order.customer?.email) && (
                            <Text
                              style={{
                                fontSize: fs(11.5),
                                color: tokens.content.secondary,
                                fontWeight: '600',
                                marginTop: 1,
                              }}
                              numberOfLines={1}
                            >
                              {[order.customer?.phone, order.customer?.email]
                                .filter(Boolean)
                                .join(' · ')}
                            </Text>
                          )}
                        </View>
                      </View>
                      <View
                        style={[
                          styles.detailDivider,
                          { backgroundColor: tokens.border.subtle },
                        ]}
                      />
                    </>
                  )}

                  <View style={styles.detailRowBlock}>
                    <SvkIcon
                      name="mapPin"
                      size={16}
                      color={tokens.brand.primary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.detailLbl,
                          { color: tokens.content.tertiary },
                        ]}
                      >
                        Delivering To ({order.address?.label || 'Address'})
                      </Text>
                      <Text
                        style={[
                          styles.detailVal,
                          { color: tokens.content.primary },
                        ]}
                      >
                        {order.address?.fullAddress || 'Delivery Address'}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.detailDivider,
                      { backgroundColor: tokens.border.subtle },
                    ]}
                  />

                  {/* Dynamic Payment Details & Order Items */}
                  <View style={styles.detailRowBlock}>
                    <SvkIcon
                      name="shieldCheck"
                      size={16}
                      color="#10B981"
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.detailLbl,
                          { color: tokens.content.tertiary },
                        ]}
                      >
                        Payment · {order.payment?.label} ({order.payment?.status})
                      </Text>
                      <Text
                        style={[
                          styles.detailVal,
                          { color: tokens.content.primary },
                        ]}
                        numberOfLines={1}
                      >
                        Txn: {order.payment?.transactionId || order.invoice_no}
                      </Text>
                      {order.items.length > 0 && (
                        <Text
                          style={{
                            fontSize: fs(11.5),
                            color: tokens.content.secondary,
                            fontWeight: '600',
                            marginTop: 4,
                          }}
                        >
                          {order.items
                            .map(it => `${it.quantity}× ${it.name}`)
                            .join(', ')}
                        </Text>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.detailTotalAmt,
                        { color: tokens.content.brand },
                      ]}
                    >
                      ₹{Number(order.totalAmount || 0).toFixed(2)}
                    </Text>
                  </View>
                </Surface>
              </FadeInSlideView>

              <View style={styles.actionsWrap}>
                <View style={{ flex: 1 }}>
                  <Button
                    title="My Orders"
                    onPress={() => navigation.navigate('MyOrders')}
                    variant="outline"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <ShimmerButton
                    title="Back to Home"
                    onPress={() => navigation.navigate('Home')}
                    variant={isDark ? 'champagne' : 'sapphire'}
                  />
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      )}
    </MovingBackground>
  );
};

export default OrderTrackingScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  scrollContent: { paddingTop: SPACING.md },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
  },
  splitLeft: {
    flex: 1.08,
  },
  splitRight: {
    flex: 1,
  },
  mapCard: { overflow: 'hidden', marginBottom: SPACING.md },
  mapCanvas: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  mapTopStrip: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
  },
  mapLivePillText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  mapDistPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  mapDistText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  mapNodeTag: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  mapNodeLabel: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  mapNodeValue: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 1,
  },
  riderPin: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  etaCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  etaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etaBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  slaChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  etaTitle: { ...TYPOGRAPHY.headingL, marginTop: 6 },
  orderIdText: { ...TYPOGRAPHY.caption, marginTop: 3 },
  etaTruckOrb: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partnerCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  partnerRow: { flexDirection: 'row', alignItems: 'center' },
  partnerAvatar: { width: 48, height: 48, borderRadius: 24 },
  partnerName: { ...TYPOGRAPHY.title },
  vehicleText: {
    fontSize: 11.5,
    marginTop: 1,
  },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  partnerRating: { ...TYPOGRAPHY.caption, marginLeft: 4 },
  phoneBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineCard: { padding: SPACING.lg, marginBottom: SPACING.md },
  timelineTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timelineHeader: { ...TYPOGRAPHY.headingS, marginBottom: SPACING.lg },
  simMilestoneBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  simMilestoneText: {
    fontSize: 11,
    fontWeight: '800',
  },
  timelineRow: { flexDirection: 'row', marginBottom: SPACING.md },
  timelineIconColumn: { alignItems: 'center', marginRight: SPACING.md },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: { width: 2, height: 30, marginVertical: 2 },
  timelineTextColumn: { flex: 1 },
  stageHeadLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stageTitle: { ...TYPOGRAPHY.title },
  stageTime: { ...TYPOGRAPHY.caption, fontWeight: '700' },
  stageSubtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  detailsCard: {
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  detailRowBlock: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  detailDivider: {
    height: 1,
    marginVertical: 12,
  },
  detailLbl: {
    fontSize: 11,
    fontWeight: '700',
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
    lineHeight: 18,
  },
  detailTotalAmt: {
    fontSize: 15,
    fontWeight: '900',
  },
  actionsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
});
