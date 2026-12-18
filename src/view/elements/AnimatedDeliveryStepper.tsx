import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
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
  LinearGradient as SvgGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { SvkIcon } from '../../design-system/icons/SvkIcon';

export interface DeliveryStepDef {
  id: number;
  label: string;
}

interface AnimatedDeliveryStepperProps {
  steps: readonly DeliveryStepDef[];
  currentStep: number;
}

const TRAVEL_DURATION_MS = 1250;

const MiniRealisticRiderSvg: React.FC<{
  width: number;
  height: number;
  isDark: boolean;
  isTraveling: boolean;
}> = ({ width, height, isDark, isTraveling }) => (
  <Svg width={width} height={height} viewBox="0 0 64 48" fill="none">
    <Defs>
      <SvgGradient id="riderShell" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor={isDark ? '#E2E8F0' : '#FFFFFF'} />
        <Stop offset="100%" stopColor={isDark ? '#94A3B8' : '#CBD5E1'} />
      </SvgGradient>
      <SvgGradient id="sapphireAccent" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#3B82F6" />
        <Stop offset="100%" stopColor="#1E3A8A" />
      </SvgGradient>
      <SvgGradient id="helmetShell" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#1E40AF" />
        <Stop offset="100%" stopColor="#0F172A" />
      </SvgGradient>
      <SvgGradient id="packBox" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#2563EB" />
        <Stop offset="100%" stopColor="#1D4ED8" />
      </SvgGradient>
      <SvgGradient id="headBeam" x1="0" y1="0.5" x2="1" y2="0.5">
        <Stop offset="0%" stopColor="#93C5FD" stopOpacity="0.65" />
        <Stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
      </SvgGradient>
    </Defs>

    {/* Ground contact shadow */}
    <Rect
      x={8}
      y={43}
      width={44}
      height={3}
      rx={1.5}
      fill={isDark ? 'rgba(96, 165, 250, 0.22)' : 'rgba(15, 23, 42, 0.14)'}
    />

    {/* Subtle headlight beam when cruising */}
    {isTraveling && (
      <Polygon points="50,23 64,18 64,31 50,27" fill="url(#headBeam)" />
    )}

    {/* Compact insulated courier parcel box */}
    <Rect x={8} y={14} width={16} height={13} rx={3.5} fill="url(#packBox)" />
    <Rect x={11} y={19} width={10} height={2} rx={1} fill="#93C5FD" />

    {/* Courier rider silhouette: tailored jacket + arm + trousers */}
    <Path
      d="M27 16 C27.5 13, 33 12.5, 36.5 15.5 L40.5 25.5 L30.5 25.5 Z"
      fill="url(#sapphireAccent)"
    />
    <Path
      d="M35.5 16.5 L45 19.8"
      stroke="#60A5FA"
      strokeWidth={3.1}
      strokeLinecap="round"
    />
    <Path
      d="M31 25.5 L39 25.5 L41 34 L36 34 Z"
      fill={isDark ? '#CBD5E1' : '#334155'}
    />
    {/* Shoe */}
    <Rect x={35} y={33} width={7} height={3.2} rx={1.6} fill="#0F172A" />

    {/* Aerodynamic realistic helmet + tinted visor */}
    <Circle cx={33.5} cy={9.5} r={5.4} fill="url(#helmetShell)" />
    <Path
      d="M34.2 7.5 C37 7.5, 39.2 8.8, 39 10.6 C37.2 11.4, 34.8 11.2, 34.2 10 Z"
      fill="#38BDF8"
    />

    {/* Sleek scooter chassis */}
    <Path
      d="M12 31.5 C13.5 26.5, 20.5 25.5, 28 26.5 L37.5 26.5 L43.5 16.8 L49 17.6 L46.5 28.5 C49.5 29.8, 52.2 32.5, 53 35.5 L15.5 35.5 Z"
      fill="url(#riderShell)"
    />
    {/* Sapphire body stripe */}
    <Path
      d="M16 32 L46 32"
      stroke="#2563EB"
      strokeWidth={2}
      strokeLinecap="round"
    />
    {/* Contoured seat */}
    <Path
      d="M23.5 25.2 L35.5 25.2"
      stroke="#0F172A"
      strokeWidth={3.4}
      strokeLinecap="round"
    />
    {/* Handlebar + LED headlamp */}
    <Path
      d="M44 17 L48.5 16"
      stroke="#0F172A"
      strokeWidth={2.4}
      strokeLinecap="round"
    />
    <Circle cx={50.2} cy={24.5} r={2.3} fill="#E0F2FE" />

    {/* Rear wheel + alloy rim */}
    <Circle cx={19} cy={38} r={6.4} fill="#0F172A" />
    <Circle cx={19} cy={38} r={3.1} fill="#E2E8F0" />
    <Circle cx={19} cy={38} r={1.2} fill="#2563EB" />

    {/* Front wheel + alloy rim */}
    <Circle cx={47} cy={38} r={6.4} fill="#0F172A" />
    <Circle cx={47} cy={38} r={3.1} fill="#E2E8F0" />
    <Circle cx={47} cy={38} r={1.2} fill="#2563EB" />
  </Svg>
);

export const AnimatedDeliveryStepper: React.FC<AnimatedDeliveryStepperProps> = ({
  steps,
  currentStep,
}) => {
  const { tokens, isDark } = useTheme();
  const { isSmallPhone, isTablet } = useResponsive();
  const [trackWidth, setTrackWidth] = useState(0);
  const [isTraveling, setIsTraveling] = useState(false);
  const prevStepRef = useRef<number>(currentStep);

  // Slightly larger courier proportions for clear, crisp visibility along the line
  const riderW = isSmallPhone ? 36 : isTablet ? 48 : 42;
  const riderH = isSmallPhone ? 27 : isTablet ? 36 : 32;
  const railInset = isSmallPhone ? 22 : 26;

  const clampedIdx = Math.max(0, Math.min(steps.length - 1, currentStep - 1));
  const progressRatio = steps.length > 1 ? clampedIdx / (steps.length - 1) : 1;

  const riderRatio = useSharedValue(progressRatio);
  const steadyGlideY = useSharedValue(0);
  const leanDeg = useSharedValue(0);
  const facingDir = useSharedValue(1);
  const trailOpacity = useSharedValue(0);
  const reactionPop = useSharedValue(1);
  const cuteReactionFloat = useSharedValue(0);

  useEffect(() => {
    const prevStep = prevStepRef.current;
    prevStepRef.current = currentStep;
    const moving = currentStep !== prevStep;

    if (!moving) {
      riderRatio.value = progressRatio;
      return;
    }

    const forward = currentStep > prevStep;
    setIsTraveling(true);
    facingDir.value = forward ? 1 : -1;

    // Smooth, steady horizontal cruise along the delivery line (no jumping/hopping)
    riderRatio.value = withTiming(progressRatio, {
      duration: TRAVEL_DURATION_MS,
      easing: Easing.inOut(Easing.cubic),
    });

    // Subtle, calm aerodynamic glide tilt — steady on track without wheelies or hops
    leanDeg.value = withSequence(
      withTiming(forward ? 2.5 : -2.5, {
        duration: 280,
        easing: Easing.out(Easing.quad),
      }),
      withDelay(
        680,
        withTiming(0, {
          duration: 290,
          easing: Easing.inOut(Easing.cubic),
        }),
      ),
    );

    trailOpacity.value = withSequence(
      withTiming(1, { duration: 180 }),
      withDelay(800, withTiming(0, { duration: 270 })),
    );

    reactionPop.value = withSequence(
      withTiming(0.88, { duration: 120 }),
      withDelay(
        TRAVEL_DURATION_MS - 200,
        withSpring(1, { damping: 12, stiffness: 220 }),
      ),
    );

    const settleTimer = setTimeout(() => {
      facingDir.value = 1;
      setIsTraveling(false);
    }, TRAVEL_DURATION_MS + 60);

    return () => clearTimeout(settleTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, progressRatio]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        // Very gentle engine hum / breeze float for cute reaction bubble (never jumps!)
        steadyGlideY.value = withRepeat(
          withSequence(
            withTiming(-0.6, { duration: 900, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
          true,
        );
        cuteReactionFloat.value = withRepeat(
          withSequence(
            withTiming(-3, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
          ),
          -1,
          true,
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [steadyGlideY, cuteReactionFloat]);

  // Center rider along the horizontal track line from center of stop 1 to center of last stop
  const railLength = Math.max(0, trackWidth - railInset * 2);

  const riderAnimStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: railInset + riderRatio.value * railLength - riderW * 0.5,
      },
      { translateY: steadyGlideY.value },
      { scaleX: facingDir.value },
      { rotate: `${leanDeg.value}deg` },
    ],
  }));

  const cuteBubbleStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: railInset + riderRatio.value * railLength - 18,
      },
      { translateY: cuteReactionFloat.value },
      { scale: reactionPop.value },
    ],
  }));

  const breezeAnimStyle = useAnimatedStyle(() => ({
    opacity: trailOpacity.value,
    transform: [
      {
        translateX:
          railInset +
          riderRatio.value * railLength +
          (facingDir.value === 1 ? -riderW * 0.82 : riderW * 0.48),
      },
    ],
  }));

  const fillAnimStyle = useAnimatedStyle(() => ({
    width: `${Math.max(4, riderRatio.value * 100)}%`,
  }));

  const reactionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reactionPop.value }],
  }));

  const stopCaption = isTraveling
    ? currentStep === 2
      ? 'Scooting to Shipping...'
      : currentStep === 3
      ? 'Zooming to Payment...'
      : currentStep === 4
      ? 'Heading to Final Review!'
      : 'Gliding back smoothly...'
    : currentStep === 1
    ? 'Ready at Delivery Pin'
    : currentStep === 2
    ? 'Picking Delivery Speed'
    : currentStep === 3
    ? 'Choosing Safe Payment'
    : 'Parcel Ready · Final Stop!';

  const reactionTag = isTraveling
    ? '💨 Zoom'
    : currentStep === 1
    ? '📍 Pinned'
    : currentStep === 2
    ? '⚡ Express'
    : currentStep === 3
    ? '🛡️ Secured'
    : '✨ Ready';

  const cuteRiderReaction = isTraveling
    ? '💨'
    : currentStep === 1
    ? '👋 Hi!'
    : currentStep === 2
    ? '📦 Fast'
    : currentStep === 3
    ? '✨ Safe'
    : '🎉 Yay!';

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: tokens.surface.glassStrong,
          borderColor: tokens.surface.glassBorder,
        },
      ]}
      accessibilityLabel={`Checkout step ${currentStep} of ${steps.length}`}
    >
      {/* Compact Header Telemetry Row */}
      <View style={styles.topStatusRow}>
        <View
          style={[
            styles.phasePill,
            {
              backgroundColor:
                currentStep === 4
                  ? 'rgba(16, 185, 129, 0.14)'
                  : isDark
                  ? 'rgba(59, 130, 246, 0.18)'
                  : 'rgba(37, 99, 235, 0.08)',
            },
          ]}
        >
          <View
            style={[
              styles.phaseDot,
              {
                backgroundColor:
                  currentStep === 4 ? tokens.semantic.success : tokens.brand.primary,
              },
            ]}
          />
          <Text
            style={[
              styles.phaseText,
              {
                color:
                  currentStep === 4 ? tokens.semantic.success : tokens.brand.primary,
                fontSize: isSmallPhone ? 10 : 11,
              },
            ]}
          >
            {stopCaption}
          </Text>
        </View>

        <View style={styles.rightTelemetry}>
          <Animated.View
            style={[
              styles.reactionChip,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(37, 99, 235, 0.08)',
              },
              reactionStyle,
            ]}
          >
            <Text
              style={[
                styles.reactionText,
                {
                  color:
                    currentStep === 4
                      ? tokens.semantic.success
                      : tokens.content.primary,
                },
              ]}
            >
              {reactionTag}
            </Text>
          </Animated.View>
          <Text style={[styles.stepFraction, { color: tokens.content.tertiary }]}>
            {currentStep}/{steps.length}
          </Text>
        </View>
      </View>

      {/* Miniature Line-Rider Track Stage */}
      <View
        style={styles.trackStage}
        onLayout={e => setTrackWidth(e.nativeEvent.layout.width)}
      >
        {/* Top Track Strip where the rider glides steadily along the delivery line with cute reactions */}
        <View style={[styles.riderLane, { height: riderH + 20 }]}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.cuteReactionBubble,
              {
                bottom: riderH + 2,
                backgroundColor: isDark
                  ? 'rgba(30, 58, 138, 0.9)'
                  : '#FFFFFF',
                borderColor: tokens.brand.accentBorder,
              },
              cuteBubbleStyle,
            ]}
          >
            <Text
              style={[
                styles.cuteReactionText,
                { color: isDark ? '#F8FAFC' : tokens.brand.primary },
              ]}
            >
              {cuteRiderReaction}
            </Text>
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[styles.breezeCluster, { bottom: 6 }, breezeAnimStyle]}
          >
            <View
              style={[
                styles.breezeDashSm,
                {
                  backgroundColor: isDark
                    ? 'rgba(147, 197, 253, 0.65)'
                    : 'rgba(37, 99, 235, 0.45)',
                },
              ]}
            />
            <View
              style={[
                styles.breezeDashLg,
                {
                  backgroundColor: isDark
                    ? 'rgba(191, 219, 254, 0.8)'
                    : 'rgba(59, 130, 246, 0.6)',
                },
              ]}
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.riderAnchor,
              { width: riderW, height: riderH },
              riderAnimStyle,
            ]}
            accessibilityLabel="Delivery Scooter Rider"
          >
            <MiniRealisticRiderSvg
              width={riderW}
              height={riderH}
              isDark={isDark}
              isTraveling={isTraveling}
            />
          </Animated.View>
        </View>

        {/* Continuous Delivery Progress Line */}
        <View
          style={[
            styles.roadRail,
            {
              marginHorizontal: railInset,
              backgroundColor: isDark
                ? 'rgba(148, 163, 184, 0.18)'
                : 'rgba(15, 23, 42, 0.09)',
            },
          ]}
        >
          <Animated.View style={[styles.roadProgressClip, fillAnimStyle]}>
            <LinearGradient
              colors={['#2563EB', '#38BDF8', '#10B981']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFillObject}
            />
          </Animated.View>
        </View>

        {/* Compact Milestone Dots & Labels */}
        <View style={styles.nodesRow}>
          {steps.map(step => {
            const isActive = step.id === currentStep;
            const isCompleted = step.id < currentStep;
            return (
              <View key={step.id} style={styles.nodeCol}>
                <View
                  style={[
                    styles.nodeCircle,
                    {
                      backgroundColor: isCompleted
                        ? tokens.semantic.success
                        : isActive
                        ? tokens.brand.primary
                        : tokens.surface.card,
                      borderColor: isCompleted
                        ? tokens.semantic.success
                        : isActive
                        ? tokens.brand.primary
                        : tokens.border.default,
                    },
                  ]}
                >
                  {isCompleted ? (
                    <SvkIcon name="checkCircle" size={12} color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[
                        styles.nodeNum,
                        {
                          color: isActive ? '#FFFFFF' : tokens.content.tertiary,
                        },
                      ]}
                    >
                      {step.id}
                    </Text>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.nodeLabel,
                    {
                      color:
                        isActive || isCompleted
                          ? tokens.content.primary
                          : tokens.content.tertiary,
                      fontWeight: isActive ? '800' : '600',
                      fontSize: isSmallPhone ? 9.5 : 10.5,
                    },
                  ]}
                >
                  {step.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 18,
    borderWidth: 1.1,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 9,
    marginBottom: 10,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  topStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
    gap: 8,
  },
  phasePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
  },
  phaseDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  phaseText: {
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  rightTelemetry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reactionChip: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  reactionText: {
    fontSize: 10,
    fontWeight: '800',
  },
  stepFraction: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  trackStage: {
    position: 'relative',
  },
  riderLane: {
    position: 'relative',
    width: '100%',
    justifyContent: 'flex-end',
  },
  riderAnchor: {
    position: 'absolute',
    left: 0,
    bottom: -1,
    zIndex: 5,
  },
  breezeCluster: {
    position: 'absolute',
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
    zIndex: 4,
  },
  breezeDashSm: {
    width: 5,
    height: 2,
    borderRadius: 1,
  },
  breezeDashLg: {
    width: 9,
    height: 2.2,
    borderRadius: 1.1,
  },
  roadRail: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: -11,
  },
  roadProgressClip: {
    height: '100%',
    borderRadius: 2,
    overflow: 'hidden',
  },
  nodesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  nodeCol: {
    alignItems: 'center',
    minWidth: 46,
  },
  nodeCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },
  nodeNum: {
    fontSize: 10,
    fontWeight: '800',
  },
  nodeLabel: {
    marginTop: 3,
    letterSpacing: 0.1,
  },
  cuteReactionBubble: {
    position: 'absolute',
    left: 0,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
    borderWidth: 1,
    zIndex: 6,
    elevation: 2,
  },
  cuteReactionText: {
    fontSize: 9,
    fontWeight: '800',
  },
});
