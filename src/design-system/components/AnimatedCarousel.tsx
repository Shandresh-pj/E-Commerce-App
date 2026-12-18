import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useTheme } from '../../shared/context/ThemeContext';

export interface AnimatedCarouselProps<T> {
  data: T[];
  itemWidth: number;
  itemGap?: number;
  autoPlay?: boolean;
  autoPlayInterval?: number;
  showIndicators?: boolean;
  enable3D?: boolean;
  activeIndex?: number;
  keyExtractor?: (item: T, index: number) => string;
  renderItem: (info: {
    item: T;
    index: number;
    scrollX: SharedValue<number>;
    snapInterval: number;
    isActive: boolean;
  }) => React.ReactNode;
  onIndexChange?: (index: number) => void;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  indicatorColor?: string;
}

const CarouselSlideWrapper: React.FC<{
  index: number;
  snapInterval: number;
  itemWidth: number;
  marginRight: number;
  scrollX: SharedValue<number>;
  enable3D: boolean;
  children: React.ReactNode;
}> = ({
  index,
  snapInterval,
  itemWidth,
  marginRight,
  scrollX,
  enable3D,
  children,
}) => {
  const animStyle = useAnimatedStyle(() => {
    if (!enable3D) {
      return {};
    }
    const inputRange = [
      (index - 1) * snapInterval,
      index * snapInterval,
      (index + 1) * snapInterval,
    ];
    const scale = interpolate(
      scrollX.value,
      inputRange,
      [0.93, 1, 0.93],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollX.value,
      inputRange,
      [8, 0, 8],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.72, 1, 0.72],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ perspective: 900 }, { scale }, { translateY }],
    };
  });

  return (
    <Animated.View style={[{ width: itemWidth, marginRight }, animStyle]}>
      {children}
    </Animated.View>
  );
};

export const AnimatedCarouselDot: React.FC<{
  index: number;
  snapInterval: number;
  scrollX: SharedValue<number>;
  activeColor: string;
  inactiveColor: string;
  onPress?: () => void;
}> = ({
  index,
  snapInterval,
  scrollX,
  activeColor,
  inactiveColor,
  onPress,
}) => {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * snapInterval,
      index * snapInterval,
      (index + 1) * snapInterval,
    ];
    const width = interpolate(
      scrollX.value,
      inputRange,
      [8, 26, 8],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      inputRange,
      [0.42, 1, 0.42],
      Extrapolation.CLAMP,
    );
    return {
      width,
      opacity,
    };
  });

  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      accessibilityRole="button"
      accessibilityLabel={`Slide ${index + 1}`}
    >
      <Animated.View
        style={[
          styles.dot,
          { backgroundColor: activeColor || inactiveColor },
          dotStyle,
        ]}
      />
    </Pressable>
  );
};

export function AnimatedCarousel<T>({
  data,
  itemWidth,
  itemGap = 12,
  autoPlay = false,
  autoPlayInterval = 4200,
  showIndicators = true,
  enable3D = true,
  activeIndex: controlledIndex,
  keyExtractor,
  renderItem,
  onIndexChange,
  contentContainerStyle,
  style,
  indicatorColor,
}: AnimatedCarouselProps<T>) {
  const { tokens } = useTheme();
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const isDraggingRef = useRef(false);

  const safeWidth = Math.max(1, itemWidth);
  const snapInterval = safeWidth + itemGap;

  const onScroll = useAnimatedScrollHandler({
    onScroll: event => {
      scrollX.value = event.contentOffset.x;
    },
  });

  const scrollToIndex = (index: number) => {
    if (!data || data.length === 0) return;
    const bounded = Math.max(0, Math.min(index, data.length - 1));
    scrollRef.current?.scrollTo({
      x: bounded * snapInterval,
      animated: true,
    });
    setActiveIndex(bounded);
    onIndexChange?.(bounded);
  };

  const prevControlledIndexRef = useRef<number | undefined>(controlledIndex);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  useEffect(() => {
    if (controlledIndex === undefined || !data || data.length === 0) {
      prevControlledIndexRef.current = undefined;
      return;
    }
    if (controlledIndex === prevControlledIndexRef.current) {
      return;
    }
    prevControlledIndexRef.current = controlledIndex;
    const bounded = Math.max(0, Math.min(controlledIndex, data.length - 1));
    if (bounded !== activeIndexRef.current) {
      scrollRef.current?.scrollTo({
        x: bounded * snapInterval,
        animated: true,
      });
      setActiveIndex(bounded);
    }
  }, [controlledIndex, data, snapInterval]);

  useEffect(() => {
    if (!autoPlay || !data || data.length <= 1) return;
    let active = true;
    let timerId: ReturnType<typeof setInterval> | null = null;

    AccessibilityInfo.isReduceMotionEnabled()
      .then(reduced => {
        if (!active || reduced) return;
        timerId = setInterval(() => {
          if (isDraggingRef.current || !data || data.length <= 1) return;
          const next = (activeIndexRef.current + 1) % data.length;
          scrollRef.current?.scrollTo({
            x: next * snapInterval,
            animated: true,
          });
          setActiveIndex(next);
          onIndexChange?.(next);
        }, autoPlayInterval);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (timerId) clearInterval(timerId);
    };
  }, [autoPlay, autoPlayInterval, data, onIndexChange, snapInterval]);

  if (!data || data.length === 0) {
    return null;
  }

  const activeColor = indicatorColor || tokens.brand.accent;

  const commitOffsetIndex = (offsetX: number) => {
    const idx = Math.round(offsetX / snapInterval);
    const bounded = Math.max(0, Math.min(idx, data.length - 1));
    prevControlledIndexRef.current = bounded;
    if (bounded !== activeIndexRef.current) {
      setActiveIndex(bounded);
      onIndexChange?.(bounded);
    }
  };

  return (
    <View style={[{ width: safeWidth }, style]}>
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled={itemGap === 0}
        nestedScrollEnabled
        removeClippedSubviews={false}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={itemGap === 0 ? undefined : snapInterval}
        snapToAlignment="start"
        disableIntervalMomentum
        scrollEventThrottle={16}
        onScroll={onScroll}
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onScrollEndDrag={e => {
          isDraggingRef.current = false;
          const vx = Math.abs(e.nativeEvent.velocity?.x ?? 0);
          if (vx < 0.05) {
            commitOffsetIndex(e.nativeEvent.contentOffset.x);
          }
        }}
        onMomentumScrollEnd={e => {
          isDraggingRef.current = false;
          commitOffsetIndex(e.nativeEvent.contentOffset.x);
        }}
        style={{ width: safeWidth, flexGrow: 0 }}
        contentContainerStyle={contentContainerStyle}
      >
        {data.map((item, idx) => (
          <CarouselSlideWrapper
            key={keyExtractor ? keyExtractor(item, idx) : String(idx)}
            index={idx}
            snapInterval={snapInterval}
            itemWidth={safeWidth}
            marginRight={idx === data.length - 1 ? 0 : itemGap}
            scrollX={scrollX}
            enable3D={enable3D}
          >
            {renderItem({
              item,
              index: idx,
              scrollX,
              snapInterval,
              isActive: idx === activeIndex,
            })}
          </CarouselSlideWrapper>
        ))}
      </Animated.ScrollView>

      {showIndicators && data.length > 1 && (
        <View style={styles.dotsRow}>
          {data.map((_, idx) => (
            <AnimatedCarouselDot
              key={idx}
              index={idx}
              snapInterval={snapInterval}
              scrollX={scrollX}
              activeColor={activeColor}
              inactiveColor={tokens.border.strong}
              onPress={() => scrollToIndex(idx)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
});
