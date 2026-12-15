import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { BRAND_COLORS } from '../../design-system/tokens/colors';
import { SPACING } from '../../design-system/tokens/spacing';
import {
  buildImageGallery,
  getFallbackImage,
} from '../../shared/utils/imageHelper';
import {
  addToApiCart,
  removeFromApiCart,
  toggleWishlist,
} from '../../shared/services/main-service';
import { BlurhashImage } from '../../design-system/components/BlurhashImage';

export interface ProductCardProps {
  id: string | number;
  title: string;
  price: number | string;
  originalPrice?: number | string;
  discount?: string;
  rating?: number;
  reviewCount?: number;
  imageUrl?: string;
  images?: string[];
  category?: string;
  onPress?: () => void;
  onAddToCart?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onToggleWishlist?: () => void;
  isWishlisted?: boolean;
  cartQuantity?: number;
  style?: ViewStyle | ViewStyle[];
}

export const AttractiveProductCard: React.FC<ProductCardProps> = ({
  id,
  title,
  price,
  originalPrice,
  discount,
  rating = 4.8,
  reviewCount,
  imageUrl,
  images,
  category,
  onPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  onToggleWishlist,
  isWishlisted = false,
  cartQuantity = 0,
  style,
}) => {
  const { tokens, isDark } = useTheme();
  const { isSmallPhone, isTablet, isLargeTablet, fs, rs } = useResponsive();
  const [wishlisted, setWishlisted] = useState(isWishlisted);
  const [failedGalleryIndices, setFailedGalleryIndices] = useState<
    Record<number, boolean>
  >({});
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [added, setAdded] = useState(false);

  const isMountedRef = useRef(true);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const galleryUrls = useMemo(
    () =>
      buildImageGallery(
        [imageUrl, ...(Array.isArray(images) ? images : [])],
        title || '',
        'product',
        category,
      ),
    [imageUrl, images, title, category],
  );
  const gallerySignature = galleryUrls.join('|');

  useEffect(() => {
    setFailedGalleryIndices({});
    setActiveImageIndex(0);
  }, [gallerySignature, id]);

  useEffect(() => {
    setWishlisted(isWishlisted);
  }, [isWishlisted]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const numPrice =
    typeof price === 'number' ? price : parseFloat(String(price)) || 0;
  const numOrigPrice =
    originalPrice != null
      ? typeof originalPrice === 'number'
        ? originalPrice
        : parseFloat(String(originalPrice)) || 0
      : undefined;

  const scaleAnim = useSharedValue(1);
  const wishAnim = useSharedValue(1);
  const plusAnim = useSharedValue(1);
  const confirmGlow = useSharedValue(0);
  const burstRingScale = useSharedValue(0.8);
  const burstRingOpacity = useSharedValue(0);
  const outerHaloScale = useSharedValue(0.8);
  const outerHaloOpacity = useSharedValue(0);
  const floatTagY = useSharedValue(6);
  const floatTagOpacity = useSharedValue(0);
  const qtyPulse = useSharedValue(1);

  const baseBorderColor = isDark
    ? tokens.border.default
    : tokens.surface.glassBorder;

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }],
    borderColor: interpolateColor(
      confirmGlow.value,
      [0, 1],
      [baseBorderColor, tokens.semantic.success],
    ),
  }));

  const wishAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishAnim.value }],
  }));

  const plusAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusAnim.value }],
  }));

  const burstRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: burstRingScale.value }],
    opacity: burstRingOpacity.value,
  }));

  const outerHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: outerHaloScale.value }],
    opacity: outerHaloOpacity.value,
  }));

  const floatTagStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatTagY.value }],
    opacity: floatTagOpacity.value,
  }));

  const qtyPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: qtyPulse.value }],
  }));

  useEffect(() => {
    if (cartQuantity > 0) {
      qtyPulse.value = withSequence(
        withSpring(1.24, { damping: 10, stiffness: 320 }),
        withSpring(1, { damping: 14, stiffness: 240 }),
      );
    }
  }, [cartQuantity, qtyPulse]);

  const fallbackImage = getFallbackImage(title || '', 'product', category);
  const safeGalleryIndex = Math.min(
    activeImageIndex,
    Math.max(0, galleryUrls.length - 1),
  );
  const resolvedImage = !failedGalleryIndices[safeGalleryIndex]
    ? galleryUrls[safeGalleryIndex] || fallbackImage
    : galleryUrls.find((_, idx) => !failedGalleryIndices[idx]) || fallbackImage;

  const triggerCartFeedbackAnimation = () => {
    setAdded(true);
    scaleAnim.value = withSequence(
      withTiming(0.965, { duration: 70, easing: Easing.out(Easing.quad) }),
      withSpring(1.018, { damping: 11, stiffness: 280 }),
      withSpring(1, { damping: 14, stiffness: 230 }),
    );
    confirmGlow.value = withSequence(
      withTiming(1, { duration: 150 }),
      withTiming(0, { duration: 850 }),
    );
    plusAnim.value = withSequence(
      withTiming(0.84, { duration: 75, easing: Easing.out(Easing.quad) }),
      withSpring(1.22, { damping: 9, stiffness: 340 }),
      withSpring(1, { damping: 13, stiffness: 240 }),
    );
    burstRingScale.value = 0.88;
    burstRingOpacity.value = 0.9;
    burstRingScale.value = withTiming(1.9, {
      duration: 460,
      easing: Easing.out(Easing.cubic),
    });
    burstRingOpacity.value = withTiming(0, { duration: 460 });

    outerHaloScale.value = 0.9;
    outerHaloOpacity.value = 0.55;
    outerHaloScale.value = withTiming(2.35, {
      duration: 620,
      easing: Easing.out(Easing.cubic),
    });
    outerHaloOpacity.value = withTiming(0, { duration: 620 });

    floatTagY.value = 4;
    floatTagOpacity.value = 1;
    floatTagY.value = withTiming(-32, {
      duration: 680,
      easing: Easing.out(Easing.cubic),
    });
    floatTagOpacity.value = withSequence(
      withTiming(1, { duration: 140 }),
      withTiming(0, { duration: 540 }),
    );

    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setAdded(false);
    }, 1150);
  };

  const handleWishlistPress = async () => {
    const nextState = !wishlisted;
    setWishlisted(nextState);
    wishAnim.value = withSequence(
      withSpring(1.26, { damping: 10, stiffness: 320 }),
      withSpring(1, { damping: 12, stiffness: 220 }),
    );
    try {
      if (id != null) {
        await toggleWishlist(Number(id), wishlisted, {
          name: title,
          price: numPrice,
          image: resolvedImage,
          images: galleryUrls,
        });
        Toast.show(
          nextState ? 'Saved to Wishlist ♥' : 'Removed from Wishlist',
          {
            duration: Toast.durations.SHORT,
          },
        );
      }
    } catch {
      // non-fatal wishlist sync note
    }
    onToggleWishlist?.();
  };

  const handleAddPress = async () => {
    triggerCartFeedbackAnimation();

    if (cartQuantity > 0 && onIncrement) {
      onIncrement();
      return;
    }

    try {
      if (id != null) {
        await addToApiCart(Number(id), 1, {
          name: title,
          title,
          price: numPrice,
          category,
          image: resolvedImage,
          images: galleryUrls,
        });
      }
    } catch {
      // non-fatal cart sync note
    }
    onAddToCart?.();
  };

  const handleDecrementPress = async () => {
    scaleAnim.value = withSequence(
      withTiming(0.975, { duration: 65 }),
      withSpring(1, { damping: 14, stiffness: 240 }),
    );
    if (onDecrement) {
      onDecrement();
      return;
    }
    try {
      if (id != null) {
        if (cartQuantity <= 1) {
          await removeFromApiCart(Number(id));
        } else {
          await addToApiCart(Number(id), -1, {
            name: title,
            title,
            price: numPrice,
            image: resolvedImage,
          });
        }
      }
    } catch {
      // non-fatal decrement note
    }
    onAddToCart?.();
  };

  const cycleGalleryPhoto = () => {
    if (galleryUrls.length <= 1) return;
    setActiveImageIndex(prev => (prev + 1) % galleryUrls.length);
  };

  let discountPercent = discount;
  if (!discountPercent && numOrigPrice && numOrigPrice > numPrice) {
    const pct = Math.round(((numOrigPrice - numPrice) / numOrigPrice) * 100);
    if (pct > 0) discountPercent = `${pct}% OFF`;
  }

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;
  const imageHeight = isLargeTablet
    ? 188
    : isTablet
    ? 168
    : isSmallPhone
    ? 126
    : 150;
  const bodyPad = isSmallPhone ? 10 : isTablet ? 14 : 12;
  const hasMultipleImages = galleryUrls.length > 1;

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          backgroundColor: glassBg,
          shadowColor: added
            ? tokens.semantic.success
            : isDark
            ? BRAND_COLORS.navy
            : BRAND_COLORS.primaryDeep,
        },
        cardAnimStyle,
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scaleAnim.value = withSpring(0.968, { damping: 16, stiffness: 290 });
        }}
        onPressOut={() => {
          scaleAnim.value = withSpring(1, { damping: 14, stiffness: 220 });
        }}
        style={styles.cardInner}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        {/* Top Specular Bevel Highlight */}
        <View
          pointerEvents="none"
          style={[
            styles.topBevel,
            {
              backgroundColor: added
                ? tokens.semantic.success
                : isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(255, 255, 255, 0.92)',
            },
          ]}
        />

        <View
          style={[
            styles.imageContainer,
            {
              height: imageHeight,
              backgroundColor: isDark ? '#081024' : '#EEF2FA',
            },
          ]}
        >
          <BlurhashImage
            category={category || title}
            fallbackUri={fallbackImage}
            source={{ uri: resolvedImage }}
            style={styles.image}
            resizeMode="cover"
            onError={() =>
              setFailedGalleryIndices(prev => ({
                ...prev,
                [safeGalleryIndex]: true,
              }))
            }
          />

          {/* Bottom Media Depth Scrim */}
          <LinearGradient
            colors={['transparent', 'rgba(4, 8, 20, 0.48)']}
            start={{ x: 0.5, y: 0.45 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.mediaBottomScrim}
            pointerEvents="none"
          />

          {discountPercent ? (
            <LinearGradient
              colors={tokens.gradients.gold}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.discountBadge}
            >
              <Text style={styles.discountText}>{discountPercent}</Text>
            </LinearGradient>
          ) : null}

          <Animated.View style={[styles.wishPos, wishAnimStyle]}>
            <Pressable
              onPress={handleWishlistPress}
              style={[
                styles.wishlistBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(5, 8, 22, 0.82)'
                    : 'rgba(255, 255, 255, 0.94)',
                  borderColor: wishlisted ? tokens.brand.rose : glassBorder,
                },
              ]}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Toggle wishlist for ${title}`}
            >
              <SvkIcon
                name={wishlisted ? 'heartFilled' : 'heart'}
                size={14}
                color={wishlisted ? tokens.brand.rose : tokens.content.primary}
              />
            </Pressable>
          </Animated.View>

          {category ? (
            <View style={styles.categoryOverlayTag}>
              <Text style={styles.categoryOverlayText} numberOfLines={1}>
                {String(category).toUpperCase()}
              </Text>
            </View>
          ) : null}

          {hasMultipleImages ? (
            <Pressable
              onPress={cycleGalleryPhoto}
              style={styles.galleryCounterPill}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Next photo for ${title} (${safeGalleryIndex + 1} of ${galleryUrls.length})`}
            >
              <View style={styles.galleryDotsRow}>
                {galleryUrls.slice(0, 4).map((_, dotIdx) => (
                  <View
                    key={dotIdx}
                    style={[
                      styles.galleryDot,
                      dotIdx === safeGalleryIndex && styles.galleryDotActive,
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.galleryCounterText}>
                {safeGalleryIndex + 1}/{galleryUrls.length}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.content, { padding: bodyPad }]}>
          {hasMultipleImages ? (
            <View style={styles.thumbStripRow}>
              {galleryUrls.slice(0, 4).map((thumbUri, thumbIdx) => {
                const isSelected = thumbIdx === safeGalleryIndex;
                return (
                  <Pressable
                    key={`${thumbUri}-${thumbIdx}`}
                    onPress={() => setActiveImageIndex(thumbIdx)}
                    hitSlop={4}
                    style={[
                      styles.thumbMiniBox,
                      {
                        borderColor: isSelected
                          ? tokens.brand.gold
                          : isDark
                          ? 'rgba(255,255,255,0.16)'
                          : 'rgba(15,23,42,0.12)',
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Preview photo ${thumbIdx + 1} for ${title}`}
                  >
                    <BlurhashImage
                      category={category || title}
                      fallbackUri={fallbackImage}
                      source={{
                        uri: failedGalleryIndices[thumbIdx]
                          ? fallbackImage
                          : thumbUri,
                      }}
                      style={styles.thumbMiniImg}
                      resizeMode="cover"
                      onError={() =>
                        setFailedGalleryIndices(prev => ({
                          ...prev,
                          [thumbIdx]: true,
                        }))
                      }
                    />
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <Text
            numberOfLines={2}
            style={[
              styles.title,
              {
                color: tokens.content.primary,
                fontSize: fs(isSmallPhone ? 12 : 13.5),
                lineHeight: fs(isSmallPhone ? 16 : 18),
                height: fs(isSmallPhone ? 32 : 36),
              },
            ]}
          >
            {title}
          </Text>

          <View style={styles.ratingRow}>
            <View
              style={[
                styles.ratingBadge,
                { backgroundColor: tokens.brand.goldSoft },
              ]}
            >
              <SvkIcon name="star" size={11} color={tokens.brand.gold} />
              <Text style={[styles.ratingText, { color: tokens.content.gold }]}>
                {rating}
              </Text>
            </View>
            {reviewCount != null && reviewCount > 0 ? (
              <Text
                style={[styles.reviewCount, { color: tokens.content.tertiary }]}
              >
                ({reviewCount})
              </Text>
            ) : null}
          </View>

          <View style={styles.priceRow}>
            <View style={styles.priceBlock}>
              <Text
                style={[
                  styles.price,
                  {
                    color: tokens.content.brand,
                    fontSize: fs(isSmallPhone ? 14 : 15.5),
                  },
                ]}
              >
                ₹{numPrice.toFixed(2)}
              </Text>
              {numOrigPrice && numOrigPrice > numPrice ? (
                <Text
                  style={[
                    styles.originalPrice,
                    { color: tokens.content.tertiary },
                  ]}
                >
                  ₹{numOrigPrice.toFixed(2)}
                </Text>
              ) : null}
            </View>

            <View style={styles.addBtnHost}>
              <Animated.View
                pointerEvents="none"
                style={[styles.floatPlusOne, floatTagStyle]}
              >
                <LinearGradient
                  colors={['#10B981', '#059669']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.floatPlusPill}
                >
                  <Text style={styles.floatPlusText}>+1 Added ✓</Text>
                </LinearGradient>
              </Animated.View>

              <Animated.View
                pointerEvents="none"
                style={[
                  styles.burstRing,
                  {
                    width: rs(66),
                    height: rs(32),
                    borderRadius: rs(16),
                    borderColor: tokens.brand.gold,
                  },
                  outerHaloStyle,
                ]}
              />

              <Animated.View
                pointerEvents="none"
                style={[
                  styles.burstRing,
                  {
                    width: rs(64),
                    height: rs(32),
                    borderRadius: rs(16),
                    borderColor: added
                      ? tokens.semantic.success
                      : tokens.brand.gold,
                  },
                  burstRingStyle,
                ]}
              />

              {cartQuantity > 0 ? (
                <Animated.View
                  style={[
                    styles.stepperCapsule,
                    {
                      height: rs(32),
                      borderRadius: rs(16),
                      backgroundColor: isDark
                        ? '#102242'
                        : BRAND_COLORS.primaryDeep,
                      borderColor: added
                        ? tokens.semantic.success
                        : tokens.brand.gold,
                    },
                    plusAnimStyle,
                  ]}
                >
                  <Pressable
                    onPress={handleDecrementPress}
                    style={[styles.stepperTap, { width: rs(24) }]}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease quantity of ${title}`}
                  >
                    <SvkIcon name="minus" size={11} color="#FFFFFF" />
                  </Pressable>
                  <Animated.Text
                    style={[
                      styles.stepperQtyText,
                      { fontSize: fs(12) },
                      qtyPulseStyle,
                    ]}
                  >
                    {cartQuantity > 99 ? '99+' : cartQuantity}
                  </Animated.Text>
                  <Pressable
                    onPress={handleAddPress}
                    style={[styles.stepperTap, { width: rs(24) }]}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${title} to cart`}
                  >
                    <SvkIcon name="plus" size={11} color={tokens.brand.gold} />
                  </Pressable>
                </Animated.View>
              ) : (
                <Animated.View style={plusAnimStyle}>
                  <Pressable
                    onPress={handleAddPress}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${title} to cart`}
                    style={({ pressed }) => [pressed && { opacity: 0.88 }]}
                  >
                    <LinearGradient
                      colors={
                        added
                          ? [tokens.semantic.success, '#059669']
                          : tokens.gradients.accent
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.addCapsuleBtn,
                        {
                          height: rs(32),
                          borderRadius: rs(16),
                          paddingHorizontal: rs(isSmallPhone ? 10 : 12),
                        },
                      ]}
                    >
                      <SvkIcon
                        name={added ? 'checkCircle' : 'plus'}
                        size={13}
                        color={added ? '#FFFFFF' : tokens.brand.accentContrast}
                      />
                      <Text
                        style={[
                          styles.addCapsuleText,
                          {
                            color: added
                              ? '#FFFFFF'
                              : tokens.brand.accentContrast,
                            fontSize: fs(isSmallPhone ? 11 : 11.5),
                          },
                        ]}
                      >
                        {added ? 'Added' : 'Add'}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </Animated.View>
              )}
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    margin: SPACING.xs,
    borderRadius: 22,
    borderWidth: 1.25,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
    position: 'relative',
  },
  topBevel: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1.2,
    zIndex: 4,
  },
  cardInner: {
    width: '100%',
  },
  imageContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  mediaBottomScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 10,
    elevation: 3,
  },
  discountText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#050816',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  wishPos: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  wishlistBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  categoryOverlayTag: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(4, 8, 20, 0.76)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  categoryOverlayText: {
    color: '#F8FAFC',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  galleryCounterPill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(4, 8, 20, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
  },
  galleryDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  galleryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  galleryDotActive: {
    width: 7,
    backgroundColor: '#D4AF37',
  },
  galleryCounterText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
  },
  content: {
    justifyContent: 'space-between',
  },
  thumbStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  thumbMiniBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.4,
    overflow: 'hidden',
  },
  thumbMiniImg: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontWeight: '700',
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    marginLeft: 3,
  },
  reviewCount: {
    fontSize: 10,
    marginLeft: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 6,
  },
  priceBlock: {
    flex: 1,
    minWidth: 0,
  },
  price: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  originalPrice: {
    fontSize: 10.5,
    textDecorationLine: 'line-through',
    marginTop: -1,
  },
  addBtnHost: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  floatPlusOne: {
    position: 'absolute',
    top: -16,
    right: 0,
    zIndex: 12,
  },
  floatPlusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
    elevation: 4,
  },
  floatPlusText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  addCapsuleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    elevation: 4,
  },
  addCapsuleText: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  stepperCapsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.2,
    paddingHorizontal: 4,
    elevation: 4,
  },
  stepperTap: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperQtyText: {
    color: '#FFFFFF',
    fontWeight: '900',
    paddingHorizontal: 4,
    textAlign: 'center',
  },
});
