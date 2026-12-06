import React, { useState } from 'react';
import { View, Text, StyleSheet, StatusBar, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { Surface } from '../../../design-system/surfaces/Surface';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { FadeInSlideView } from '../../../design-system/components/AnimatedPrimitives';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

const TRANSACTIONS = [
  {
    id: '1',
    title: 'Cashback Received',
    date: 'May 18, 2026',
    amount: '+₹250.00',
    type: 'credit',
    icon: 'coins' as const,
  },
  {
    id: '2',
    title: 'Payment to Order #SVK-8823',
    date: 'May 16, 2026',
    amount: '-₹990.00',
    type: 'debit',
    icon: 'bag' as const,
  },
  {
    id: '3',
    title: 'Money Added via Card',
    date: 'May 10, 2026',
    amount: '+₹1,000.00',
    type: 'credit',
    icon: 'card' as const,
  },
];

export const WalletScreen = () => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { maxContentWidth, contentPadding } = useResponsive();
  const [balance, setBalance] = useState(2500.0);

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
            <View style={styles.heroHeader}>
              <Text style={styles.heroLabel}>Total Balance</Text>
              <View style={styles.heroWalletBadge}>
                <SvkIcon name="wallet" size={22} color="#F6C453" />
              </View>
            </View>
            <Text style={styles.heroBalance}>₹{balance.toFixed(2)}</Text>

            <View style={styles.subBalanceRow}>
              <View>
                <Text style={styles.subBalanceLabel}>Available Balance</Text>
                <Text style={styles.subBalanceValue}>₹1,800.00</Text>
              </View>
              <View style={styles.subDivider} />
              <View>
                <Text style={styles.subBalanceLabel}>Rewards Balance</Text>
                <Text style={styles.subBalanceValue}>₹700.00</Text>
              </View>
            </View>
          </LinearGradient>
        </FadeInSlideView>

        <FadeInSlideView delay={100}>
          <Text
            style={[styles.sectionHeading, { color: tokens.content.primary }]}
          >
            Quick Actions
          </Text>
          <View style={styles.actionsRow}>
            {[
              {
                label: 'Add Money',
                icon: 'plus' as const,
                action: () => setBalance(b => b + 50),
              },
              {
                label: 'Send Money',
                icon: 'arrowUpRight' as const,
                action: () => {},
              },
              { label: 'History', icon: 'clock' as const, action: () => {} },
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

        <FadeInSlideView delay={150}>
          <View style={styles.ledgerHeader}>
            <Text
              style={[
                styles.sectionHeading,
                { color: tokens.content.primary, marginBottom: 0 },
              ]}
            >
              Recent Transactions
            </Text>
            <Text style={[styles.seeAll, { color: tokens.content.brand }]}>
              See All
            </Text>
          </View>

          {TRANSACTIONS.map(txn => (
            <Surface
              key={txn.id}
              variant="card"
              radius="lg"
              bordered
              style={styles.txnCard}
            >
              <View
                style={[
                  styles.txnIconCircle,
                  { backgroundColor: tokens.brand.primarySoft },
                ]}
              >
                <SvkIcon
                  name={txn.icon}
                  size={19}
                  color={tokens.brand.primary}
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
          ))}
        </FadeInSlideView>
      </ScrollView>
    </MovingBackground>
  );
};

export default WalletScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md },
  heroCard: {
    padding: SPACING.xl,
    borderRadius: 24,
    borderWidth: 1.2,
    marginBottom: SPACING.xl,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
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
