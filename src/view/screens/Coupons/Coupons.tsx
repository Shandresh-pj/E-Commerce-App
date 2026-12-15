import React, { useMemo, useState } from 'react';
import {
  Pressable,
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
import { setAsyncData } from '../../../shared/utils/storage';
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

type Coupon = {
  code: string;
  badge: string;
  category: 'percent' | 'flat' | 'delivery';
  title: string;
  desc: string;
  expiry: string;
  min?: number;
};

const COUPONS: Coupon[] = [
  {
    code: 'SVK20',
    badge: '20%',
    category: 'percent',
    title: '20% off welcome privilege',
    desc: 'Save up to ₹200 on SVK MART curated drops',
    expiry: 'Limited time offer',
  },
  {
    code: 'SVK50',
    badge: '₹50',
    category: 'flat',
    title: '₹50 off your order',
    desc: 'On orders above ₹149',
    expiry: 'Expires in 3 days',
    min: 149,
  },
  {
    code: 'ATELIER20',
    badge: '20%',
    category: 'percent',
    title: '20% off curated picks',
    desc: 'Up to ₹150 instant savings',
    expiry: 'Expires in 7 days',
  },
  {
    code: 'FREEDEL',
    badge: 'FREE',
    category: 'delivery',
    title: 'Complimentary express delivery',
    desc: 'No minimum order value',
    expiry: 'Expires Sunday',
  },
  {
    code: 'VIP100',
    badge: '₹100',
    category: 'flat',
    title: '₹100 off on ₹599+',
    desc: 'Member privilege offer',
    expiry: 'Expires in 2 days',
    min: 599,
  },
];

const CouponsScreen = () => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { width, maxContentWidth, contentPadding, isTablet, isLandscape } =
    useResponsive();
  const [input, setInput] = useState('');
  const [applied, setApplied] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'percent' | 'flat' | 'delivery'>(
    'all',
  );
  const bannerScale = useSharedValue(1);

  const apply = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setApplied(clean);
    setAsyncData('applied_coupon', clean as any);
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
      filter === 'all' ? COUPONS : COUPONS.filter(c => c.category === filter),
    [filter],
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
                  <PulseAuraDot size={6} color="#F5C451" />
                  <Text style={s.heroPillText}>SVK MART PRIVILEGES</Text>
                </View>
                <Text style={s.heroTitle}>
                  {applied
                    ? `${applied} Ready for Checkout!`
                    : `${COUPONS.length} Active Vouchers`}
                </Text>
                <Text style={s.heroSub}>
                  Tap any perforated ticket below to lock savings instantly.
                </Text>
              </View>
              <View style={s.heroIconCircle}>
                <SvkIcon name="sparkles" size={24} color="#F5C451" />
              </View>
            </LinearGradient>
          </Animated.View>
        </FadeInSlideView>

        <FadeInSlideView delay={65}>
          <View
            style={[
              s.applyCard,
              {
                backgroundColor: tokens.surface.glassStrong,
                borderColor: tokens.border.gold,
              },
            ]}
          >
            <View
              style={[s.applyIcon, { backgroundColor: tokens.brand.goldSoft }]}
            >
              <SvkIcon name="tag" size={18} color={tokens.content.gold} />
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
                <ScalePressable onPress={() => apply(c.code)} scaleTo={0.985}>
                  <View
                    style={[
                      s.coupon,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: isApplied
                          ? tokens.brand.gold
                          : tokens.surface.glassBorder,
                      },
                    ]}
                  >
                    <LinearGradient
                      colors={
                        isApplied
                          ? tokens.gradients.gold
                          : tokens.gradients.primary
                      }
                      style={s.couponStub}
                    >
                      <Text
                        style={[
                          s.couponPercent,
                          { color: isApplied ? '#050816' : '#FFFFFF' },
                        ]}
                      >
                        {c.badge}
                      </Text>
                      <Text
                        style={[
                          s.couponStubOff,
                          { color: isApplied ? '#050816' : 'rgba(255,255,255,0.78)' },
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
                            { backgroundColor: isDark ? '#0A1229' : '#0B1220' },
                          ]}
                        >
                          <Text style={[s.codeText, { color: tokens.brand.gold }]}>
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
                              SELECTED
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
                            color={tokens.content.gold}
                          />
                          <Text
                            style={[
                              s.couponExpiry,
                              { color: tokens.content.gold },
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
    color: '#F5C451',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  heroTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  heroSub: { color: 'rgba(255,255,255,0.78)', fontSize: 12, marginTop: 3 },
  heroIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(245,196,81,0.16)',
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
