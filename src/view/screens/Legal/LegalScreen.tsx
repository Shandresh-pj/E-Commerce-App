import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkLogo } from '../../../design-system/logo/SvkLogo';
import { Surface } from '../../../design-system/surfaces/Surface';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { FadeInSlideView } from '../../../design-system/components/AnimatedPrimitives';

type PolicyDoc = 'privacy' | 'terms' | 'refund' | 'shipping' | 'about';

export const LegalScreen = ({ route }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { maxContentWidth, contentPadding } = useResponsive();
  const initialDoc: PolicyDoc = route?.params?.doc || 'privacy';
  const [activeDoc, setActiveDoc] = useState<PolicyDoc>(initialDoc);

  const docs = [
    { id: 'privacy' as PolicyDoc, title: 'Privacy Policy' },
    { id: 'terms' as PolicyDoc, title: 'Terms & Conditions' },
    { id: 'refund' as PolicyDoc, title: 'Refund Policy' },
    { id: 'shipping' as PolicyDoc, title: 'Shipping Policy' },
    { id: 'about' as PolicyDoc, title: 'About SVK E-COM' },
  ];

  const renderContent = () => {
    switch (activeDoc) {
      case 'privacy':
        return (
          <View style={styles.docWrapper}>
            <Text
              style={[styles.docHeading, { color: tokens.content.primary }]}
            >
              Privacy & Data Protection Policy
            </Text>
            <Text
              style={[styles.effectiveDate, { color: tokens.content.tertiary }]}
            >
              Last updated: August 20, 2026
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              At{' '}
              <Text style={{ fontWeight: '700', color: tokens.content.gold }}>
                SVK E-COM
              </Text>
              , safeguarding your privacy and personal data is our absolute
              commitment. We employ bank-grade encryption protocols and
              tokenized security architectures across all communications.
            </Text>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              1. Information We Collect
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              We only collect data necessary to fulfill your orders, provide
              real-time order tracking, and personalize your shopping
              experience. This includes account details, delivery address, and
              encrypted session logs.
            </Text>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              2. Zero Storage of Raw Financial Credentials
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              We never store your credit card numbers, CVV, or UPI PINs on our
              servers. All financial transactions are tokenized and processed
              through PCI-DSS Level 1 compliant gateway partners.
            </Text>
          </View>
        );

      case 'terms':
        return (
          <View style={styles.docWrapper}>
            <Text
              style={[styles.docHeading, { color: tokens.content.primary }]}
            >
              Terms & Conditions of Service
            </Text>
            <Text
              style={[styles.effectiveDate, { color: tokens.content.tertiary }]}
            >
              Last updated: August 20, 2026
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              Welcome to SVK E-COM. By accessing or purchasing through our
              mobile application, you agree to be bound by these unified Terms
              and Conditions.
            </Text>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              1. Customer Obligations
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              Users must provide accurate delivery information and maintain
              account confidentiality. Misuse, fraud, or reverse engineering of
              the SVK platform is strictly prohibited.
            </Text>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              2. Order Authorization & Pricing Authority
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              SVK E-COM reserves the right to verify order details prior to
              dispatch. Prices and promotions are server-authoritative and
              subject to availability.
            </Text>
          </View>
        );

      case 'refund':
        return (
          <View style={styles.docWrapper}>
            <Text
              style={[styles.docHeading, { color: tokens.content.primary }]}
            >
              Refund & Cancellation Policy
            </Text>
            <Text
              style={[styles.effectiveDate, { color: tokens.content.tertiary }]}
            >
              Last updated: August 20, 2026
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              We want you to be 100% satisfied with your purchases on SVK E-COM.
              We offer a hassle-free 7-day return policy for eligible products.
            </Text>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              1. Instant SVK Wallet Refund
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              Approved refunds returned to your SVK Wallet are credited
              instantly upon pickup verification. Bank account refunds take 2-5
              business days.
            </Text>
          </View>
        );

      case 'shipping':
        return (
          <View style={styles.docWrapper}>
            <Text
              style={[styles.docHeading, { color: tokens.content.primary }]}
            >
              Shipping & Delivery Guidelines
            </Text>
            <Text
              style={[styles.effectiveDate, { color: tokens.content.tertiary }]}
            >
              Last updated: August 20, 2026
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              SVK E-COM offers two shipping tiers: Express Delivery (2-3
              business days) and Standard Shipping (5-7 business days).
            </Text>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              1. Real-Time Customer Order Tracking
            </Text>
            <Text
              style={[styles.paragraph, { color: tokens.content.secondary }]}
            >
              Every order includes interactive GPS map tracking and real-time
              milestone progress updates directly in your account.
            </Text>
          </View>
        );

      case 'about':
        return (
          <View style={styles.docWrapper}>
            <View style={styles.aboutLogoBox}>
              <SvkLogo
                variant="primary"
                size="lg"
                mode={isDark ? 'dark' : 'light'}
              />
            </View>
            <Text
              style={[
                styles.docHeading,
                { color: tokens.content.primary, textAlign: 'center' },
              ]}
            >
              Curated Luxury, Effortlessly Yours.
            </Text>
            <Text
              style={[
                styles.paragraph,
                { color: tokens.content.secondary, textAlign: 'center' },
              ]}
            >
              SVK E-COM is an enterprise-grade customer platform built with
              precision UX, thoughtful care, and secure cloud architecture.
            </Text>
            <LinearGradient
              colors={isDark ? ['#0D172D', '#13203E'] : ['#1E40AF', '#2563EB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.statBox}
            >
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>100%</Text>
                <Text style={styles.statLabel}>Authentic</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>24/7</Text>
                <Text style={styles.statLabel}>Support</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>Instant</Text>
                <Text style={styles.statLabel}>Refunds</Text>
              </View>
            </LinearGradient>
          </View>
        );
    }
  };

  return (
    <MovingBackground style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader title="Legal & Policy Center" />

      <View
        style={{
          maxWidth: maxContentWidth,
          alignSelf: 'center',
          width: '100%',
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            styles.tabRail,
            { paddingHorizontal: contentPadding },
          ]}
        >
          {docs.map(doc => {
            const isActive = doc.id === activeDoc;
            return (
              <TouchableOpacity
                key={doc.id}
                onPress={() => setActiveDoc(doc.id)}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: isActive
                      ? tokens.brand.primary
                      : tokens.surface.glassStrong,
                    borderColor: isActive
                      ? tokens.brand.primary
                      : tokens.surface.glassBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    { color: isActive ? '#FFFFFF' : tokens.content.primary },
                  ]}
                >
                  {doc.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: contentPadding,
            paddingBottom: insets.bottom + 32,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
      >
        <FadeInSlideView key={activeDoc} delay={20}>
          <Surface
            variant="card"
            radius="xl"
            elevation="low"
            bordered
            style={styles.card}
          >
            {renderContent()}
          </Surface>
        </FadeInSlideView>
      </ScrollView>
    </MovingBackground>
  );
};

export default LegalScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  tabRail: { paddingVertical: 10 },
  tabChip: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  tabChipText: { fontSize: 13, fontWeight: '700' },
  scrollContent: { paddingTop: 6 },
  card: { padding: 20 },
  docWrapper: { width: '100%' },
  docHeading: { fontSize: 21, fontWeight: '800', marginBottom: 4 },
  effectiveDate: { fontSize: 12, fontWeight: '600', marginBottom: 16 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 8,
  },
  paragraph: { fontSize: 14, lineHeight: 22, marginBottom: 12 },
  aboutLogoBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 16,
  },
  statBox: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    marginTop: 20,
    borderRadius: 18,
  },
  statItem: { alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: '900', color: '#F6C453' },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E2E8F0',
    marginTop: 2,
  },
});
