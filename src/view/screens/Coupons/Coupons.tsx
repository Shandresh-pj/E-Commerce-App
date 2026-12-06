import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-root-toast';
import { setAsyncData } from '../../../shared/utils/storage';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';

type Coupon = {
  code: string;
  title: string;
  desc: string;
  expiry: string;
  min?: number;
};

const COUPONS: Coupon[] = [
  {
    code: 'SVK50',
    title: '₹50 off your first order',
    desc: 'On orders above ₹149',
    expiry: 'Expires in 3 days',
    min: 149,
  },
  {
    code: 'ATELIER20',
    title: '20% off curated picks',
    desc: 'Up to ₹150 instant savings',
    expiry: 'Expires in 7 days',
  },
  {
    code: 'FREEDEL',
    title: 'Complimentary express delivery',
    desc: 'No minimum order value',
    expiry: 'Expires Sunday',
  },
  {
    code: 'VIP100',
    title: '₹100 off on ₹599+',
    desc: 'Member privilege offer',
    expiry: 'Expires in 2 days',
    min: 599,
  },
];

const CouponsScreen = () => {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { maxContentWidth, contentPadding, isTablet } = useResponsive();
  const [input, setInput] = useState('');
  const [applied, setApplied] = useState<string | null>(null);

  const apply = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setApplied(clean);
    setAsyncData('applied_coupon', clean as any);
    Toast.show(`Coupon ${clean} applied`, { duration: Toast.durations.SHORT });
  };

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
        <FadeInSlideView delay={50}>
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

        <Text style={[s.sectionLabel, { color: tokens.content.secondary }]}>
          AVAILABLE OFFERS
        </Text>

        <View style={isTablet ? s.couponGridTablet : undefined}>
          {COUPONS.map((c, idx) => {
            const isApplied = applied === c.code;
            return (
              <FadeInSlideView
                key={c.code}
                delay={90 + idx * 45}
                direction={idx % 2 === 0 ? 'left' : 'right'}
                distance={16}
                style={isTablet ? s.couponGridItemTablet : undefined}
              >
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
                  <View
                    style={[
                      s.couponStub,
                      { backgroundColor: tokens.brand.primarySoft },
                    ]}
                  >
                    <Text
                      style={[s.couponPercent, { color: tokens.brand.primary }]}
                    >
                      %
                    </Text>
                  </View>
                  <View
                    style={[
                      s.couponBody,
                      { borderLeftColor: tokens.border.default },
                    ]}
                  >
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
                      <ScalePressable
                        onPress={() => apply(c.code)}
                        disabled={isApplied}
                      >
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
                          {isApplied ? '✓ APPLIED' : 'APPLY CODE'}
                        </Text>
                      </ScalePressable>
                    </View>
                  </View>
                </View>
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
  couponStub: { width: 56, alignItems: 'center', justifyContent: 'center' },
  couponPercent: { fontSize: 26, fontWeight: '900' },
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
