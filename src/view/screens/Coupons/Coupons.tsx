import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Toast from 'react-native-root-toast';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';
import {
  fetchAllCoupons,
  getCachedCoupons,
  validateCouponCode,
} from '../../../shared/services/main-service';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';

type Coupon = {
  id?: string | number;
  code: string;
  badge: string;
  category: 'percent' | 'flat' | 'delivery';
  title: string;
  desc: string;
  expiry: string;
  min?: number;
  discountPercent?: number;
  discountAmount?: number;
  freeShipping?: boolean;
};

const toCouponCard = (raw: any): Coupon => {
  const code = String(raw?.code || '').trim().toUpperCase();
  const type = String(raw?.type || raw?.category || '').toLowerCase();
  const pct = Number(raw?.discountPercent ?? (type === 'percent' ? raw?.value : 0)) || 0;
  const flat = Number(raw?.discountAmount ?? (type === 'flat' ? raw?.value : 0)) || 0;
  const isDelivery = type === 'free_shipping' || type === 'delivery' || Boolean(raw?.freeShipping);
  const category: 'percent' | 'flat' | 'delivery' = isDelivery
    ? 'delivery'
    : pct > 0
    ? 'percent'
    : 'flat';
  const badge = isDelivery
    ? 'FREE'
    : pct > 0
    ? `${pct}%`
    : flat > 0
    ? `₹${flat}`
    : 'DEAL';
  return {
    id: raw?.id ?? code,
    code,
    badge,
    category,
    title: raw?.title || `${badge} Offer on ${code}`,
    desc: raw?.description || raw?.desc || `Use ${code} at checkout`,
    expiry: raw?.expiry || 'Active Offer',
    min: raw?.minSpend ?? raw?.min ?? undefined,
    discountPercent: pct || undefined,
    discountAmount: flat || undefined,
    freeShipping: isDelivery,
  };
};

const CouponsScreen = () => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { width, maxContentWidth, contentPadding, isTablet, isLandscape } =
    useResponsive();
  const [coupons, setCoupons] = useState<Coupon[]>(() =>
    getCachedCoupons().map(toCouponCard),
  );
  const [loading, setLoading] = useState(() => getCachedCoupons().length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [input, setInput] = useState('');
  const [applied, setApplied] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'percent' | 'flat' | 'delivery'>(
    'all',
  );
  const bannerScale = useSharedValue(1);

  const loadCoupons = useCallback(async (isPull = false) => {
    const access = await authorizeClientFlow('Coupons', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      setLoading(false);
      setRefreshing(false);
      Toast.show(access.reason || 'Coupons access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    if (isPull) setRefreshing(true);
    try {
      const [list, saved] = await Promise.all([
        fetchAllCoupons(),
        getAsyncData('applied_coupon'),
      ]);
      if (Array.isArray(list)) {
        setCoupons(list.map(toCouponCard));
      }
      if (saved) {
        const codeStr = typeof saved === 'string' ? saved : saved?.code;
        if (codeStr) setApplied(String(codeStr).toUpperCase());
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const apply = async (code: string, matchedCoupon?: Coupon) => {
    const access = await authorizeClientFlow('Coupons', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Coupons access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    if (clean === applied) {
      setApplied(null);
      await setAsyncData('applied_coupon', '' as any);
      Toast.show(`Coupon ${clean} removed`, { duration: Toast.durations.SHORT });
      return;
    }
    let couponObj = matchedCoupon || coupons.find(c => c.code === clean);
    if (!matchedCoupon) {
      const validation = await validateCouponCode(clean);
      if (!validation?.valid) {
        Toast.show(validation?.message || 'Invalid coupon code', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      if (validation.coupon) {
        couponObj = toCouponCard(validation.coupon);
      }
    }
    setApplied(clean);
    await setAsyncData('applied_coupon', {
      code: clean,
      discountPercent: couponObj?.discountPercent,
      discountAmount: couponObj?.discountAmount,
      freeShipping: couponObj?.freeShipping,
    } as any);
    bannerScale.value = withSequence(
      withTiming(0.95, { duration: 100 }),
      withSpring(1, { damping: 12, stiffness: 260 }),
    );
    Toast.show(`Coupon ${clean} applied`, { duration: Toast.durations.SHORT });
  };

  const bannerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bannerScale.value }],
  }));

  const visibleCoupons = useMemo(
    () =>
      filter === 'all' ? coupons : coupons.filter(c => c.category === filter),
    [coupons, filter],
  );
  const useTwoColGrid = isTablet || (isLandscape && width >= 680);

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Coupons & Offers"
        subtitle="Exclusive member privileges"
      />

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCoupons(true)}
            tintColor={tokens.brand.primary}
          />
        }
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
        keyboardShouldPersistTaps="handled"
      >
        <FadeInSlideView delay={30}>
          <Animated.View style={bannerAnimStyle}>
            <LinearGradient
              colors={isDark ? ['#0F1B39', '#192952'] : ['#1E3A8A', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.heroBanner}
            >
              <View style={{ flex: 1 }}>
                <View style={s.heroPill}>
                  <PulseAuraDot size={6} color="#93C5FD" />
                  <Text style={s.heroPillText}>SVK MART PRIVILEGES</Text>
                </View>
                <Text style={s.heroTitle}>
                  {applied
                    ? `${applied} Ready for Checkout!`
                    : `${coupons.length} Active Vouchers`}
                </Text>
                <Text style={s.heroSub}>
                  Tap any perforated pass below to apply or remove savings.
                </Text>
              </View>
              <View style={s.heroIconCircle}>
                <SvkIcon name="sparkles" size={24} color="#BFDBFE" />
              </View>
            </LinearGradient>
          </Animated.View>
        </FadeInSlideView>

        {loading && coupons.length === 0 ? (
          <SvkLoader variant="section" size="md" label="Loading offers..." />
        ) : null}

        <FadeInSlideView delay={65}>
          <View
            style={[
              s.applyCard,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: 'rgba(37, 99, 235, 0.35)',
              },
            ]}
          >
            <View
              style={[s.applyIcon, { backgroundColor: tokens.brand.primarySoft }]}
            >
              <SvkIcon name="tag" size={18} color={tokens.brand.primary} />
            </View>
            <TextInput
              style={[s.applyInput, { color: tokens.content.primary }]}
              value={input}
              onChangeText={setInput}
              placeholder="Enter coupon code"
              placeholderTextColor={tokens.content.tertiary}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[
                s.applyBtn,
                {
                  backgroundColor: input.trim()
                    ? tokens.brand.primary
                    : tokens.border.default,
                },
              ]}
              onPress={() => apply(input)}
              disabled={!input.trim()}
              activeOpacity={0.85}
            >
              <Text style={s.applyBtnText}>Apply</Text>
            </TouchableOpacity>
          </View>
        </FadeInSlideView>

        {/* Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={s.filterRail}
        >
          {(
            [
              { id: 'all', label: 'All Offers' },
              { id: 'percent', label: '% Off' },
              { id: 'flat', label: 'Flat Cash' },
              { id: 'delivery', label: 'Free Delivery' },
            ] as const
          ).map(tab => {
            const active = filter === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setFilter(tab.id)}
                style={[
                  s.filterPill,
                  {
                    backgroundColor: active
                      ? tokens.brand.primary
                      : tokens.surface.glassStrong,
                    borderColor: active
                      ? tokens.brand.primary
                      : tokens.surface.glassBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    s.filterPillText,
                    { color: active ? '#FFFFFF' : tokens.content.secondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
          AVAILABLE OFFERS ({visibleCoupons.length})
        </Text>

        <View style={useTwoColGrid ? s.couponGridTablet : undefined}>
          {visibleCoupons.map((c, idx) => {
            const isApplied = applied === c.code;
            return (
              <FadeInSlideView
                key={c.code}
                delay={90 + idx * 45}
                direction={idx % 2 === 0 ? 'left' : 'right'}
                distance={16}
                style={useTwoColGrid ? s.couponGridItemTablet : undefined}
              >
                <ScalePressable onPress={() => apply(c.code, c)} scaleTo={0.985}>
                  <View
                    style={[
                      s.coupon,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: isApplied
                          ? tokens.semantic.success
                          : tokens.surface.glassBorder,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isApplied
                          ? ['#059669', '#10B981']
                          : idx % 2 === 1
                          ? ['#4F46E5', '#7C3AED']
                          : ['#1D4ED8', '#3B82F6']
                      }
                      style={s.couponStub}
                    >
                      <Text
                        style={[
                          s.couponPercent,
                          { color: '#FFFFFF' },
                        ]}
                      >
                        {c.badge}
                      </Text>
                      <Text
                        style={[
                          s.couponStubOff,
                          { color: 'rgba(255,255,255,0.84)' },
                        ]}
                      >
                        {c.category === 'delivery' ? 'SHIP' : 'SAVE'}
                      </Text>
                    </LinearGradient>
                    <View
                      style={[
                        s.couponBody,
                        { borderLeftColor: tokens.border.default },
                      ]}
                    >
                      <View style={s.codeHeaderRow}>
                        <View
                          style={[
                            s.codePill,
                            {
                              backgroundColor: isApplied
                                ? 'rgba(16, 185, 129, 0.14)'
                                : isDark
                                ? 'rgba(59, 130, 246, 0.18)'
                                : 'rgba(37, 99, 235, 0.10)',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              s.codeText,
                              {
                                color: isApplied
                                  ? tokens.semantic.success
                                  : tokens.brand.primary,
                              },
                            ]}
                          >
                            {c.code}
                          </Text>
                        </View>
                        {isApplied && (
                          <View
                            style={[
                              s.appliedBadge,
                              { backgroundColor: tokens.semantic.successSoft },
                            ]}
                          >
                            <Text
                              style={[
                                s.appliedBadgeText,
                                { color: tokens.semantic.success },
                              ]}
                            >
                              APPLIED
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={[s.couponTitle, { color: tokens.content.primary }]}
                      >
                        {c.title}
                      </Text>
                      <Text
                        style={[
                          s.couponDesc,
                          { color: tokens.content.secondary },
                        ]}
                      >
                        {c.desc}
                      </Text>
                      <View style={s.couponFooter}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <SvkIcon
                            name="clock"
                            size={13}
                            color={tokens.brand.primary}
                          />
                          <Text
                            style={[
                              s.couponExpiry,
                              { color: tokens.content.secondary },
                            ]}
                          >
                            {c.expiry}
                          </Text>
                        </View>
                        <Text
                          style={[
                            s.couponApply,
                            {
                              color: isApplied
                                ? tokens.semantic.success
                                : tokens.brand.primary,
                            },
                          ]}
                        >
                          {isApplied ? '✓ APPLIED' : 'TAP TO APPLY'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </ScalePressable>
              </FadeInSlideView>
            );
          })}
        </View>

        <Text style={[s.note, { color: tokens.content.tertiary }]}>
          Coupons apply seamlessly at checkout when eligible.
        </Text>
      </ScrollView>
    </MovingBackground>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingTop: 10 },
  applyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 4,
  },
  applyIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyInput: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    padding: 0,
    height: 42,
  },
  applyBtn: { borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  applyBtnText: { fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 22,
    marginBottom: 12,
  },
  couponGridTablet: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  couponGridItemTablet: {
    width: '48.8%',
  },
  coupon: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    padding: 18,
    marginBottom: 14,
    gap: 12,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  heroPillText: {
    color: '#BFDBFE',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  heroSub: { color: 'rgba(255,255,255,0.82)', fontSize: 12, marginTop: 3 },
  heroIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRail: { marginTop: 16 },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 8,
  },
  filterPillText: { fontSize: 12, fontWeight: '700' },
  couponStub: {
    width: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  couponPercent: { fontSize: 18, fontWeight: '900', textAlign: 'center' },
  couponStubOff: { fontSize: 9, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
  codeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appliedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  appliedBadgeText: { fontSize: 9.5, fontWeight: '900' },
  couponBody: {
    flex: 1,
    padding: 14,
    borderLeftWidth: 1.2,
    borderStyle: 'dashed',
  },
  codePill: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  codeText: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.5 },
  couponTitle: { fontSize: 15, fontWeight: '800', marginTop: 8 },
  couponDesc: { fontSize: 12.5, marginTop: 2 },
  couponFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  couponExpiry: { fontSize: 11.5, fontWeight: '600' },
  couponApply: { fontSize: 13, fontWeight: '800', letterSpacing: 0.3 },
  note: { fontSize: 12, textAlign: 'center', marginTop: 12 },
});

export default CouponsScreen;
