import React, { useState, useRef, useEffect } from 'react';
import {
  AccessibilityInfo,
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
  Easing,
  TouchableOpacity,
  AppState,
  AppStateStatus,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  checkLocationAndPushStatus,
  LocationAndPushStatus,
  openLocationDeviceSettings,
  requestRequiredLocationAndPush,
} from '../../../shared/utils/locationService';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  ShimmerButton,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';

interface LocationPermissionProps {
  navigation: any;
}

export default function LocationPermission({
  navigation,
}: LocationPermissionProps) {
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { width, isTablet, formMaxWidth, fs, contentPadding } = useResponsive();

  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [readiness, setReadiness] = useState<LocationAndPushStatus>({
    locationPermissionGranted: false,
    gpsEnabled: false,
    pushEnabled: false,
    readyForHome: false,
  });
  const sheetSlide = useRef(new Animated.Value(350)).current;
  const sheetFade = useRef(new Animated.Value(0)).current;

  const pulseAnim1 = useRef(new Animated.Value(0.4)).current;
  const pulseAnim2 = useRef(new Animated.Value(0.4)).current;
  const radarRotate = useRef(new Animated.Value(0)).current;
  const pinBounce = useRef(new Animated.Value(0)).current;

  const navigateToHome = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  };
  const navigateToHomeRef = useRef(navigateToHome);
  navigateToHomeRef.current = navigateToHome;

  const evaluateReadiness = async (autoEnter: boolean = true) => {
    try {
      const next = await checkLocationAndPushStatus();
      setReadiness(next);
      if (autoEnter && next.readyForHome) {
        navigateToHomeRef.current();
      }
      return next;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    let active = true;
    const loops: Animated.CompositeAnimation[] = [];

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && active) {
        await evaluateReadiness(true);
      }
    };

    const entranceAnim = Animated.parallel([
      Animated.spring(sheetSlide, {
        toValue: 0,
        tension: 60,
        friction: 11,
        useNativeDriver: true,
      }),
      Animated.timing(sheetFade, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]);
    entranceAnim.start();

    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;

        const pulseLoop = Animated.loop(
          Animated.parallel([
            Animated.sequence([
              Animated.timing(pulseAnim1, {
                toValue: 1.8,
                duration: 2600,
                easing: Easing.out(Easing.ease),
                useNativeDriver: true,
              }),
              Animated.timing(pulseAnim1, {
                toValue: 0.4,
                duration: 0,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.delay(1300),
              Animated.timing(pulseAnim2, {
                toValue: 1.8,
                duration: 2600,
                easing: Easing.out(Easing.ease),
                useNativeDriver: true,
              }),
              Animated.timing(pulseAnim2, {
                toValue: 0.4,
                duration: 0,
                useNativeDriver: true,
              }),
            ]),
          ]),
        );

        const radarLoop = Animated.loop(
          Animated.timing(radarRotate, {
            toValue: 1,
            duration: 8000,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        );

        const bounceLoop = Animated.loop(
          Animated.sequence([
            Animated.timing(pinBounce, {
              toValue: -8,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(pinBounce, {
              toValue: 0,
              duration: 1200,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        );

        loops.push(pulseLoop, radarLoop, bounceLoop);
        pulseLoop.start();
        radarLoop.start();
        bounceLoop.start();
      })
      .catch(() => {});

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );
    evaluateReadiness(true);
    return () => {
      active = false;
      entranceAnim.stop();
      loops.forEach(loop => loop.stop());
      subscription.remove();
    };
  }, [pinBounce, pulseAnim1, pulseAnim2, radarRotate, sheetFade, sheetSlide]);

  const handleRequestPermission = async () => {
    setLoading(true);
    setStatusMessage('');
    try {
      const result = await requestRequiredLocationAndPush();
      setReadiness(result.status);
      if (result.status.readyForHome) {
        navigateToHome();
      } else {
        setStatusMessage(
          result.error ||
            'Please allow Location access, turn on device GPS, and enable Push Alerts to continue to Home.',
        );
      }
    } catch {
      setStatusMessage(
        'Unable to verify Location & Push settings. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSettings = async () => {
    await openLocationDeviceSettings();
  };

  const radarSpin = radarRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const mapSurface = tokens.surface.base;
  const roadColor = isDark ? tokens.surface.elevated : tokens.surface.secondary;
  const majorRoadColor = isDark
    ? BRAND_COLORS.navySurface
    : BRAND_COLORS.slate200;
  const blockColor = tokens.surface.card;
  const overlayCardBg = tokens.surface.glassStrong;
  const overlayBorder = tokens.surface.glassBorder;

  return (
    <View style={[s.root, { backgroundColor: mapSurface }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      {/* Map background */}
      <View style={[s.mapBg, { backgroundColor: mapSurface }]}>
        {/* Search bar header */}
        <View
          style={[
            s.searchOverlay,
            {
              paddingTop: Math.max(insets.top + 8, 16),
              paddingHorizontal: contentPadding,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              s.backBtn,
              { backgroundColor: overlayCardBg, borderColor: overlayBorder },
            ]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <SvkIcon name="back" size={18} color={tokens.content.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              s.searchBar,
              { backgroundColor: overlayCardBg, borderColor: overlayBorder },
            ]}
            onPress={handleRequestPermission}
            activeOpacity={0.9}
          >
            <SvkIcon name="search" size={17} color={tokens.brand.primary} />
            <Text
              style={[s.searchPlaceholder, { color: tokens.content.tertiary }]}
            >
              Location & Push verification required for Home...
            </Text>
          </TouchableOpacity>

          <ThemeTogglePill compact />
        </View>

        {/* Stylized Vector Map Canvas */}
        <View style={[s.gridContainer, { backgroundColor: mapSurface }]}>
          <View style={[s.roadH1, { backgroundColor: roadColor }]} />
          <View style={[s.roadH2, { backgroundColor: majorRoadColor }]} />
          <View style={[s.roadV1, { backgroundColor: roadColor }]} />
          <View style={[s.roadV2, { backgroundColor: majorRoadColor }]} />
          <View
            style={[
              s.roadDiagonal,
              { width: width * 1.5, backgroundColor: roadColor },
            ]}
          />

          <View
            style={[
              s.building1,
              {
                backgroundColor: blockColor,
                borderColor: tokens.border.subtle,
              },
            ]}
          />
          <View
            style={[
              s.building2,
              {
                backgroundColor: blockColor,
                borderColor: tokens.border.subtle,
              },
            ]}
          />
          <View
            style={[
              s.building3,
              {
                backgroundColor: blockColor,
                borderColor: tokens.border.subtle,
              },
            ]}
          />
          <View style={s.parkArea} />
          <View style={s.riverArea} />

          {/* Radar marker */}
          <View style={s.pinCenterAnchor}>
            <Animated.View
              style={[
                s.pulseRing,
                {
                  borderColor: tokens.brand.gold,
                  transform: [{ scale: pulseAnim1 }],
                  opacity: pulseAnim1.interpolate({
                    inputRange: [0.4, 1.8],
                    outputRange: [0.7, 0],
                  }),
                },
              ]}
            />
            <Animated.View
              style={[
                s.pulseRing,
                {
                  borderColor: tokens.brand.primary,
                  transform: [{ scale: pulseAnim2 }],
                  opacity: pulseAnim2.interpolate({
                    inputRange: [0.4, 1.8],
                    outputRange: [0.7, 0],
                  }),
                },
              ]}
            />
            <Animated.View
              style={[
                s.radarBeam,
                {
                  borderTopColor: tokens.brand.gold,
                  transform: [{ rotate: radarSpin }],
                },
              ]}
            />
            <Animated.View
              style={[
                s.bouncingPinWrap,
                { transform: [{ translateY: pinBounce }] },
              ]}
            >
              <View
                style={[s.etaBadge, { backgroundColor: tokens.brand.gold }]}
              >
                <Text style={s.etaBadgeText}>10-Min Delivery Zone</Text>
              </View>
              <View
                style={[
                  s.pinGlowFrame,
                  {
                    backgroundColor: tokens.surface.card,
                    borderColor: tokens.brand.gold,
                  },
                ]}
              >
                <SvkIcon name="mapPin" color={tokens.brand.gold} size={28} />
              </View>
              <View style={s.pinShadowDot} />
            </Animated.View>
          </View>
        </View>
      </View>

      {/* Floating Bottom Sheet */}
      <Animated.View
        style={[
          s.bottomSheet,
          {
            backgroundColor: tokens.surface.card,
            borderColor: tokens.surface.glassBorder,
            paddingBottom: Math.max(insets.bottom + 18, 28),
            maxWidth: isTablet ? formMaxWidth + 80 : width,
            alignSelf: 'center',
            width: '100%',
            opacity: sheetFade,
            transform: [{ translateY: sheetSlide }],
          },
        ]}
      >
        <View style={[s.sheetHandle, { backgroundColor: tokens.brand.gold }]} />

        <View style={s.sheetContent}>
          <View style={s.locationHeader}>
            <View
              style={[
                s.pinIconBox,
                {
                  backgroundColor: tokens.brand.goldSoft,
                  borderColor: tokens.border.gold,
                },
              ]}
            >
              <SvkIcon name="mapPin" color={tokens.brand.gold} size={28} />
            </View>
            <View style={s.locationTextWrap}>
              <Text
                style={[
                  s.locationTitle,
                  { color: tokens.content.primary, fontSize: fs(21) },
                ]}
              >
                Enable Location & Push
              </Text>
              <Text
                style={[s.locationSub, { color: tokens.content.secondary }]}
              >
                Home requires Location access, active GPS, and Push
                Notifications for live delivery tracking & alerts.
              </Text>
            </View>
          </View>

          <View style={s.perksRow}>
            {[
              {
                label: 'Location Permission',
                active: readiness.locationPermissionGranted,
              },
              {
                label: 'GPS Enabled',
                active: readiness.gpsEnabled,
              },
              {
                label: 'Push Alerts',
                active: readiness.pushEnabled,
              },
            ].map(reqItem => (
              <View
                key={reqItem.label}
                style={[
                  s.perkPill,
                  {
                    backgroundColor: reqItem.active
                      ? tokens.semantic.successSoft
                      : tokens.brand.primarySoft,
                    borderColor: reqItem.active
                      ? tokens.semantic.success
                      : tokens.surface.glassBorder,
                  },
                ]}
              >
                <SvkIcon
                  name={reqItem.active ? 'checkCircle' : 'alertCircle'}
                  size={13}
                  color={
                    reqItem.active
                      ? tokens.semantic.success
                      : tokens.brand.primary
                  }
                />
                <Text
                  style={[
                    s.perkText,
                    {
                      color: reqItem.active
                        ? tokens.semantic.success
                        : tokens.content.primary,
                    },
                  ]}
                >
                  {reqItem.label}
                </Text>
              </View>
            ))}
          </View>

          {statusMessage ? (
            <View
              style={{
                backgroundColor: tokens.semantic.warningSoft,
                borderColor: tokens.semantic.warning,
                borderWidth: 1,
                borderRadius: 12,
                padding: 10,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: tokens.content.primary,
                  fontSize: 12.5,
                  fontWeight: '600',
                  textAlign: 'center',
                }}
              >
                {statusMessage}
              </Text>
            </View>
          ) : null}

          <ShimmerButton
            title="Enable Location & Push to Enter Home"
            variant={isDark ? 'champagne' : 'sapphire'}
            loading={loading}
            onPress={handleRequestPermission}
            accessibilityLabel="Enable Location and Push"
            leftIcon={
              <SvkIcon
                name="navigationRider"
                size={18}
                color={isDark ? '#0B1220' : '#FFFFFF'}
              />
            }
            style={{ marginBottom: 12 }}
          />

          <TouchableOpacity
            style={[
              s.secondaryBtn,
              {
                backgroundColor: isDark
                  ? 'rgba(255,255,255,0.06)'
                  : tokens.surface.secondary,
                borderColor: tokens.border.default,
              },
            ]}
            onPress={handleOpenSettings}
            activeOpacity={0.8}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Open Location Settings"
          >
            <SvkIcon name="settings" size={17} color={tokens.brand.primary} />
            <Text
              style={[s.secondaryBtnText, { color: tokens.content.primary }]}
            >
              Open Device Location Settings
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  mapBg: { flex: 1, position: 'relative' },
  searchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    elevation: 4,
  },
  searchBar: {
    flex: 1,
    height: 44,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
    borderWidth: 1,
    elevation: 4,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
  },
  gridContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roadH1: {
    position: 'absolute',
    top: '30%',
    left: 0,
    right: 0,
    height: 14,
  },
  roadH2: {
    position: 'absolute',
    top: '55%',
    left: 0,
    right: 0,
    height: 20,
  },
  roadV1: {
    position: 'absolute',
    left: '30%',
    top: 0,
    bottom: 0,
    width: 14,
  },
  roadV2: {
    position: 'absolute',
    left: '65%',
    top: 0,
    bottom: 0,
    width: 18,
  },
  roadDiagonal: {
    position: 'absolute',
    height: 12,
    transform: [{ rotate: '35deg' }],
  },
  building1: {
    position: 'absolute',
    top: '15%',
    left: '10%',
    width: 80,
    height: 70,
    borderRadius: 10,
    borderWidth: 1,
  },
  building2: {
    position: 'absolute',
    top: '38%',
    right: '8%',
    width: 90,
    height: 60,
    borderRadius: 10,
    borderWidth: 1,
  },
  building3: {
    position: 'absolute',
    bottom: '28%',
    left: '12%',
    width: 75,
    height: 75,
    borderRadius: 10,
    borderWidth: 1,
  },
  parkArea: {
    position: 'absolute',
    top: '18%',
    right: '12%',
    width: 85,
    height: 85,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  riverArea: {
    position: 'absolute',
    bottom: '22%',
    right: '-10%',
    width: 140,
    height: 90,
    backgroundColor: 'rgba(59, 130, 246, 0.14)',
    borderRadius: 45,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.25)',
  },
  pinCenterAnchor: {
    position: 'absolute',
    top: '42%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  pulseRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    backgroundColor: 'rgba(246, 196, 83, 0.08)',
  },
  radarBeam: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1,
    borderColor: 'rgba(246, 196, 83, 0.15)',
  },
  bouncingPinWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  etaBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
    elevation: 6,
  },
  etaBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#0B1220',
  },
  pinGlowFrame: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    elevation: 10,
  },
  pinShadowDot: {
    width: 12,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.35)',
    marginTop: 4,
  },
  bottomSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1.2,
    borderBottomWidth: 0,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 18,
  },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
    opacity: 0.85,
  },
  sheetContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    marginBottom: 16,
  },
  pinIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1.2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationTextWrap: {
    flex: 1,
    paddingTop: 2,
  },
  locationTitle: {
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  locationSub: {
    fontSize: 13,
    lineHeight: 19,
  },
  perksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  perkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    gap: 5,
  },
  perkText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    borderRadius: 18,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.2,
  },
  secondaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
});
