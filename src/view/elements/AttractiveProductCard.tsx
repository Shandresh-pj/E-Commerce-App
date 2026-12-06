import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { BRAND_COLORS } from '../../design-system/tokens/colors';
import { SPACING } from '../../design-system/tokens/spacing';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../shared/utils/imageHelper';
import {
  addToApiCart,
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
  category?: string;
  onPress?: () => void;
  onAddToCart?: () => void;
  onToggleWishlist?: () => void;
  isWishlisted?: boolean;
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
  category,
  onPress,
  onAddToCart,
  onToggleWishlist,
  isWishlisted = false,
  style,
}) => {
  const { tokens, isDark } = useTheme();
  const { isSmallPhone, isTablet, isLargeTablet, fs, rs } = useResponsive();
  const [wishlisted, setWishlisted] = useState(isWishlisted);
  const [imageError, setImageError] = useState(false);
  const [added, setAdded] = useState(false);

  const isMountedRef = useRef(true);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }],
  }));

  const wishAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishAnim.value }],
  }));

  const plusAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: plusAnim.value }],
  }));

  const resolvedImage = imageError
    ? getFallbackImage(title || category, 'product')
    : buildImageUrl(imageUrl, title || category, 'product');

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
          image: imageUrl,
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
    setAdded(true);
    plusAnim.value = withSequence(
      withSpring(1.24, { damping: 10, stiffness: 320 }),
      withSpring(1, { damping: 12, stiffness: 220 }),
    );
    try {
      if (id != null) {
        await addToApiCart(Number(id), 1, {
          name: title,
          title,
          price: numPrice,
          image: imageUrl,
        });
        Toast.show('Added to Cart', { duration: Toast.durations.SHORT });
      }
    } catch {
      // non-fatal cart sync note
    }
    onAddToCart?.();
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setAdded(false);
    }, 1200);
  };

  let discountPercent = discount;
  if (!discountPercent && numOrigPrice && numOrigPrice > numPrice) {
    const pct = Math.round(((numOrigPrice - numPrice) / numOrigPrice) * 100);
    if (pct > 0) discountPercent = `${pct}% OFF`;
  }

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;
  const imageHeight = isLargeTablet
    ? 172
    : isTablet
    ? 158
    : isSmallPhone
    ? 122
    : 144;
  const bodyPad = isSmallPhone ? 10 : isTablet ? 14 : 12;

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          backgroundColor: glassBg,
          borderColor: isDark ? tokens.border.default : glassBorder,
          shadowColor: isDark ? BRAND_COLORS.navy : BRAND_COLORS.primaryDeep,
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
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.08)'
                : 'rgba(255, 255, 255, 0.9)',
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
            source={{ uri: resolvedImage }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />

          {/* Bottom Media Depth Scrim */}
          <LinearGradient
            colors={['transparent', 'rgba(4, 8, 20, 0.42)']}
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
        </View>

        <View style={[styles.content, { padding: bodyPad }]}>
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
            <View style={{ flex: 1 }}>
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

            <Animated.View style={plusAnimStyle}>
              <Pressable
                onPress={handleAddPress}
                accessibilityRole="button"
                accessibilityLabel={`Add ${title} to cart`}
                style={({ pressed }) => [pressed && { opacity: 0.85 }]}
              >
                <LinearGradient
                  colors={
                    added
                      ? [tokens.semantic.success, tokens.semantic.success]
                      : tokens.gradients.accent
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.addButton,
                    {
                      width: rs(33),
                      height: rs(33),
                      borderRadius: rs(16.5),
                    },
                  ]}
                >
                  <SvkIcon
                    name={added ? 'checkCircle' : 'plus'}
                    size={15}
                    color={added ? '#FFFFFF' : tokens.brand.accentContrast}
                  />
                </LinearGradient>
              </Pressable>
            </Animated.View>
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
    borderWidth: 1.2,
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
    height: 1,
    zIndex: 4,
  },
  cardInner: {
    flex: 1,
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
    backgroundColor: 'rgba(4, 8, 20, 0.72)',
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
  content: {
    justifyContent: 'space-between',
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
  addButton: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
