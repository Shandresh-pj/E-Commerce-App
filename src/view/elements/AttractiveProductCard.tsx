import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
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
import { resolveProductStock } from '../../shared/utils/productUtils';
import {
  addToApiCart,
  getLastCartError,
  isProductInWishlistCache,
  removeFromApiCart,
  subscribeCartUpdates,
  subscribeWishlistUpdates,
  toggleWishlist,
} from '../../shared/services/main-service';
import { authorizeClientFlow } from '../../shared/utils/permissionHelper';
import { BlurhashImage } from '../../design-system/components/BlurhashImage';

export interface ProductCardProps {
  id: string | number;
  title: string;
  price: number | string;
  originalPrice?: number | string;
  discount?: string;
  rating?: number | string | null;
  reviewCount?: number | null;
  imageUrl?: string;
  images?: string[];
  category?: string;
  stock?: number | null;
  lowStockThreshold?: number | null;
  criticalStockThreshold?: number | null;
  unit?: string | null;
  productType?: string;
  variants?: any[];
  onPress?: () => void;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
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
  rating,
  reviewCount,
  imageUrl,
  images,
  category,
  stock,
  lowStockThreshold,
  criticalStockThreshold,
  unit,
  productType,
  variants,
  onPress,
  onAddToCart,
  onBuyNow,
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
  const [localQty, setLocalQty] = useState<number>(cartQuantity);
  const [failedGalleryIndices, setFailedGalleryIndices] = useState<
    Record<number, boolean>
  >({});
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const isMountedRef = useRef(true);
  const wishBusyRef = useRef(false);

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
    setLocalQty(cartQuantity);
  }, [cartQuantity]);

  useEffect(() => {
    if (id == null || onIncrement || onDecrement) return;
    const targetId = Number(id);
    const unsubCart = subscribeCartUpdates(items => {
      if (!isMountedRef.current) return;
      const matched = Array.isArray(items)
        ? items.find(
            c =>
              Number(
                c.product_id ?? c.ProductId ?? c.product?.id ?? c.id,
              ) === targetId,
          )
        : null;
      setLocalQty(matched ? Number(matched.quantity || 0) : 0);
    });
    return unsubCart;
  }, [id, onIncrement, onDecrement]);

  useEffect(() => {
    const cached = id != null ? isProductInWishlistCache(Number(id)) : undefined;
    setWishlisted(Boolean(isWishlisted || cached));
  }, [id, isWishlisted]);

  useEffect(() => {
    if (id == null) return;
    const targetId = Number(id);
    const unsub = subscribeWishlistUpdates(items => {
      if (!isMountedRef.current) return;
      const found = Array.isArray(items)
        ? items.some(w => Number(w.product_id ?? w.ProductId ?? w.id) === targetId)
        : false;
      setWishlisted(found);
    });
    return unsub;
  }, [id]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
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
  const numericRating =
    rating != null && rating !== '' ? parseFloat(String(rating)) : NaN;
  const hasActualRating = Number.isFinite(numericRating) && numericRating > 0;
  const hasExplicitStock =
    stock != null || (Array.isArray(variants) && variants.length > 0);
  const stockInfo = useMemo(
    () =>
      hasExplicitStock
        ? resolveProductStock({
            stock_in_hand: stock,
            stock,
            low_stock_threshold: lowStockThreshold,
            critical_stock_threshold: criticalStockThreshold,
            base_unit: unit,
            product_type: productType,
            variants,
          })
        : null,
    [
      hasExplicitStock,
      stock,
      lowStockThreshold,
      criticalStockThreshold,
      unit,
      productType,
      variants,
    ],
  );
  const canPurchase = stockInfo ? stockInfo.canPurchase : true;

  // Subtle card press detent + luxury silk wishlist micro-animation (no rubbery bounce or Add blink)
  const cardPressScale = useSharedValue(1);
  const wishScale = useSharedValue(1);
  const wishAuraScale = useSharedValue(0.85);
  const wishAuraOpacity = useSharedValue(0);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardPressScale.value }],
  }));

  const wishAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishScale.value }],
  }));

  const wishAuraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishAuraScale.value }],
    opacity: wishAuraOpacity.value,
  }));

  const fallbackImage = getFallbackImage(title || '', 'product', category);
  const safeGalleryIndex = Math.min(
    activeImageIndex,
    Math.max(0, galleryUrls.length - 1),
  );
  const resolvedImage = !failedGalleryIndices[safeGalleryIndex]
    ? galleryUrls[safeGalleryIndex] || fallbackImage
    : galleryUrls.find((_, idx) => !failedGalleryIndices[idx]) || fallbackImage;

  const triggerLuxuryWishMotion = (activating: boolean) => {
    if (activating) {
      wishScale.value = withSequence(
        withTiming(0.86, { duration: 85, easing: Easing.out(Easing.quad) }),
        withTiming(1.12, { duration: 170, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 160, easing: Easing.inOut(Easing.quad) }),
      );
      wishAuraScale.value = 0.86;
      wishAuraOpacity.value = 0.48;
      wishAuraScale.value = withTiming(1.48, {
        duration: 380,
        easing: Easing.out(Easing.cubic),
      });
      wishAuraOpacity.value = withTiming(0, {
        duration: 380,
        easing: Easing.out(Easing.quad),
      });
    } else {
      wishScale.value = withSequence(
        withTiming(0.9, { duration: 80, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 130, easing: Easing.out(Easing.cubic) }),
      );
      wishAuraOpacity.value = 0;
    }
  };

  const handleWishlistPress = async () => {
    if (wishBusyRef.current) return;
    const prevState = wishlisted;
    const nextState = !prevState;

    const access = await authorizeClientFlow(
      'Wishlist',
      nextState ? 'CREATE' : 'DELETE',
      { requireAuth: !onToggleWishlist },
    );
    if (!access.allowed) {
      Toast.show(access.reason || 'Please sign in to save items to Wishlist.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    wishBusyRef.current = true;
    setWishlisted(nextState);
    triggerLuxuryWishMotion(nextState);

    try {
      if (id != null) {
        const finalState = await toggleWishlist(Number(id), prevState, {
          name: title,
          price: numPrice,
          image: resolvedImage,
          images: galleryUrls,
        });
        if (isMountedRef.current) {
          setWishlisted(finalState);
        }
        if (finalState === nextState) {
          Toast.show(
            finalState ? 'Saved to Wishlist' : 'Removed from Wishlist',
            {
              duration: Toast.durations.SHORT,
            },
          );
        } else {
          Toast.show('Could not update Wishlist right now.', {
            duration: Toast.durations.SHORT,
          });
        }
      }
      onToggleWishlist?.();
    } catch {
      if (isMountedRef.current) {
        setWishlisted(prevState);
      }
      Toast.show('Could not update Wishlist right now.', {
        duration: Toast.durations.SHORT,
      });
    } finally {
      wishBusyRef.current = false;
    }
  };

  const handleAddPress = async () => {
    if (!canPurchase) {
      Toast.show('This product is currently out of stock.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    if (stockInfo && displayQty >= stockInfo.quantity) {
      Toast.show(`Only ${stockInfo.formattedQty} available in stock.`, {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    const access = await authorizeClientFlow('Cart', 'CREATE', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Cart access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    if (displayQty > 0 && onIncrement) {
      setLocalQty(q => q + 1);
      onIncrement();
      return;
    }

    setLocalQty(q => q + 1);
    let addedOk = true;
    try {
      if (id != null) {
        addedOk = await addToApiCart(Number(id), 1, {
          name: title,
          title,
          price: numPrice,
          category,
          image: resolvedImage,
          images: galleryUrls,
          ...(stock != null ? { stock_in_hand: stock, stock } : {}),
          ...(unit ? { base_unit: unit } : {}),
        });
        if (!addedOk && isMountedRef.current) {
          setLocalQty(cartQuantity);
        }
      }
    } catch {
      addedOk = false;
      if (isMountedRef.current) {
        setLocalQty(cartQuantity);
      }
    }
    if (!addedOk) {
      const errInfo = getLastCartError();
      Toast.show(errInfo?.message || 'Could not add item to Cart.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    onAddToCart?.();
  };

  const handleDecrementPress = async () => {
    const access = await authorizeClientFlow(
      displayQty <= 1 ? 'Cart' : 'Cart',
      displayQty <= 1 ? 'DELETE' : 'UPDATE',
      { requireAuth: false },
    );
    if (!access.allowed) {
      Toast.show(access.reason || 'Cart access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    if (onDecrement) {
      setLocalQty(q => Math.max(0, q - 1));
      onDecrement();
      return;
    }

    const prevQty = displayQty;
    setLocalQty(q => Math.max(0, q - 1));
    let decOk = true;
    try {
      if (id != null) {
        if (prevQty <= 1) {
          decOk = await removeFromApiCart(Number(id));
        } else {
          decOk = await addToApiCart(Number(id), -1, {
            name: title,
            title,
            price: numPrice,
            image: resolvedImage,
          });
        }
        if (!decOk && isMountedRef.current) {
          setLocalQty(prevQty);
        }
      }
    } catch {
      decOk = false;
      if (isMountedRef.current) {
        setLocalQty(prevQty);
      }
    }
    if (!decOk) {
      const errInfo = getLastCartError();
      Toast.show(errInfo?.message || 'Could not update Cart.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    onAddToCart?.();
  };

  const handleBuyPress = async () => {
    if (!canPurchase) {
      Toast.show('This product is currently out of stock.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const cartAccess = await authorizeClientFlow('Cart', 'CREATE', {
      requireAuth: false,
    });
    if (!cartAccess.allowed) {
      Toast.show(cartAccess.reason || 'Cart access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const orderAccess = await authorizeClientFlow('Orders', 'CREATE', {
      requireAuth: false,
    });
    if (!orderAccess.allowed) {
      Toast.show(orderAccess.reason || 'Checkout access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    if (onBuyNow) {
      onBuyNow();
      return;
    }

    if (displayQty <= 0 && id != null) {
      setLocalQty(1);
      const ok = await addToApiCart(Number(id), 1, {
        name: title,
        title,
        price: numPrice,
        category,
        image: resolvedImage,
        images: galleryUrls,
      });
      if (!ok) {
        if (isMountedRef.current) setLocalQty(cartQuantity);
        const errInfo = getLastCartError();
        Toast.show(errInfo?.message || 'Please sign in to proceed.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      onAddToCart?.();
    }
    onPress?.();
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

  const displayQty = Math.max(cartQuantity, localQty);
  const glassBg = isDark
    ? tokens.surface.elevated
    : tokens.surface.glassStrong;
  const hairlineBorder = isDark
    ? 'rgba(255, 255, 255, 0.1)'
    : 'rgba(15, 23, 42, 0.08)';
  const imageHeight = isLargeTablet
    ? 128
    : isTablet
    ? 114
    : isSmallPhone
    ? 86
    : 100;
  const bodyPad = isSmallPhone ? 8 : isTablet ? 11 : 9;
  const actionHeight = isSmallPhone ? 28 : 30;
  const hasMultipleImages = galleryUrls.length > 1;

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          backgroundColor: glassBg,
          borderColor: hairlineBorder,
          borderRadius: isSmallPhone ? 14 : 16,
          shadowColor: isDark ? BRAND_COLORS.navy : '#0F172A',
        },
        cardAnimStyle,
        style,
      ]}
    >
      <View style={styles.cardInner}>
        <View
          style={[
            styles.imageContainer,
            {
              height: imageHeight,
              borderTopLeftRadius: isSmallPhone ? 13 : 15,
              borderTopRightRadius: isSmallPhone ? 13 : 15,
              backgroundColor: isDark ? '#081024' : '#F3F5F9',
            },
          ]}
        >
          <Pressable
            onPress={onPress}
            onPressIn={() => {
              cardPressScale.value = withTiming(0.985, {
                duration: 90,
                easing: Easing.out(Easing.quad),
              });
            }}
            onPressOut={() => {
              cardPressScale.value = withTiming(1, {
                duration: 140,
                easing: Easing.out(Easing.cubic),
              });
            }}
            style={styles.imagePress}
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

            <LinearGradient
              colors={['transparent', 'rgba(4, 8, 20, 0.34)']}
              start={{ x: 0.5, y: 0.55 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.mediaBottomScrim}
              pointerEvents="none"
            />
          </Pressable>

          {discountPercent ? (
            <LinearGradient
              colors={['#F43F5E', '#E11D48']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.discountBadge}
            >
              <Text style={[styles.discountText, { color: '#FFFFFF' }]}>
                {discountPercent}
              </Text>
            </LinearGradient>
          ) : null}

          <View style={styles.wishHost}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.wishAuraRing,
                { borderColor: tokens.brand.rose },
                wishAuraStyle,
              ]}
            />
            <Animated.View style={wishAnimStyle}>
              <Pressable
                onPress={handleWishlistPress}
                style={[
                  styles.wishlistBtn,
                  {
                    backgroundColor: isDark
                      ? 'rgba(7, 11, 26, 0.84)'
                      : 'rgba(255, 255, 255, 0.94)',
                    borderColor: wishlisted
                      ? 'rgba(244, 63, 94, 0.55)'
                      : 'rgba(15, 23, 42, 0.08)',
                  },
                ]}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={`Toggle wishlist for ${title}`}
              >
                <SvkIcon
                  name={wishlisted ? 'heartFilled' : 'heart'}
                  size={13}
                  color={wishlisted ? tokens.brand.rose : tokens.content.primary}
                />
              </Pressable>
            </Animated.View>
          </View>

          {hasMultipleImages ? (
            <View style={styles.thumbStripOverlay}>
              {galleryUrls.slice(0, 3).map((thumbUri, thumbIdx) => {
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
                          : 'rgba(255,255,255,0.65)',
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

          {hasMultipleImages ? (
            <Pressable
              onPress={cycleGalleryPhoto}
              style={styles.galleryCounterPill}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`Next photo for ${title} (${safeGalleryIndex + 1} of ${galleryUrls.length})`}
            >
              <Text style={styles.galleryCounterText}>
                {safeGalleryIndex + 1}/{galleryUrls.length}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.content, { padding: bodyPad }]}>
          <Pressable
            onPress={onPress}
            onPressIn={() => {
              cardPressScale.value = withTiming(0.985, {
                duration: 90,
                easing: Easing.out(Easing.quad),
              });
            }}
            onPressOut={() => {
              cardPressScale.value = withTiming(1, {
                duration: 140,
                easing: Easing.out(Easing.cubic),
              });
            }}
            accessibilityRole="button"
            accessibilityLabel={title}
          >
          <View style={styles.eyebrowRow}>
            {category ? (
              <Text
                style={[styles.categoryEyebrow, { color: tokens.content.tertiary }]}
                numberOfLines={1}
              >
                {String(category).toUpperCase()}
              </Text>
            ) : (
              <View />
            )}

            {hasActualRating ? (
              <View style={styles.inlineRating}>
                <SvkIcon name="star" size={10} color={tokens.brand.gold} />
                <Text style={[styles.ratingText, { color: tokens.content.gold }]}>
                  {numericRating.toFixed(1)}
                </Text>
                {reviewCount != null && reviewCount > 0 ? (
                  <Text
                    style={[styles.reviewCount, { color: tokens.content.tertiary }]}
                  >
                    ({reviewCount})
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>

          <Text
            numberOfLines={2}
            style={[
              styles.title,
              {
                color: tokens.content.primary,
                fontSize: fs(isSmallPhone ? 11.5 : 12.5),
                lineHeight: fs(isSmallPhone ? 15 : 16.5),
                height: fs(isSmallPhone ? 30 : 33),
              },
            ]}
          >
            {title}
          </Text>

          <View style={styles.priceLine}>
            <Text
              style={[
                styles.price,
                {
                  color: tokens.content.brand,
                  fontSize: fs(isSmallPhone ? 13 : 14),
                },
              ]}
            >
              ₹{numPrice.toFixed(0)}
            </Text>
            {numOrigPrice && numOrigPrice > numPrice ? (
              <Text
                style={[
                  styles.originalPrice,
                  { color: tokens.content.tertiary },
                ]}
              >
                ₹{numOrigPrice.toFixed(0)}
              </Text>
            ) : null}
          </View>
          {stockInfo ? (
            <View style={styles.stockLine}>
              <View
                style={[
                  styles.stockDot,
                  {
                    backgroundColor:
                      stockInfo.status === 'out_of_stock'
                        ? '#EF4444'
                        : stockInfo.status === 'critical_stock'
                        ? '#F97316'
                        : stockInfo.status === 'low_stock'
                        ? '#F59E0B'
                        : '#10B981',
                  },
                ]}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.stockLabel,
                  {
                    color:
                      stockInfo.status === 'out_of_stock'
                        ? '#EF4444'
                        : stockInfo.status === 'critical_stock'
                        ? '#EA580C'
                        : stockInfo.status === 'low_stock'
                        ? '#D97706'
                        : tokens.content.secondary,
                  },
                ]}
              >
                {stockInfo.status === 'out_of_stock'
                  ? 'Out of Stock'
                  : `${stockInfo.label} · ${stockInfo.formattedQty}`}
              </Text>
            </View>
          ) : null}
          </Pressable>

          {!canPurchase ? (
            <View style={[styles.oosCardAction, { height: actionHeight }]}>
              <Text style={styles.oosCardActionText}>Out of Stock</Text>
            </View>
          ) : (
            <View style={[styles.actionRow, { gap: isSmallPhone ? 5 : 7 }]}>
            {/* Left-aligned Add / Center-Count Stepper */}
            <View style={styles.leftActionSlot}>
              {displayQty > 0 ? (
                <View
                  style={[
                    styles.stepperCapsule,
                    {
                      height: actionHeight,
                      borderRadius: 9,
                      backgroundColor: isDark
                        ? '#102242'
                        : BRAND_COLORS.primaryDeep,
                      borderColor: isDark
                        ? 'rgba(96, 165, 250, 0.55)'
                        : 'rgba(37, 99, 235, 0.45)',
                    },
                  ]}
                >
                  <Pressable
                    onPress={handleDecrementPress}
                    style={[styles.stepperTap, { width: rs(22) }]}
                    hitSlop={5}
                    accessibilityRole="button"
                    accessibilityLabel={`Decrease quantity of ${title}`}
                  >
                    <SvkIcon name="minus" size={10} color="#FFFFFF" />
                  </Pressable>
                  <Text style={[styles.stepperQtyText, { fontSize: fs(11.5) }]}>
                    {displayQty > 99 ? '99+' : displayQty}
                  </Text>
                  <Pressable
                    onPress={handleAddPress}
                    style={[styles.stepperTap, { width: rs(22) }]}
                    hitSlop={5}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${title} to cart`}
                  >
                    <SvkIcon name="plus" size={10} color="#93C5FD" />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={handleAddPress}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${title} to cart`}
                  style={({ pressed }) => [
                    styles.addOutlineBtn,
                    {
                      height: actionHeight,
                      borderRadius: 9,
                      borderColor: isDark
                        ? 'rgba(96, 165, 250, 0.55)'
                        : BRAND_COLORS.primaryDeep,
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.12)'
                        : 'rgba(37, 99, 235, 0.06)',
                    },
                    pressed && { opacity: 0.78 },
                  ]}
                >
                  <SvkIcon
                    name="plus"
                    size={11}
                    color={
                      isDark ? '#93C5FD' : BRAND_COLORS.primaryDeep
                    }
                  />
                  <Text
                    style={[
                      styles.actionText,
                      {
                        color: isDark
                          ? '#93C5FD'
                          : BRAND_COLORS.primaryDeep,
                        fontSize: fs(isSmallPhone ? 10.5 : 11.5),
                      },
                    ]}
                  >
                    Add
                  </Text>
                </Pressable>
              )}
            </View>

            {/* Right-aligned Buy Button */}
            <View style={styles.rightActionSlot}>
              <Pressable
                onPress={handleBuyPress}
                accessibilityRole="button"
                accessibilityLabel={`Buy ${title} now`}
                style={({ pressed }) => [
                  styles.buyBtnPress,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <LinearGradient
                  colors={['#2563EB', '#4F46E5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.buyGradientBtn, { height: actionHeight }]}
                >
                  <Text
                    style={[
                      styles.buyText,
                      { color: '#FFFFFF', fontSize: fs(isSmallPhone ? 10.5 : 11.5) },
                    ]}
                  >
                    Buy
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    margin: SPACING.xs,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    position: 'relative',
  },
  cardInner: {
    width: '100%',
  },
  imageContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePress: {
    width: '100%',
    height: '100%',
  },
  mediaBottomScrim: {
    ...StyleSheet.absoluteFillObject,
  },
  discountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#050816',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  wishHost: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishAuraRing: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.4,
  },
  wishlistBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbStripOverlay: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  thumbMiniBox: {
    width: 17,
    height: 17,
    borderRadius: 5,
    borderWidth: 1.2,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  thumbMiniImg: {
    width: '100%',
    height: '100%',
  },
  galleryCounterPill: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(4, 8, 20, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  galleryCounterText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '800',
  },
  content: {
    justifyContent: 'space-between',
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
    gap: 4,
  },
  categoryEyebrow: {
    flex: 1,
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  inlineRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 10,
    fontWeight: '800',
  },
  reviewCount: {
    fontSize: 9,
  },
  title: {
    fontWeight: '700',
    marginBottom: 4,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginBottom: 5,
  },
  stockLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stockLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    flex: 1,
  },
  oosCardAction: {
    width: '100%',
    borderRadius: 9,
    backgroundColor: 'rgba(148, 163, 184, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oosCardActionText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748B',
  },
  price: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  originalPrice: {
    fontSize: 10,
    textDecorationLine: 'line-through',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftActionSlot: {
    flex: 1,
    alignItems: 'flex-start',
  },
  rightActionSlot: {
    flex: 1,
    alignItems: 'flex-end',
  },
  addOutlineBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.1,
    gap: 4,
  },
  actionText: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  stepperCapsule: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.1,
    paddingHorizontal: 3,
  },
  stepperTap: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperQtyText: {
    flex: 1,
    color: '#FFFFFF',
    fontWeight: '900',
    textAlign: 'center',
  },
  buyBtnPress: {
    width: '100%',
  },
  buyGradientBtn: {
    width: '100%',
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyText: {
    color: '#050816',
    fontWeight: '900',
    letterSpacing: 0.3,
  },
});
