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
import { AddToCartButton } from '../../design-system/components/AddToCartButton';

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
  unit?: string;
  hasVideo?: boolean;
  stock?: number;
  onPress?: () => void;
  onAddToCart?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onBuyNow?: () => void;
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
  unit,
  hasVideo = false,
  stock,
  onPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  onBuyNow,
  onToggleWishlist,
  isWishlisted = false,
  cartQuantity = 0,
  style,
}) => {
  const { tokens, isDark } = useTheme();
  const { isSmallPhone, isTablet, isLargeTablet, fs } = useResponsive();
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
  const parsedOrigPrice =
    originalPrice != null
      ? typeof originalPrice === 'number'
        ? originalPrice
        : parseFloat(String(originalPrice))
      : undefined;
  const numOrigPrice =
    parsedOrigPrice != null && Number.isFinite(parsedOrigPrice)
      ? parsedOrigPrice
      : undefined;

  const scaleAnim = useSharedValue(1);
  const wishAnim = useSharedValue(1);
  const confirmGlow = useSharedValue(0);

  const baseBorderColor = isDark
    ? tokens.border.default
    : tokens.surface.glassBorder;
  const successBorderColor = tokens.semantic.success;

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }],
    borderColor: interpolateColor(
      confirmGlow.value,
      [0, 1],
      [baseBorderColor, successBorderColor],
    ),
  }));

  const wishAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishAnim.value }],
  }));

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

    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setAdded(false);
    }, 950);
  };

  const handleCardPressIn = () => {
    scaleAnim.value = withSpring(0.968, { damping: 16, stiffness: 290 });
  };

  const handleCardPressOut = () => {
    scaleAnim.value = withSpring(1, { damping: 14, stiffness: 220 });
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
    if (cartQuantity > 0 && onIncrement) {
      await onIncrement();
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
    ? 192
    : isTablet
    ? 172
    : isSmallPhone
    ? 130
    : 154;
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
      <View style={styles.cardInner}>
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
          <Pressable
            onPress={onPress}
            onPressIn={handleCardPressIn}
            onPressOut={handleCardPressOut}
            style={StyleSheet.absoluteFill}
            accessibilityRole="button"
            accessibilityLabel={title}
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
          </Pressable>

          {discountPercent ? (
            <LinearGradient
              colors={tokens.gradients.gold}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.discountBadge}
              pointerEvents="none"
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
            <View style={styles.categoryOverlayTag} pointerEvents="none">
              <Text style={styles.categoryOverlayText} numberOfLines={1}>
                {String(category).toUpperCase()}
              </Text>
            </View>
          ) : null}

          {hasVideo ? (
            <View style={styles.videoTagPill} pointerEvents="none">
              <SvkIcon name="play" size={9} color="#FDE68A" />
              <Text style={styles.videoTagText}>VIDEO</Text>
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
                  <Pressable
                    key={dotIdx}
                    onPress={() => setActiveImageIndex(dotIdx)}
                    hitSlop={4}
                    accessibilityRole="button"
                    accessibilityLabel={`Preview photo ${dotIdx + 1} for ${title}`}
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
          <Pressable
            onPress={onPress}
            onPressIn={handleCardPressIn}
            onPressOut={handleCardPressOut}
          >
            <Text
              numberOfLines={2}
              style={[
                styles.title,
                {
                  color: tokens.content.primary,
                  fontSize: fs(isSmallPhone ? 12 : 13.5),
                  lineHeight: fs(isSmallPhone ? 16 : 18.5),
                  minHeight: fs(isSmallPhone ? 32 : 37),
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
                <Text
                  style={[styles.ratingText, { color: tokens.content.gold }]}
                >
                  {rating}
                </Text>
              </View>
              {unit ? (
                <View
                  style={[
                    styles.unitChip,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255,255,255,0.08)'
                        : 'rgba(15,23,42,0.06)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.unitChipText,
                      { color: tokens.content.secondary },
                    ]}
                    numberOfLines={1}
                  >
                    {unit}
                  </Text>
                </View>
              ) : null}
              {reviewCount != null && reviewCount > 0 ? (
                <Text
                  style={[styles.reviewCount, { color: tokens.content.tertiary }]}
                >
                  ({reviewCount})
                </Text>
              ) : null}
            </View>
          </Pressable>

          <View style={styles.priceRow}>
            <Pressable
              onPress={onPress}
              onPressIn={handleCardPressIn}
              onPressOut={handleCardPressOut}
              style={styles.priceBlock}
            >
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
            </Pressable>

            <AddToCartButton
              variant="card"
              quantity={cartQuantity}
              inStock={stock == null ? true : Number(stock) > 0}
              onAdd={handleAddPress}
              onIncrement={handleAddPress}
              onDecrement={handleDecrementPress}
              onFeedbackTrigger={triggerCartFeedbackAnimation}
              addAccessibilityLabel={`Add ${title} to cart`}
              decrementAccessibilityLabel={`Decrease quantity of ${title}`}
            />
          </View>

          {onBuyNow && (stock == null || Number(stock) > 0) ? (
            <Pressable
              onPress={onBuyNow}
              style={({ pressed }) => [
                styles.buyNowCardBtn,
                pressed && { opacity: 0.88, transform: [{ scale: 0.98 }] },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Buy Now ${title}`}
            >
              <LinearGradient
                colors={tokens.gradients.gold}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buyNowCardGradient}
              >
                <SvkIcon name="zap" size={12} color={tokens.brand.onGold} />
                <Text
                  style={[
                    styles.buyNowCardText,
                    { color: tokens.brand.onGold },
                  ]}
                >
                  Buy Now
                </Text>
              </LinearGradient>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    margin: SPACING.xs,
    borderRadius: 22,
    borderWidth: 1.25,
    overflow: 'visible',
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
  videoTagPill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(246, 196, 83, 0.45)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  videoTagText: {
    color: '#FDE68A',
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  unitChip: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 7,
  },
  unitChipText: {
    fontSize: 9.5,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  buyNowCardBtn: {
    marginTop: 9,
  },
  buyNowCardGradient: {
    height: 31,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  buyNowCardText: {
    fontSize: 11.5,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
});
