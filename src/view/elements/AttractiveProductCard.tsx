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
import { BRAND_COLORS, resolveCategoryAccent } from '../../design-system/tokens/colors';
import { SPACING } from '../../design-system/tokens/spacing';
import {
  DietaryBadge,
  DietaryType,
  resolveDietaryType,
} from '../../design-system/components/DietaryBadge';
import {
  buildImageGallery,
  getFallbackImage,
} from '../../shared/utils/imageHelper';
import {
  resolveDefaultVariant,
  resolveProductStock,
} from '../../shared/utils/productUtils';
import {
  addToApiCart,
  getLastCartError,
  isProductInWishlistCache,
  removeFromApiCart,
  subscribeCartUpdates,
  subscribeWishlistUpdates,
  toggleWishlist,
} from '../../shared/services/main-service';
import {
  authorizeClientFlow,
  hasAuthenticatedSession,
} from '../../shared/utils/permissionHelper';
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
  dietary?: DietaryType | null;
  onPress?: () => void;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onToggleWishlist?: () => void;
  onRequireLogin?: () => void;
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
  imageUrl,
  images,
  category,
  stock,
  lowStockThreshold,
  criticalStockThreshold,
  unit,
  productType,
  variants,
  dietary,
  onPress,
  onAddToCart,
  onBuyNow,
  onIncrement,
  onDecrement,
  onToggleWishlist,
  onRequireLogin,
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
  const addInFlightRef = useRef(false);
  const buyInFlightRef = useRef(false);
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
  }, [cartQuantity, id]);

  useEffect(() => {
    const targetId = Number(id);
    if (!Number.isFinite(targetId) || targetId <= 0) return;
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
  }, [id]);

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
  const dietaryType = useMemo(
    () =>
      dietary !== undefined
        ? dietary
        : resolveDietaryType({ name: title, category }),
    [dietary, title, category],
  );
  const categoryAccent = useMemo(
    () => resolveCategoryAccent(category || title),
    [category, title],
  );

  // Subtle card press detent + luxury silk wishlist micro-animation (no rubbery bounce or Add blink)
  const cardPressScale = useSharedValue(1);
  const wishScale = useSharedValue(1);

  const cardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: cardPressScale.value }],
  }));

  const wishAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishScale.value }],
  }));

  const defaultVariant = useMemo(
    () => resolveDefaultVariant({ product_type: productType, variants }),
    [productType, variants],
  );
  const fallbackImage = getFallbackImage(title || '', 'product', category);
  const safeGalleryIndex = Math.min(
    activeImageIndex,
    Math.max(0, galleryUrls.length - 1),
  );
  const resolvedImage = !failedGalleryIndices[safeGalleryIndex]
    ? galleryUrls[safeGalleryIndex] || fallbackImage
    : galleryUrls.find((_, idx) => !failedGalleryIndices[idx]) || fallbackImage;

  const buildCardCartProduct = () => {
    const numericId = Number(id);
    return {
      id: numericId,
      product_id: numericId,
      name: title,
      title,
      price: numPrice,
      category,
      image: resolvedImage,
      images: galleryUrls,
      ...(productType ? { product_type: productType } : {}),
      ...(Array.isArray(variants) && variants.length > 0 ? { variants } : {}),
      ...(stock != null ? { stock_in_hand: stock, stock } : {}),
      ...(unit ? { base_unit: unit } : {}),
    };
  };

  const callAddToApiCart = (qtyDelta: number) => {
    const numericId = Number(id);
    const payload = buildCardCartProduct();
    return defaultVariant
      ? addToApiCart(numericId, qtyDelta, payload, defaultVariant)
      : addToApiCart(numericId, qtyDelta, payload);
  };

  const notifyCartError = (fallbackMsg: string) => {
    const errInfo = getLastCartError();
    if (errInfo?.status === 401 && onRequireLogin) {
      onRequireLogin();
      return;
    }
    Toast.show(errInfo?.message || fallbackMsg, {
      duration: Toast.durations.SHORT,
    });
  };

  const triggerLuxuryWishMotion = (activating: boolean) => {
    if (activating) {
      wishScale.value = withSequence(
        withTiming(0.86, { duration: 85, easing: Easing.out(Easing.quad) }),
        withTiming(1.16, { duration: 170, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 160, easing: Easing.inOut(Easing.quad) }),
      );
    } else {
      wishScale.value = withSequence(
        withTiming(0.9, { duration: 80, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 130, easing: Easing.out(Easing.cubic) }),
      );
    }
  };

  const handleWishlistPress = async (e?: any) => {
    e?.stopPropagation?.();
    if (wishBusyRef.current) return;
    if (onRequireLogin) {
      const loggedIn = await hasAuthenticatedSession();
      if (!loggedIn) {
        onRequireLogin();
        return;
      }
    }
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

  const handleAddPress = async (e?: any) => {
    e?.stopPropagation?.();
    if (displayQty <= 0 && addInFlightRef.current) return;
    if (displayQty <= 0) {
      addInFlightRef.current = true;
    }
    try {
      if (onRequireLogin) {
        const loggedIn = await hasAuthenticatedSession();
        if (!loggedIn) {
          onRequireLogin();
          return;
        }
      }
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
        requireAuth: Boolean(onRequireLogin),
      });
      if (!access.allowed) {
        if (access.code === 'AUTH_REQUIRED' && onRequireLogin) {
          onRequireLogin();
        } else {
          Toast.show(access.reason || 'Cart access is restricted.', {
            duration: Toast.durations.SHORT,
          });
        }
        return;
      }

      if (displayQty > 0 && onIncrement) {
        setLocalQty(q => q + 1);
        const incRes: any = await onIncrement();
        if (incRes === false && isMountedRef.current) {
          setLocalQty(cartQuantity);
        }
        return;
      }

      setLocalQty(q => q + 1);
      let addedOk = true;
      if (id != null) {
        addedOk = await callAddToApiCart(1);
        if (!addedOk && isMountedRef.current) {
          setLocalQty(cartQuantity);
        }
      }
      if (!addedOk) {
        notifyCartError('Could not add item to Cart.');
        return;
      }
      await onAddToCart?.();
    } catch {
      if (isMountedRef.current) {
        setLocalQty(cartQuantity);
      }
      Toast.show('Unable to add item right now. Please try again.', {
        duration: Toast.durations.SHORT,
      });
    } finally {
      addInFlightRef.current = false;
    }
  };

  const handleDecrementPress = async (e?: any) => {
    e?.stopPropagation?.();
    const prevQty = displayQty;
    try {
      if (onRequireLogin) {
        const loggedIn = await hasAuthenticatedSession();
        if (!loggedIn) {
          onRequireLogin();
          return;
        }
      }
      const access = await authorizeClientFlow(
        'Cart',
        displayQty <= 1 ? 'DELETE' : 'UPDATE',
        { requireAuth: Boolean(onRequireLogin) },
      );
      if (!access.allowed) {
        if (access.code === 'AUTH_REQUIRED' && onRequireLogin) {
          onRequireLogin();
        } else {
          Toast.show(access.reason || 'Cart access is restricted.', {
            duration: Toast.durations.SHORT,
          });
        }
        return;
      }

      if (onDecrement) {
        setLocalQty(q => Math.max(0, q - 1));
        const decRes: any = await onDecrement();
        if (decRes === false && isMountedRef.current) {
          setLocalQty(prevQty);
        }
        return;
      }

      setLocalQty(q => Math.max(0, q - 1));
      let decOk = true;
      if (id != null) {
        decOk =
          prevQty <= 1
            ? await removeFromApiCart(Number(id))
            : await callAddToApiCart(-1);
        if (!decOk && isMountedRef.current) {
          setLocalQty(prevQty);
        }
      }
      if (!decOk) {
        notifyCartError('Could not update Cart.');
        return;
      }
      await onAddToCart?.();
    } catch {
      if (isMountedRef.current) {
        setLocalQty(prevQty);
      }
      Toast.show('Unable to update Cart right now.', {
        duration: Toast.durations.SHORT,
      });
    }
  };

  const handleBuyPress = async (e?: any) => {
    e?.stopPropagation?.();
    if (buyInFlightRef.current) return;
    buyInFlightRef.current = true;
    try {
      if (onRequireLogin) {
        const loggedIn = await hasAuthenticatedSession();
        if (!loggedIn) {
          onRequireLogin();
          return;
        }
      }
      if (!canPurchase) {
        Toast.show('This product is currently out of stock.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      const cartAccess = await authorizeClientFlow('Cart', 'CREATE', {
        requireAuth: Boolean(onRequireLogin),
      });
      if (!cartAccess.allowed) {
        if (cartAccess.code === 'AUTH_REQUIRED' && onRequireLogin) {
          onRequireLogin();
        } else {
          Toast.show(cartAccess.reason || 'Cart access is restricted.', {
            duration: Toast.durations.SHORT,
          });
        }
        return;
      }
      const orderAccess = await authorizeClientFlow('Orders', 'CREATE', {
        requireAuth: Boolean(onRequireLogin),
      });
      if (!orderAccess.allowed) {
        if (orderAccess.code === 'AUTH_REQUIRED' && onRequireLogin) {
          onRequireLogin();
        } else {
          Toast.show(orderAccess.reason || 'Checkout access is restricted.', {
            duration: Toast.durations.SHORT,
          });
        }
        return;
      }

      if (onBuyNow) {
        await onBuyNow();
        return;
      }

      if (displayQty <= 0 && id != null) {
        setLocalQty(1);
        const ok = await callAddToApiCart(1);
        if (!ok) {
          if (isMountedRef.current) setLocalQty(cartQuantity);
          notifyCartError('Please sign in to proceed.');
          return;
        }
        await onAddToCart?.();
      }
      onPress?.();
    } catch {
      if (isMountedRef.current) {
        setLocalQty(cartQuantity);
      }
      Toast.show('Unable to proceed with Buy Now right now.', {
        duration: Toast.durations.SHORT,
      });
    } finally {
      buyInFlightRef.current = false;
    }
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
  const totalCardHeight = isLargeTablet
    ? 272
    : isTablet
    ? 254
    : isSmallPhone
    ? 218
    : 236;
  const imageHeight = Math.round(totalCardHeight * 0.6);
  const contentHeight = totalCardHeight - imageHeight;
  const bodyPadH = isSmallPhone ? 8 : isTablet ? 11 : 10;
  const bodyPadV = isSmallPhone ? 6 : 8;
  const actionHeight = isSmallPhone ? 25 : 27;
  const favIconSize = rs(isSmallPhone ? 19 : isTablet ? 23 : 21);

  return (
    <Animated.View
      style={[
        styles.cardContainer,
        {
          height: totalCardHeight,
          backgroundColor: glassBg,
          borderColor: hairlineBorder,
          borderRadius: isSmallPhone ? 13 : 15,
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
              borderTopLeftRadius: isSmallPhone ? 12 : 14,
              borderTopRightRadius: isSmallPhone ? 12 : 14,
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
              colors={['rgba(4, 8, 20, 0.24)', 'transparent', 'rgba(4, 8, 20, 0.30)']}
              locations={[0, 0.35, 1]}
              style={styles.mediaBottomScrim}
              pointerEvents="none"
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 2,
                backgroundColor: categoryAccent.accent,
                opacity: 0.72,
              }}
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

          <View
            style={[
              styles.wishHost,
              { width: favIconSize + 10, height: favIconSize + 10 },
            ]}
          >
            <Animated.View style={wishAnimStyle}>
              <Pressable
                onPress={handleWishlistPress}
                style={[
                  styles.wishlistBtn,
                  {
                    width: favIconSize + 10,
                    height: favIconSize + 10,
                    backgroundColor: 'transparent',
                    borderWidth: 0,
                  },
                ]}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Toggle wishlist for ${title}`}
              >
                <SvkIcon
                  name={wishlisted ? 'heartFilled' : 'heart'}
                  size={favIconSize}
                  color={wishlisted ? tokens.brand.rose : '#FFFFFF'}
                />
              </Pressable>
            </Animated.View>
          </View>
        </View>

        <View
          style={[
            styles.content,
            {
              height: contentHeight,
              paddingHorizontal: bodyPadH,
              paddingVertical: bodyPadV,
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
            accessibilityRole="button"
            accessibilityLabel={title}
            style={styles.headerTextTap}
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
                  <SvkIcon name="star" size={9} color={tokens.brand.gold} />
                  <Text style={[styles.ratingText, { color: tokens.content.gold }]}>
                    {numericRating.toFixed(1)}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              {dietaryType ? <DietaryBadge type={dietaryType} size={12} /> : null}
              <Text
                numberOfLines={2}
                style={[
                  styles.title,
                  {
                    flex: 1,
                    color: tokens.content.primary,
                    fontSize: fs(isSmallPhone ? 11 : 12),
                    lineHeight: fs(isSmallPhone ? 13.5 : 14.5),
                  },
                ]}
              >
                {title}
              </Text>
            </View>

            <View style={styles.priceTapArea}>
              <Text
                style={[
                  styles.price,
                  {
                    color: tokens.content.brand,
                    fontSize: fs(isSmallPhone ? 11.5 : 12.5),
                  },
                ]}
                numberOfLines={1}
              >
                ₹{numPrice.toFixed(0)}
              </Text>
              {numOrigPrice && numOrigPrice > numPrice ? (
                <Text
                  style={[
                    styles.originalPrice,
                    { color: tokens.content.tertiary },
                  ]}
                  numberOfLines={1}
                >
                  ₹{numOrigPrice.toFixed(0)}
                </Text>
              ) : null}
            </View>
          </Pressable>

          {!canPurchase ? (
            <View style={[styles.oosCardAction, { height: actionHeight }]}>
              <Text style={styles.oosCardActionText}>Out of Stock</Text>
            </View>
          ) : (
            <View style={[styles.actionRow, { gap: isSmallPhone ? 4 : 5 }]}>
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
                      style={[styles.stepperTap, { width: rs(20) }]}
                      hitSlop={2}
                      accessibilityRole="button"
                      accessibilityLabel={`Decrease quantity of ${title}`}
                    >
                      <SvkIcon name="minus" size={9} color="#FFFFFF" />
                    </Pressable>
                    <Text style={[styles.stepperQtyText, { fontSize: fs(10.5) }]}>
                      {displayQty > 99 ? '99+' : displayQty}
                    </Text>
                    <Pressable
                      onPress={handleAddPress}
                      style={[styles.stepperTap, { width: rs(20) }]}
                      hitSlop={2}
                      accessibilityRole="button"
                      accessibilityLabel={`Add ${title} to cart`}
                    >
                      <SvkIcon name="plus" size={9} color="#93C5FD" />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    onPress={handleAddPress}
                    hitSlop={2}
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
                          ? 'rgba(59, 130, 246, 0.14)'
                          : 'rgba(37, 99, 235, 0.06)',
                      },
                      pressed && { opacity: 0.78 },
                    ]}
                  >
                    <SvkIcon
                      name="plus"
                      size={10}
                      color={isDark ? '#93C5FD' : BRAND_COLORS.primaryDeep}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        {
                          color: isDark ? '#93C5FD' : BRAND_COLORS.primaryDeep,
                          fontSize: fs(isSmallPhone ? 10 : 11),
                        },
                      ]}
                    >
                      Add
                    </Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.rightActionSlot}>
                <Pressable
                  onPress={handleBuyPress}
                  hitSlop={2}
                  accessibilityRole="button"
                  accessibilityLabel={`Buy ${title} now`}
                  style={({ pressed }) => [
                    styles.buyBtnPress,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <LinearGradient
                    colors={['#1E3A8A', '#4338CA']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.buyGradientBtn, { height: actionHeight }]}
                  >
                    <Text
                      style={[
                        styles.buyText,
                        {
                          color: '#FFFFFF',
                          fontSize: fs(isSmallPhone ? 10 : 11),
                        },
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
    top: 4,
    right: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  wishlistBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  content: {
    justifyContent: 'space-between',
  },
  headerTextTap: {
    gap: 2,
    marginBottom: 4,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  categoryEyebrow: {
    flex: 1,
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  inlineRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  title: {
    fontWeight: '700',
  },
  priceTapArea: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    minWidth: 0,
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
    gap: 3,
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
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  oosCardAction: {
    width: '100%',
    borderRadius: 7,
    backgroundColor: 'rgba(148, 163, 184, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oosCardActionText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748B',
  },
  price: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  originalPrice: {
    fontSize: 9.5,
    textDecorationLine: 'line-through',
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
    paddingHorizontal: 2,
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
});
