import React, { useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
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
import Toast from 'react-native-root-toast';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { Surface } from '../../../design-system/surfaces/Surface';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

type WalletTxn = {
  id: string;
  title: string;
  date: string;
  amount: string;
  type: 'credit' | 'debit';
  icon: 'coins' | 'bag' | 'card';
};

const INITIAL_TRANSACTIONS: WalletTxn[] = [
  {
    id: '1',
    title: 'Cashback Received',
    date: 'May 18, 2026',
    amount: '+₹250.00',
    type: 'credit',
    icon: 'coins',
  },
  {
    id: '2',
    title: 'Payment to Order #SVK-8823',
    date: 'May 16, 2026',
    amount: '-₹990.00',
    type: 'debit',
    icon: 'bag',
  },
  {
    id: '3',
    title: 'Money Added via Card',
    date: 'May 10, 2026',
    amount: '+₹1,000.00',
    type: 'credit',
    icon: 'card',
  },
];

export const WalletScreen = () => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { width, maxContentWidth, contentPadding, isTablet, isLandscape } =
    useResponsive();
  const [balance, setBalance] = useState(2500.0);
  const [transactions, setTransactions] =
    useState<WalletTxn[]>(INITIAL_TRANSACTIONS);
  const [txnFilter, setTxnFilter] = useState<'all' | 'credit' | 'debit'>('all');

  const shimmerX = useSharedValue(-200);
  const balanceScale = useSharedValue(1);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        shimmerX.value = withRepeat(
          withSequence(
            withTiming(420, { duration: 2200, easing: Easing.inOut(Easing.ease) }),
            withTiming(-200, { duration: 0 }),
          ),
          -1,
          false,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [shimmerX]);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { skewX: '-20deg' }],
  }));

  const balanceAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: balanceScale.value }],
  }));

  const handleTopUp = (amt: number) => {
    setBalance(b => b + amt);
    balanceScale.value = withSequence(
      withTiming(1.08, { duration: 130 }),
      withSpring(1, { damping: 12, stiffness: 260 }),
    );
    setTransactions(prev => [
      {
        id: String(Date.now()),
        title: 'Instant Wallet Top-Up',
        date: 'Just now',
        amount: `+₹${amt.toFixed(2)}`,
        type: 'credit',
        icon: 'card',
      },
      ...prev,
    ]);
    Toast.show(`+₹${amt} added to SVK MART Wallet`, {
      duration: Toast.durations.SHORT,
    });
  };

  const visibleTxns = useMemo(
    () =>
      txnFilter === 'all'
        ? transactions
        : transactions.filter(t => t.type === txnFilter),
    [transactions, txnFilter],
  );
  const isWideSplit = (isTablet || isLandscape) && width >= 680;

  return (
    <MovingBackground style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="SVK Wallet"
        subtitle="Instant cashbacks & protected balance"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: contentPadding,
            paddingBottom: insets.bottom + 36,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[isWideSplit && styles.splitRow]}>
          <View style={[isWideSplit && styles.splitLeft]}>
            {/* Wallet Balance Hero Gradient Card */}
            <FadeInSlideView delay={50}>
              <LinearGradient
                colors={isDark ? ['#13203E', '#0A1229'] : ['#1D4ED8', '#2563EB']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.heroCard,
                  {
                    borderColor: isDark
                      ? 'rgba(246, 196, 83, 0.35)'
                      : 'rgba(255, 255, 255, 0.25)',
                  },
                ]}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[styles.heroShimmer, shimmerStyle]}
                />
                <View style={styles.heroHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <PulseAuraDot size={6} color="#F6C453" />
                    <Text style={styles.heroLabel}>SVK MART WALLET BALANCE</Text>
                  </View>
                  <View style={styles.heroWalletBadge}>
                    <SvkIcon name="wallet" size={22} color="#F6C453" />
                  </View>
                </View>
                <Animated.Text style={[styles.heroBalance, balanceAnimStyle]}>
                  ₹{balance.toFixed(2)}
                </Animated.Text>

                <View style={styles.subBalanceRow}>
                  <View>
                    <Text style={styles.subBalanceLabel}>Available Balance</Text>
                    <Text style={styles.subBalanceValue}>
                      ₹{Math.max(0, balance - 700).toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.subDivider} />
                  <View>
                    <Text style={styles.subBalanceLabel}>Rewards Balance</Text>
                    <Text style={styles.subBalanceValue}>₹700.00</Text>
                  </View>
                </View>
              </LinearGradient>
            </FadeInSlideView>

            {/* Instant Top-Up Chips */}
            <FadeInSlideView delay={95}>
              <Text
                style={[styles.sectionHeading, { color: tokens.content.primary }]}
              >
                Instant Top-Up
              </Text>
              <View style={styles.topUpRow}>
                {[250, 500, 1000, 2500].map(amt => (
                  <ScalePressable
                    key={amt}
                    scaleTo={0.95}
                    onPress={() => handleTopUp(amt)}
                    style={[
                      styles.topUpChip,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: tokens.border.gold,
                      },
                    ]}
                  >
                    <Text style={[styles.topUpText, { color: tokens.brand.accent }]}>
                      +₹{amt}
                    </Text>
                  </ScalePressable>
                ))}
              </View>

              <View style={styles.actionsRow}>
                {[
                  {
                    label: 'Add Money',
                    icon: 'plus' as const,
                    action: () => handleTopUp(500),
                  },
                  {
                    label: 'Rewards',
                    icon: 'sparkles' as const,
                    action: () =>
                      Toast.show('₹700 in SVK MART loyalty rewards active!', {
                        duration: Toast.durations.SHORT,
                      }),
                  },
                  {
                    label: 'History',
                    icon: 'clock' as const,
                    action: () => setTxnFilter('all'),
                  },
                ].map((item, idx) => (
                  <Surface
                    key={idx}
                    variant="card"
                    radius="lg"
                    bordered
                    onPress={item.action}
                    style={styles.actionItem}
                  >
                    <View
                      style={[
                        styles.actionIconCircle,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                    >
                      <SvkIcon
                        name={item.icon}
                        size={20}
                        color={tokens.brand.primary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.actionLabel,
                        { color: tokens.content.primary },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Surface>
                ))}
              </View>
            </FadeInSlideView>
          </View>

          <FadeInSlideView
            delay={145}
            style={[isWideSplit && styles.splitRight]}
          >
            <View style={styles.ledgerHeader}>
              <Text
                style={[
                  styles.sectionHeading,
                  { color: tokens.content.primary, marginBottom: 0 },
                ]}
              >
                Recent Transactions
              </Text>
              <View style={styles.filterPills}>
                {(['all', 'credit', 'debit'] as const).map(f => {
                  const active = txnFilter === f;
                  return (
                    <Pressable
                      key={f}
                      onPress={() => setTxnFilter(f)}
                      style={[
                        styles.miniFilter,
                        {
                          backgroundColor: active
                            ? tokens.brand.primary
                            : tokens.surface.glassStrong,
                          borderColor: active
                            ? tokens.brand.primary
                            : tokens.border.subtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.miniFilterText,
                          { color: active ? '#FFFFFF' : tokens.content.secondary },
                        ]}
                      >
                        {f === 'all' ? 'All' : f === 'credit' ? 'Credits' : 'Debits'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {visibleTxns.map((txn, idx) => (
              <FadeInSlideView key={txn.id} delay={160 + idx * 35}>
                <Surface
                  variant="card"
                  radius="lg"
                  bordered
                  style={styles.txnCard}
                >
                  <View
                    style={[
                      styles.txnIconCircle,
                      {
                        backgroundColor:
                          txn.type === 'credit'
                            ? tokens.semantic.successSoft
                            : tokens.brand.primarySoft,
                      },
                    ]}
                  >
                    <SvkIcon
                      name={txn.icon}
                      size={19}
                      color={
                        txn.type === 'credit'
                          ? tokens.semantic.success
                          : tokens.brand.primary
                      }
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: SPACING.md }}>
                    <Text
                      style={[styles.txnTitle, { color: tokens.content.primary }]}
                    >
                      {txn.title}
                    </Text>
                    <Text
                      style={[styles.txnDate, { color: tokens.content.tertiary }]}
                    >
                      {txn.date}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.txnAmount,
                      {
                        color:
                          txn.type === 'credit'
                            ? tokens.semantic.success
                            : tokens.content.primary,
                      },
                    ]}
                  >
                    {txn.amount}
                  </Text>
                </Surface>
              </FadeInSlideView>
            ))}
          </FadeInSlideView>
        </View>
      </ScrollView>
    </MovingBackground>
  );
};

export default WalletScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md },
  splitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 22 },
  splitLeft: { flex: 1 },
  splitRight: { flex: 1 },
  heroCard: {
    padding: SPACING.xl,
    borderRadius: 24,
    borderWidth: 1.2,
    marginBottom: SPACING.lg,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  heroShimmer: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  topUpRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  topUpChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  topUpText: { fontSize: 12.5, fontWeight: '800' },
  filterPills: { flexDirection: 'row', gap: 6 },
  miniFilter: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  miniFilterText: { fontSize: 11, fontWeight: '700' },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    ...TYPOGRAPHY.label,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  heroWalletBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(246, 196, 83, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBalance: {
    ...TYPOGRAPHY.metric,
    color: '#FFFFFF',
    marginVertical: SPACING.md,
  },
  subBalanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
    paddingTop: SPACING.md,
    marginTop: SPACING.xs,
  },
  subBalanceLabel: {
    ...TYPOGRAPHY.caption,
    color: 'rgba(255, 255, 255, 0.72)',
  },
  subBalanceValue: {
    ...TYPOGRAPHY.title,
    color: '#FFFFFF',
    marginTop: 2,
  },
  subDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginHorizontal: SPACING.xl,
  },
  sectionHeading: {
    ...TYPOGRAPHY.headingS,
    marginBottom: SPACING.md,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
  },
  actionItem: {
    flex: 1,
    alignItems: 'center',
    padding: SPACING.md,
    marginHorizontal: 4,
  },
  actionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  ledgerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  seeAll: { ...TYPOGRAPHY.label },
  txnCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  txnIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txnTitle: { ...TYPOGRAPHY.title },
  txnDate: { ...TYPOGRAPHY.caption, marginTop: 2 },
  txnAmount: { ...TYPOGRAPHY.price },
});
