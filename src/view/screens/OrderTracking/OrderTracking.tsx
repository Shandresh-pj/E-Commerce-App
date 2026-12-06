import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  Pressable,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { Surface } from '../../../design-system/surfaces/Surface';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { Badge } from '../../../design-system/components/Badge';
import { Button } from '../../../design-system/components/Button';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { FadeInSlideView } from '../../../design-system/components/AnimatedPrimitives';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';

const TRACKING_STAGES = [
  { stage: 'Order Confirmed', time: '10:15 AM', done: true },
  { stage: 'Curated & Packed', time: '10:20 AM', done: true },
  { stage: 'Out for Delivery', time: '10:35 AM', done: true, current: true },
  { stage: 'Delivered With Care', time: 'ETA 10:52 AM', done: false },
];

export const OrderTrackingScreen = ({ navigation, route }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { maxContentWidth, contentPadding } = useResponsive();
  const orderId = route?.params?.orderNumber || 'SVK-2026-7892';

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

  const riderAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: riderFloat.value }],
  }));

  return (
    <MovingBackground style={styles.safeArea}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader title="Live Tracking" subtitle={`Order #${orderId}`} />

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
        <FadeInSlideView delay={40}>
          <Surface
            variant="card"
            radius="xl"
            elevation="medium"
            style={styles.mapCard}
          >
            <View
              style={[
                styles.mapPlaceholder,
                { backgroundColor: isDark ? '#0A1229' : '#EEF2FA' },
              ]}
            >
              <SvkIcon name="mapPin" size={44} color={tokens.brand.primary} />
              <Text
                style={[styles.mapText, { color: tokens.content.secondary }]}
              >
                Live Concierge Route Active
              </Text>
              <Animated.View
                style={[
                  styles.riderPin,
                  { backgroundColor: tokens.brand.gold },
                  riderAnimStyle,
                ]}
              >
                <SvkIcon name="navigationRider" size={20} color="#0B1220" />
              </Animated.View>
            </View>
          </Surface>
        </FadeInSlideView>

        <FadeInSlideView delay={90}>
          <Surface variant="card" radius="lg" bordered style={styles.etaCard}>
            <View style={styles.etaRow}>
              <View>
                <Badge label="ON THE WAY" variant="success" size="sm" />
                <Text
                  style={[styles.etaTitle, { color: tokens.content.primary }]}
                >
                  Arriving in 18 mins
                </Text>
                <Text
                  style={[
                    styles.orderIdText,
                    { color: tokens.content.tertiary },
                  ]}
                >
                  Order ID #{orderId}
                </Text>
              </View>
              <SvkIcon name="truck" size={34} color={tokens.brand.primary} />
            </View>
          </Surface>
        </FadeInSlideView>

        <FadeInSlideView delay={140}>
          <Surface
            variant="card"
            radius="lg"
            bordered
            style={styles.partnerCard}
          >
            <View style={styles.partnerRow}>
              <Image
                source={{
                  uri: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=60',
                }}
                style={styles.partnerAvatar}
              />
              <View style={{ flex: 1, marginLeft: SPACING.md }}>
                <Text
                  style={[
                    styles.partnerName,
                    { color: tokens.content.primary },
                  ]}
                >
                  Rohit Sharma
                </Text>
                <View style={styles.ratingRow}>
                  <SvkIcon name="star" size={14} color="#F59E0B" />
                  <Text
                    style={[
                      styles.partnerRating,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    4.9 (520 Deliveries)
                  </Text>
                </View>
              </View>
              <Pressable
                style={[
                  styles.phoneBtn,
                  { backgroundColor: tokens.brand.primarySoft },
                ]}
              >
                <SvkIcon name="phone" size={19} color={tokens.brand.primary} />
              </Pressable>
            </View>
          </Surface>
        </FadeInSlideView>

        <FadeInSlideView delay={190}>
          <Surface
            variant="card"
            radius="lg"
            bordered
            style={styles.timelineCard}
          >
            <Text
              style={[styles.timelineHeader, { color: tokens.content.primary }]}
            >
              Delivery Progress
            </Text>

            {TRACKING_STAGES.map((step, idx) => (
              <FadeInSlideView
                key={idx}
                delay={210 + idx * 55}
                direction="left"
                distance={16}
              >
                <View style={styles.timelineRow}>
                  <View style={styles.timelineIconColumn}>
                    <View
                      style={[
                        styles.timelineDot,
                        {
                          backgroundColor: step.current
                            ? tokens.brand.gold
                            : step.done
                            ? tokens.semantic.success
                            : tokens.border.default,
                        },
                      ]}
                    >
                      <SvkIcon
                        name={step.done ? 'checkCircle' : 'clock'}
                        size={14}
                        color={
                          step.current
                            ? '#0B1220'
                            : step.done
                            ? '#FFFFFF'
                            : tokens.content.tertiary
                        }
                      />
                    </View>
                    {idx < TRACKING_STAGES.length - 1 && (
                      <View
                        style={[
                          styles.timelineLine,
                          {
                            backgroundColor: step.done
                              ? tokens.semantic.success
                              : tokens.border.default,
                          },
                        ]}
                      />
                    )}
                  </View>

                  <View style={styles.timelineTextColumn}>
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
                        { color: tokens.content.tertiary },
                      ]}
                    >
                      {step.time}
                    </Text>
                  </View>
                </View>
              </FadeInSlideView>
            ))}
          </Surface>
        </FadeInSlideView>

        <Button
          title="Back to Home"
          onPress={() => navigation.navigate('Home')}
          variant="outline"
          style={{ marginTop: SPACING.lg }}
        />
      </ScrollView>
    </MovingBackground>
  );
};

export default OrderTrackingScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md },
  mapCard: { height: 200, overflow: 'hidden', marginBottom: SPACING.lg },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  mapText: { ...TYPOGRAPHY.title, marginTop: 8 },
  riderPin: {
    position: 'absolute',
    top: 56,
    right: 68,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  etaCard: { padding: SPACING.lg, marginBottom: SPACING.lg },
  etaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  etaTitle: { ...TYPOGRAPHY.headingL, marginTop: 4 },
  orderIdText: { ...TYPOGRAPHY.caption, marginTop: 2 },
  partnerCard: { padding: SPACING.lg, marginBottom: SPACING.lg },
  partnerRow: { flexDirection: 'row', alignItems: 'center' },
  partnerAvatar: { width: 48, height: 48, borderRadius: 24 },
  partnerName: { ...TYPOGRAPHY.title },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  partnerRating: { ...TYPOGRAPHY.caption, marginLeft: 4 },
  phoneBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineCard: { padding: SPACING.lg },
  timelineHeader: { ...TYPOGRAPHY.headingS, marginBottom: SPACING.lg },
  timelineRow: { flexDirection: 'row', marginBottom: SPACING.md },
  timelineIconColumn: { alignItems: 'center', marginRight: SPACING.md },
  timelineDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: { width: 2, height: 28, marginVertical: 2 },
  timelineTextColumn: { flex: 1 },
  stageTitle: { ...TYPOGRAPHY.title },
  stageTime: { ...TYPOGRAPHY.caption, marginTop: 2 },
});
