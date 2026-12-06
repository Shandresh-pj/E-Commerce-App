import React, { useEffect, useId } from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { useResponsive } from '../../../hooks/useResponsive';

export type CardKind = 'Credit Card' | 'Debit Card';
export type CardNetwork = 'visa' | 'mastercard' | 'amex' | 'rupay' | 'svk';

export interface CardVisualPalette {
  gradient: [string, string, string];
  accent: string;
  secondaryGlow: string;
  border: string;
  label: string;
}

export const detectCardNetwork = (rawDigits: string): CardNetwork => {
  const clean = rawDigits.replace(/\D/g, '');
  if (/^4/.test(clean)) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(clean)) {
    return 'mastercard';
  }
  if (/^(34|37)/.test(clean)) return 'amex';
  if (/^(60|6521|6522|81|82|508)/.test(clean)) return 'rupay';
  return 'svk';
};

export const getCardNetworkPalette = (
  network: CardNetwork,
  cardKind: CardKind,
): CardVisualPalette => {
  switch (network) {
    case 'visa':
      return {
        gradient:
          cardKind === 'Debit Card'
            ? ['#091D3E', '#1D4ED8', '#081736']
            : ['#081233', '#2563EB', '#0F2257'],
        accent: '#F5C451',
        secondaryGlow: '#60A5FA',
        border: 'rgba(96, 165, 250, 0.50)',
        label: 'VISA',
      };
    case 'mastercard':
      return {
        gradient: ['#190D24', '#4C173B', '#090D1D'],
        accent: '#FB7185',
        secondaryGlow: '#F59E0B',
        border: 'rgba(251, 113, 133, 0.50)',
        label: 'MASTERCARD',
      };
    case 'amex':
      return {
        gradient: ['#1E293B', '#3E4C63', '#0B1324'],
        accent: '#E2E8F0',
        secondaryGlow: '#94A3B8',
        border: 'rgba(226, 232, 240, 0.52)',
        label: 'AMEX',
      };
    case 'rupay':
      return {
        gradient: ['#171342', '#3730A3', '#0B3E5E'],
        accent: '#22D3EE',
        secondaryGlow: '#818CF8',
        border: 'rgba(34, 211, 238, 0.48)',
        label: 'RUPAY',
      };
    default:
      return {
        gradient:
          cardKind === 'Debit Card'
            ? ['#06132B', '#142958', '#040A19']
            : ['#050B1C', '#122146', '#1B2D5C'],
        accent: BRAND_COLORS.gold,
        secondaryGlow: BRAND_COLORS.primaryLight,
        border: 'rgba(245, 196, 81, 0.52)',
        label: 'SVK PAY',
      };
  }
};

export const formatCardDisplayNumber = (
  rawDigits: string,
  maskRest: boolean = false,
): string => {
  const hasMaskChar = rawDigits.includes('•') || rawDigits.includes('*');
  const digits = rawDigits.replace(/\D/g, '').slice(0, 16);
  if (!digits) {
    return '••••   ••••   ••••   ••••';
  }
  if ((maskRest || (hasMaskChar && digits.length <= 4)) && digits.length >= 4) {
    return `••••   ••••   ••••   ${digits.slice(-4)}`;
  }
  const padded = digits.padEnd(16, '•');
  const groups = [
    padded.slice(0, 4),
    padded.slice(4, 8),
    padded.slice(8, 12),
    padded.slice(12, 16),
  ];
  return groups.join('   ');
};

interface InteractivePaymentCardProps {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvv: string;
  cardKind: CardKind;
  networkOverride?: CardNetwork;
  flipped?: boolean;
  maskNumber?: boolean;
  onToggleFlip?: () => void;
  compact?: boolean;
}

export const InteractivePaymentCard: React.FC<InteractivePaymentCardProps> = ({
  cardNumber,
  cardHolder,
  expiry,
  cvv,
  cardKind,
  networkOverride,
  flipped = false,
  maskNumber = false,
  onToggleFlip,
  compact = false,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');
  const { width, isSmallPhone, isTablet, isLandscape, fs, rs, contentPadding } =
    useResponsive();

  const network = networkOverride || detectCardNetwork(cardNumber);
  const palette = getCardNetworkPalette(network, cardKind);

  const flipProgress = useSharedValue(flipped ? 180 : 0);
  const shimmerX = useSharedValue(-240);
  const pressScale = useSharedValue(1);
  const ambientSway = useSharedValue(0);
  const holoPulse = useSharedValue(1);

  useEffect(() => {
    flipProgress.value = withSpring(flipped ? 180 : 0, {
      damping: 16,
      stiffness: 155,
      mass: 0.9,
    });
  }, [flipped, flipProgress]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        shimmerX.value = withRepeat(
          withSequence(
            withDelay(
              1400,
              withTiming(500, {
                duration: 1350,
                easing: Easing.inOut(Easing.ease),
              }),
            ),
            withTiming(-240, { duration: 0 }),
          ),
          -1,
          false,
        );
        ambientSway.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
            withTiming(-1, {
              duration: 3200,
              easing: Easing.inOut(Easing.sin),
            }),
          ),
          -1,
          true,
        );
        holoPulse.value = withRepeat(
          withSequence(
            withTiming(1.09, {
              duration: 1800,
              easing: Easing.inOut(Easing.ease),
            }),
            withTiming(0.95, {
              duration: 1800,
              easing: Easing.inOut(Easing.ease),
            }),
          ),
          -1,
          true,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [ambientSway, holoPulse, shimmerX]);

  const containerAnimStyle = useAnimatedStyle(() => {
    const tiltX = interpolate(ambientSway.value, [-1, 1], [-1.4, 1.4]);
    const tiltY = interpolate(ambientSway.value, [-1, 1], [-2.0, 2.0]);
    return {
      transform: [
        { perspective: 1200 },
        { scale: pressScale.value },
        { rotateX: `${tiltX}deg` },
        { rotateY: `${tiltY}deg` },
      ],
    };
  });

  const frontFaceStyle = useAnimatedStyle(() => {
    const rotateY = `${flipProgress.value}deg`;
    const opacity = interpolate(
      flipProgress.value,
      [0, 89, 90, 180],
      [1, 1, 0, 0],
    );
    return {
      opacity,
      transform: [{ perspective: 1200 }, { rotateY }],
    };
  });

  const backFaceStyle = useAnimatedStyle(() => {
    const rotateY = `${flipProgress.value + 180}deg`;
    const opacity = interpolate(
      flipProgress.value,
      [0, 89, 90, 180],
      [0, 0, 1, 1],
    );
    return {
      opacity,
      transform: [{ perspective: 1200 }, { rotateY }],
    };
  });

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }, { skewX: '-24deg' }],
  }));

  const holoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: holoPulse.value }],
  }));

  const renderBrandEmblem = () => {
    if (network === 'mastercard') {
      return (
        <View style={styles.brandRow}>
          <Svg width={rs(44)} height={rs(28)} viewBox="0 0 44 28" fill="none">
            <Circle cx="16" cy="14" r="11" fill="#EF4444" fillOpacity="0.92" />
            <Circle cx="28" cy="14" r="11" fill="#F59E0B" fillOpacity="0.88" />
          </Svg>
        </View>
      );
    }
    if (network === 'visa') {
      return (
        <View style={styles.visaLogoBox}>
          <Text style={[styles.visaText, { fontSize: fs(19) }]}>VISA</Text>
        </View>
      );
    }
    if (network === 'rupay') {
      return (
        <View style={styles.brandBadgePill}>
          <Text
            style={[
              styles.brandBadgeLabel,
              { color: '#22D3EE', fontSize: fs(11) },
            ]}
          >
            RuPay
          </Text>
        </View>
      );
    }
    if (network === 'amex') {
      return (
        <View
          style={[
            styles.brandBadgePill,
            { borderColor: 'rgba(226,232,240,0.4)' },
          ]}
        >
          <Text
            style={[
              styles.brandBadgeLabel,
              { color: '#F8FAFC', fontSize: fs(11) },
            ]}
          >
            AMEX
          </Text>
        </View>
      );
    }
    return (
      <View
        style={[
          styles.brandBadgePill,
          { borderColor: 'rgba(245,196,81,0.45)' },
        ]}
      >
        <Text
          style={[
            styles.brandBadgeLabel,
            { color: BRAND_COLORS.gold, fontSize: fs(10.5) },
          ]}
        >
          SVK E-COM
        </Text>
      </View>
    );
  };

  // Fluid responsive geometry matching ID-1 ISO 7810 ratio across every screen size
  const isWide = isTablet || isLandscape;
  const maxCardW = compact
    ? Math.min(width - contentPadding * 2, isSmallPhone ? 310 : 350)
    : Math.min(
        width - contentPadding * 2,
        isWide ? 420 : isSmallPhone ? 320 : 390,
      );
  const cardPad = compact || isSmallPhone ? 15 : isTablet ? 22 : 19;

  const displayNum = formatCardDisplayNumber(cardNumber, maskNumber);
  const displayHolder = cardHolder.trim()
    ? cardHolder.trim().toUpperCase()
    : 'CARDHOLDER NAME';
  const displayExpiry = expiry.trim() ? expiry.trim() : 'MM/YY';
  const displayCvv = cvv.trim() ? cvv.trim() : '•••';

  return (
    <Pressable
      onPress={onToggleFlip}
      onPressIn={() => {
        pressScale.value = withSpring(0.97, { damping: 16, stiffness: 300 });
      }}
      onPressOut={() => {
        pressScale.value = withSpring(1, { damping: 14, stiffness: 220 });
      }}
      accessibilityRole="button"
      accessibilityLabel={`${cardKind} Preview Card`}
    >
      <Animated.View
        style={[
          styles.stageWrapper,
          { maxWidth: maxCardW },
          containerAnimStyle,
        ]}
      >
        {/* FRONT FACE */}
        <Animated.View style={[styles.cardFace, frontFaceStyle]}>
          <LinearGradient
            colors={palette.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.cardSurface,
              {
                borderColor: palette.border,
                padding: cardPad,
              },
            ]}
          >
            {/* Precision Guilloché Waves, Prism Bevel & Dual Radial Glow */}
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Svg width="100%" height="100%" viewBox="0 0 340 214">
                <Defs>
                  <RadialGradient
                    id={`cardGlow-${uid}`}
                    cx="80%"
                    cy="20%"
                    r="64%"
                  >
                    <Stop
                      offset="0%"
                      stopColor={palette.accent}
                      stopOpacity="0.30"
                    />
                    <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </RadialGradient>
                  <RadialGradient
                    id={`cardGlowSecondary-${uid}`}
                    cx="18%"
                    cy="85%"
                    r="55%"
                  >
                    <Stop
                      offset="0%"
                      stopColor={palette.secondaryGlow}
                      stopOpacity="0.22"
                    />
                    <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </RadialGradient>
                </Defs>
                <Rect
                  x="0"
                  y="0"
                  width="340"
                  height="214"
                  fill={`url(#cardGlow-${uid})`}
                />
                <Rect
                  x="0"
                  y="0"
                  width="340"
                  height="214"
                  fill={`url(#cardGlowSecondary-${uid})`}
                />
                {/* Faceted Metallic Corner Ribbons */}
                <Polygon
                  points="210,0 340,0 340,126"
                  fill="rgba(255,255,255,0.045)"
                />
                <Polygon
                  points="0,140 96,214 0,214"
                  fill="rgba(255,255,255,0.035)"
                />
                {/* Fine Guilloché Contour Waves */}
                <Path
                  d="M -10 156 Q 90 112 180 148 T 350 120"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="1.2"
                  fill="none"
                />
                <Path
                  d="M -10 168 Q 95 124 185 158 T 350 132"
                  stroke="rgba(255,255,255,0.05)"
                  strokeWidth="1"
                  fill="none"
                />
                <Circle
                  cx="296"
                  cy="38"
                  r="86"
                  stroke="rgba(255,255,255,0.09)"
                  strokeWidth="1.1"
                  fill="none"
                />
              </Svg>
            </View>

            {/* Satin Edge Rim */}
            <View pointerEvents="none" style={styles.edgeHighlight} />

            {/* Specular Sheen Sweep */}
            <Animated.View
              pointerEvents="none"
              style={[styles.sheenBeam, shimmerStyle]}
            />

            {/* Top Header Row: Card Kind Pill + Network Monogram */}
            <View style={styles.topRow}>
              <View style={styles.kindTag}>
                <Text style={[styles.kindTagText, { color: palette.accent }]}>
                  {cardKind.toUpperCase()}
                </Text>
              </View>
              {renderBrandEmblem()}
            </View>

            {/* EMV Brushed Metallic Chip + NFC Contactless + Iridescent Hologram */}
            <View style={styles.chipRow}>
              <View style={styles.chipLeftCluster}>
                <Svg
                  width={rs(40)}
                  height={rs(28)}
                  viewBox="0 0 42 30"
                  fill="none"
                >
                  <Rect
                    x="1"
                    y="1"
                    width="40"
                    height="28"
                    rx="6"
                    fill="#F5C451"
                    stroke="#FDE68A"
                    strokeWidth="1.3"
                  />
                  <Rect
                    x="14"
                    y="9"
                    width="14"
                    height="12"
                    rx="3"
                    fill="none"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                  <Line
                    x1="1"
                    y1="11"
                    x2="14"
                    y2="11"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                  <Line
                    x1="1"
                    y1="19"
                    x2="14"
                    y2="19"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                  <Line
                    x1="28"
                    y1="11"
                    x2="41"
                    y2="11"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                  <Line
                    x1="28"
                    y1="19"
                    x2="41"
                    y2="19"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                  <Line
                    x1="14"
                    y1="1"
                    x2="14"
                    y2="29"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                  <Line
                    x1="28"
                    y1="1"
                    x2="28"
                    y2="29"
                    stroke="#92400E"
                    strokeWidth="1"
                  />
                </Svg>

                <Svg
                  width={rs(20)}
                  height={rs(20)}
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <Path
                    d="M6.5 8.5C8.2 10.5 8.2 13.5 6.5 15.5"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <Path
                    d="M10.5 6C13.4 9.3 13.4 14.7 10.5 18"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <Path
                    d="M14.5 3.5C18.6 8.2 18.6 15.8 14.5 20.5"
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </Svg>
              </View>

              {/* Kinetic Hologram Prism Emblem */}
              <Animated.View style={[styles.holoSeal, holoStyle]}>
                <Svg
                  width={rs(24)}
                  height={rs(24)}
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <Polygon
                    points="12,2 21,12 12,22 3,12"
                    fill="rgba(245,196,81,0.18)"
                    stroke="rgba(253,230,138,0.65)"
                    strokeWidth="1.2"
                  />
                  <Circle cx="12" cy="12" r="3" fill={palette.accent} />
                </Svg>
              </Animated.View>
            </View>

            {/* Live Card Number Display */}
            <Text
              style={[
                styles.cardNumberText,
                {
                  fontSize: fs(
                    compact || isSmallPhone ? 15.5 : isTablet ? 20 : 18,
                  ),
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {displayNum}
            </Text>

            {/* Footer: Card Holder + Valid Thru */}
            <View style={styles.footerRow}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={styles.metaCaption}>CARD HOLDER</Text>
                <Text
                  style={[
                    styles.metaValue,
                    { fontSize: fs(isSmallPhone ? 11.5 : 13) },
                  ]}
                  numberOfLines={1}
                >
                  {displayHolder}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.metaCaption}>VALID THRU</Text>
                <Text
                  style={[
                    styles.metaValue,
                    { fontSize: fs(isSmallPhone ? 11.5 : 13) },
                  ]}
                >
                  {displayExpiry}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* BACK FACE (3D Flipped CVV View) */}
        <Animated.View
          style={[styles.cardFace, styles.cardFaceBack, backFaceStyle]}
        >
          <LinearGradient
            colors={palette.gradient}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[
              styles.cardSurface,
              styles.backSurfacePadding,
              { borderColor: palette.border },
            ]}
          >
            <View style={styles.magStripe} />

            <View style={styles.backInnerBody}>
              <View style={styles.signatureRow}>
                <View style={styles.signatureStrip}>
                  <Text style={styles.signatureHint} numberOfLines={1}>
                    {displayHolder}
                  </Text>
                </View>
                <View style={styles.cvvBox}>
                  <Text style={styles.cvvCaption}>CVV</Text>
                  <Text style={styles.cvvValue}>{displayCvv}</Text>
                </View>
              </View>

              <View style={styles.backFooterNoteRow}>
                <Text style={styles.backSecurityNote}>
                  SVK E-COM PCI-DSS Encrypted Vault • Tap card to flip
                </Text>
                {renderBrandEmblem()}
              </View>
            </View>
          </LinearGradient>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  stageWrapper: {
    width: '100%',
    aspectRatio: 1.586,
    alignSelf: 'center',
    position: 'relative',
  },
  cardFace: {
    ...StyleSheet.absoluteFillObject,
    backfaceVisibility: 'hidden',
  },
  cardFaceBack: {
    backfaceVisibility: 'hidden',
  },
  cardSurface: {
    flex: 1,
    borderRadius: 24,
    borderWidth: 1.4,
    justifyContent: 'space-between',
    overflow: 'hidden',
    shadowColor: '#040814',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.36,
    shadowRadius: 22,
    elevation: 14,
  },
  backSurfacePadding: {
    padding: 0,
    paddingTop: 22,
    paddingBottom: 16,
  },
  edgeHighlight: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  sheenBeam: {
    position: 'absolute',
    top: -32,
    bottom: -32,
    width: 72,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kindTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  kindTagText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  brandRow: {
    alignItems: 'flex-end',
  },
  visaLogoBox: {
    paddingHorizontal: 6,
  },
  visaText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 1.4,
  },
  brandBadgePill: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.45)',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  brandBadgeLabel: {
    fontWeight: '900',
    letterSpacing: 1,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  chipLeftCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  holoSeal: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardNumberText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 1.4,
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    marginVertical: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  metaCaption: {
    color: 'rgba(226, 232, 240, 0.68)',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  metaValue: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  magStripe: {
    width: '100%',
    height: 40,
    backgroundColor: '#030712',
  },
  backInnerBody: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  signatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  signatureStrip: {
    flex: 1,
    height: 36,
    borderRadius: 6,
    backgroundColor: 'rgba(241, 245, 249, 0.92)',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  signatureHint: {
    color: '#334155',
    fontSize: 12,
    fontStyle: 'italic',
    fontWeight: '700',
  },
  cvvBox: {
    width: 68,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cvvCaption: {
    color: '#64748B',
    fontSize: 8,
    fontWeight: '800',
  },
  cvvValue: {
    color: '#0F172A',
    fontSize: 13.5,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  backFooterNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backSecurityNote: {
    flex: 1,
    color: 'rgba(226, 232, 240, 0.72)',
    fontSize: 9.5,
    fontWeight: '600',
  },
});

export default InteractivePaymentCard;
