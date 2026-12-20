import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  Pressable,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { Button } from '../../../design-system/components/Button';
import { TextInput } from '../../../design-system/components/TextInput';
import { EmptyState } from '../../../design-system/components/EmptyState';
import {
  FadeInSlideView,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  fetchApiCart,
  addToApiCart,
  removeFromApiCart,
  clearApiCart,
  fetchAllCoupons,
  validateCouponCode,
  calculateCouponDiscount,
  subscribeCartUpdates,
} from '../../../shared/services/main-service';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';
import { SPACING } from '../../../design-system/tokens/spacing';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import Toast from 'react-native-root-toast';

const getCartItemKey = (item: any, fallbackIdx?: number): string =>
  String(
    item?.cartItemId ?? item?.product_id ?? item?.id ?? fallbackIdx ?? 'item',
  );

export const CartScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { width, isSmallPhone, isTablet, maxContentWidth, contentPadding, fs } =
    useResponsive();
  const shellWidth = Math.min(width - contentPadding * 2, maxContentWidth);

  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(() => new Set());
  const knownItemKeysRef = React.useRef<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [imageErrorMap, setImageErrorMap] = useState<
    Record<number | string, boolean>
  >({});

  const [couponsModalVisible, setCouponsModalVisible] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);

  const loadCartData = useCallback(async () => {
    const access = await authorizeClientFlow('Cart', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      setLoading(false);
      Toast.show(access.reason || 'Cart access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    try {
      const cached = await getAsyncData('cart');
      if (Array.isArray(cached) && cached.length > 0) {
        setCartItems(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }
      const [items, savedCoupon] = await Promise.all([
        fetchApiCart(),
        getAsyncData('applied_coupon'),
      ]);
      const resolvedItems =
        Array.isArray(items) && (items.length > 0 || !Array.isArray(cached))
          ? items
          : Array.isArray(items) && items.length === 0
          ? []
          : cached || [];
      setCartItems(resolvedItems);

      const couponCodeStr =
        typeof savedCoupon === 'string' ? savedCoupon : savedCoupon?.code;
      if (couponCodeStr && resolvedItems.length > 0) {
        const sub = resolvedItems.reduce(
          (acc: number, item: any) =>
            acc +
            (parseFloat(String(item.price ?? '0')) || 0) *
              (Number(item.quantity) || 1),
          0,
        );
        if (sub > 0) {
          const disc = await calculateCouponDiscount(
            String(couponCodeStr),
            sub,
            resolvedItems,
          );
          setAppliedCouponCode(String(couponCodeStr).toUpperCase());
          setPromoCode(String(couponCodeStr).toUpperCase());
          setAppliedDiscount((disc / sub) * 100);
        }
      }
    } catch {
      if (__DEV__) {
        console.warn('loadCartData error');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = subscribeCartUpdates(items => {
      if (Array.isArray(items)) {
        setCartItems(items);
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCartData();
    }, [loadCartData]),
  );

  const updateQuantity = async (id: number | string, delta: number) => {
    const prodId = Number(id);
    const existing = cartItems.find(
      item => Number(item.product_id ?? item.id) === prodId,
    );
    if (delta < 0) {
      const action = existing && existing.quantity <= 1 ? 'DELETE' : 'UPDATE';
      const access = await authorizeClientFlow('Cart', action, {
        requireAuth: false,
      });
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      if (existing && existing.quantity <= 1) {
        await removeFromApiCart(
          Number(existing.product_id ?? existing.id ?? existing.cartItemId),
        );
      } else {
        await addToApiCart(prodId, -1, existing);
      }
    } else {
      const access = await authorizeClientFlow('Cart', 'UPDATE', {
        requireAuth: false,
      });
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      await addToApiCart(prodId, 1, existing);
    }
  };

  const syncSelectionForItems = useCallback((itemsList: any[]) => {
    setSelectedKeys(prev => {
      const next = new Set<string>();
      const nextKnown = new Set<string>();
      itemsList.forEach((item, idx) => {
        const k = getCartItemKey(item, idx);
        nextKnown.add(k);
        if (prev.has(k) || !knownItemKeysRef.current.has(k)) {
          next.add(k);
        }
      });
      knownItemKeysRef.current = nextKnown;
      return next;
    });
  }, []);

  useEffect(() => {
    syncSelectionForItems(cartItems);
  }, [cartItems, syncSelectionForItems]);

  const toggleItemSelected = (key: string) => {
    setSelectedKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectedItems = cartItems.filter((item, idx) =>
    selectedKeys.has(getCartItemKey(item, idx)),
  );
  const allSelected =
    cartItems.length > 0 && selectedItems.length === cartItems.length;

  const handleClearCart = async () => {
    const access = await authorizeClientFlow('Cart', 'DELETE', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Cart update is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    await clearApiCart();
    setCartItems([]);
    setSelectedKeys(new Set());
    setAppliedCouponCode('');
    setAppliedDiscount(0);
    setPromoCode('');
    Toast.show('All items removed from Cart.', {
      duration: Toast.durations.SHORT,
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(
        new Set(cartItems.map((it, idx) => getCartItemKey(it, idx))),
      );
    }
  };

  const handleImageError = (id: number | string) => {
    setImageErrorMap(prev => ({ ...prev, [id]: true }));
  };

  const subtotal = selectedItems.reduce(
    (acc, item) =>
      acc +
      (parseFloat(String(item.price ?? '0')) || 0) *
        (Number(item.quantity) || 1),
    0,
  );
  const shipping = subtotal > 500 || subtotal === 0 ? 0 : 15;
  const discountAmount = (subtotal * appliedDiscount) / 100;
  const total = Math.max(0, subtotal + shipping - discountAmount);

  const handleApplyPromoCode = async (codeToApply?: string) => {
    const access = await authorizeClientFlow('Coupons', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Coupon access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const targetCode = (codeToApply || promoCode).trim();
    if (!targetCode) {
      Toast.show('Please enter a valid promo code', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    if (subtotal <= 0) {
      Toast.show('Select at least one item before applying a promo code', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    const validation = await validateCouponCode(targetCode);
    if (validation?.valid) {
      const disc = await calculateCouponDiscount(
        targetCode,
        subtotal,
        selectedItems,
      );
      const safeDisc = Math.max(0, Math.min(subtotal, Number(disc) || 0));
      const percent = (safeDisc / subtotal) * 100;
      const upperCode = targetCode.toUpperCase();
      setAppliedDiscount(percent);
      setAppliedCouponCode(upperCode);
      setPromoCode(upperCode);
      await setAsyncData('applied_coupon', {
        code: upperCode,
        discountAmount: safeDisc,
      } as any);
      setCouponsModalVisible(false);
      Toast.show(`Coupon ${upperCode} Applied!`, {
        duration: Toast.durations.SHORT,
      });
    } else {
      Toast.show(validation?.message || 'Invalid promo code', {
        duration: Toast.durations.SHORT,
      });
    }
  };

  const openCouponsModal = async () => {
    setCouponsModalVisible(true);
    setLoadingCoupons(true);
    try {
      const coupons = await fetchAllCoupons();
      setAvailableCoupons(coupons || []);
    } catch {
      if (__DEV__) {
        console.warn('openCouponsModal error');
      }
    } finally {
      setLoadingCoupons(false);
    }
  };

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;

  return (
    <MovingBackground style={{ flex: 1 }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      {/* Floating Glass Header */}
      <View
        style={[
          styles.header,
          {
            marginTop: Math.max(insets.top + 6, 14),
            backgroundColor: glassBg,
            borderColor: glassBorder,
            width: shellWidth,
            alignSelf: 'center',
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <SvkIcon name="back" size={20} color={tokens.content.primary} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: tokens.content.primary }]}>
          Shopping Bag
        </Text>
          <View
            style={[
              styles.countChip,
              {
                backgroundColor: isDark
                  ? 'rgba(59, 130, 246, 0.22)'
                  : 'rgba(37, 99, 235, 0.12)',
              },
            ]}
          >
            <Text style={[styles.countChipText, { color: tokens.brand.primary }]}>
              {selectedItems.length}/{cartItems.length}
            </Text>
          </View>
      </View>

      {loading && cartItems.length === 0 ? (
        <View style={styles.loaderBox}>
          <SvkLoader
            variant="section"
            size="lg"
            label="Loading your shopping bag..."
          />
        </View>
      ) : cartItems.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            type="cart"
            title="Your Bag is Empty"
            subtitle="Explore our curated collection and add items you love."
            actionTitle="Start Exploring"
            onAction={() => {
              const routeNames = navigation.getState?.()?.routeNames;
              if (Array.isArray(routeNames) && routeNames.includes('HomeTab')) {
                navigation.navigate('HomeTab');
              } else {
                navigation.navigate('Home', { screen: 'HomeTab' });
              }
            }}
          />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: contentPadding,
                paddingBottom: insets.bottom + 185,
                maxWidth: maxContentWidth,
                alignSelf: 'center',
                width: '100%',
              },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {/* Selection Summary Bar for Selective Order Checkout */}
            <View
              style={[
                styles.selectionBar,
                {
                  backgroundColor: glassBg,
                  borderColor: glassBorder,
                },
              ]}
            >
              <Pressable
                onPress={toggleSelectAll}
                style={styles.selectAllBtn}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allSelected }}
              >
                <View
                  style={[
                    styles.checkSquare,
                    {
                      backgroundColor: allSelected
                        ? tokens.brand.primary
                        : 'transparent',
                      borderColor: allSelected
                        ? tokens.brand.primary
                        : tokens.border.strong,
                    },
                  ]}
                >
                  {allSelected && (
                    <Text style={styles.checkMarkGlyph}>✓</Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.selectAllText,
                    { color: tokens.content.primary },
                  ]}
                >
                  {allSelected ? 'All Items Selected' : 'Select All Items'}
                </Text>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text
                  style={[
                    styles.selectedBadgeText,
                    { color: tokens.brand.primary },
                  ]}
                >
                  {selectedItems.length} of {cartItems.length} selected
                </Text>
                <Pressable
                  onPress={handleClearCart}
                  accessibilityRole="button"
                  accessibilityLabel="Clear all items from cart"
                  style={[
                    styles.clearCartBtn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(239, 68, 68, 0.16)'
                        : 'rgba(239, 68, 68, 0.1)',
                      borderColor: 'rgba(239, 68, 68, 0.35)',
                    },
                  ]}
                >
                  <Text style={styles.clearCartBtnText}>Clear All</Text>
                </Pressable>
              </View>
            </View>

            {cartItems.map((item, idx) => {
              const nameStr = item.title || item.name || 'Product';
              const itemKey = getCartItemKey(item, idx);
              const isSelected = selectedKeys.has(itemKey);
              const isErr = imageErrorMap[item.id];
              const resolvedImage = isErr
                ? getFallbackImage(nameStr, 'product', item.category)
                : buildImageUrl(
                    item.image || (Array.isArray(item.images) ? item.images[0] : ''),
                    nameStr,
                    'product',
                    item.category,
                  );
              const itemPrice = parseFloat(String(item.price ?? '0')) || 0;

              return (
                <FadeInSlideView key={itemKey} delay={idx * 45}>
                  <View
                    style={[
                      styles.cartCard,
                      {
                        backgroundColor: glassBg,
                        borderColor: isSelected
                          ? 'rgba(37, 99, 235, 0.36)'
                          : glassBorder,
                        opacity: isSelected ? 1 : 0.72,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => toggleItemSelected(itemKey)}
                      style={styles.cardCheckHit}
                      hitSlop={8}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={`Select ${nameStr} for checkout`}
                    >
                      <View
                        style={[
                          styles.checkSquare,
                          {
                            backgroundColor: isSelected
                              ? tokens.brand.primary
                              : 'transparent',
                            borderColor: isSelected
                              ? tokens.brand.primary
                              : tokens.border.strong,
                          },
                        ]}
                      >
                        {isSelected && (
                          <Text style={styles.checkMarkGlyph}>✓</Text>
                        )}
                      </View>
                    </Pressable>
                    <BlurhashImage
                      category={item.category || nameStr}
                      fallbackUri={getFallbackImage(
                        nameStr,
                        'product',
                        item.category,
                      )}
                      source={{ uri: resolvedImage }}
                      style={styles.itemImage}
                      resizeMode="cover"
                      onError={() => handleImageError(item.id)}
                    />
                    <View style={styles.itemInfo}>
                      <Text
                        numberOfLines={2}
                        style={[
                          styles.itemTitle,
                          { color: tokens.content.primary },
                        ]}
                      >
                        {nameStr}
                      </Text>
                      {item.variantLabel ? (
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 11.5,
                            fontWeight: '600',
                            color: tokens.content.secondary,
                            marginBottom: 2,
                          }}
                        >
                          {item.variantLabel}
                        </Text>
                      ) : null}
                      <Text
                        style={[
                          styles.itemPrice,
                          { color: tokens.content.brand },
                        ]}
                      >
                        ₹{itemPrice.toFixed(2)}
                      </Text>

                      <View style={styles.stepperRow}>
                        <Pressable
                          onPress={() =>
                            updateQuantity(item.product_id ?? item.id, -1)
                          }
                          style={[
                            styles.stepperBtn,
                            { backgroundColor: tokens.brand.primary },
                          ]}
                        >
                          <SvkIcon name="minus" size={13} color="#FFFFFF" />
                        </Pressable>
                        <Text
                          style={[
                            styles.qtyText,
                            { color: tokens.content.primary },
                          ]}
                        >
                          {item.quantity}
                        </Text>
                        <Pressable
                          onPress={() =>
                            updateQuantity(item.product_id ?? item.id, 1)
                          }
                          style={[
                            styles.stepperBtn,
                            { backgroundColor: tokens.brand.primary },
                          ]}
                        >
                          <SvkIcon name="plus" size={13} color="#FFFFFF" />
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            removeFromApiCart(
                              Number(item.product_id ?? item.id ?? item.cartItemId),
                            )
                          }
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${nameStr} from cart`}
                          style={[
                            styles.removeItemBtn,
                            {
                              backgroundColor: isDark
                                ? 'rgba(239, 68, 68, 0.16)'
                                : 'rgba(239, 68, 68, 0.08)',
                            },
                          ]}
                        >
                          <SvkIcon name="trash" size={13} color="#EF4444" />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                </FadeInSlideView>
              );
            })}

            <FadeInSlideView delay={120}>
              <View
                style={[
                  styles.promoCard,
                  { backgroundColor: glassBg, borderColor: glassBorder },
                ]}
              >
                <View style={styles.promoRow}>
                  <TextInput
                    placeholder="Enter promo code"
                    value={promoCode}
                    onChangeText={setPromoCode}
                    containerStyle={{ flex: 1, marginVertical: 0 }}
                  />
                  <Button
                    title="Apply"
                    onPress={() => handleApplyPromoCode()}
                    variant="primary"
                    size="sm"
                    fullWidth={false}
                    style={{ marginLeft: 8, height: 46, borderRadius: 14, paddingHorizontal: 14 }}
                  />
                </View>
                <View style={styles.promoFooterRow}>
                  <ScalePressable onPress={openCouponsModal}>
                    <View
                      style={[
                        styles.shortPromoBtn,
                        {
                          backgroundColor: tokens.brand.primarySoft,
                          borderColor: tokens.brand.accentBorder,
                        },
                      ]}
                    >
                      <SvkIcon name="tag" size={12} color={tokens.brand.primary} />
                      <Text
                        style={[
                          styles.shortPromoBtnText,
                          { color: tokens.brand.primary },
                        ]}
                      >
                        {appliedCouponCode ? `${appliedCouponCode} ✓` : 'Promo Codes'}
                      </Text>
                    </View>
                  </ScalePressable>
                  {appliedCouponCode ? (
                    <Text
                      style={[
                        styles.appliedHintText,
                        { color: tokens.semantic.success },
                      ]}
                      numberOfLines={1}
                    >
                      Offer active · Tap to switch
                    </Text>
                  ) : (
                    <Text
                      style={[
                        styles.appliedHintText,
                        { color: tokens.content.tertiary },
                      ]}
                      numberOfLines={1}
                    >
                      Tap to view available discounts
                    </Text>
                  )}
                </View>
              </View>
            </FadeInSlideView>

            <FadeInSlideView delay={160}>
              <View
                style={[
                  styles.billCard,
                  { backgroundColor: glassBg, borderColor: glassBorder },
                ]}
              >
                <Text
                  style={[styles.billHeader, { color: tokens.content.primary }]}
                >
                  Order Summary
                </Text>
                <View style={styles.billRow}>
                  <Text
                    style={[
                      styles.billLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Subtotal
                  </Text>
                  <Text
                    style={[
                      styles.billValue,
                      { color: tokens.content.primary },
                    ]}
                  >
                    ₹{subtotal.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.billRow}>
                  <Text
                    style={[
                      styles.billLabel,
                      { color: tokens.content.secondary },
                    ]}
                  >
                    Shipping
                  </Text>
                  <Text
                    style={[
                      styles.billValue,
                      {
                        color:
                          shipping === 0
                            ? tokens.semantic.success
                            : tokens.content.primary,
                      },
                    ]}
                  >
                    {shipping === 0 ? 'FREE' : `₹${shipping.toFixed(2)}`}
                  </Text>
                </View>
                {discountAmount > 0 && (
                  <View style={styles.billRow}>
                    <Text
                      style={[
                        styles.billLabel,
                        { color: tokens.semantic.success },
                      ]}
                    >
                      Promo Discount (
                      {appliedCouponCode || `${appliedDiscount}%`})
                    </Text>
                    <Text
                      style={[
                        styles.billValue,
                        { color: tokens.semantic.success },
                      ]}
                    >
                      -₹{discountAmount.toFixed(2)}
                    </Text>
                  </View>
                )}
                <View
                  style={[
                    styles.divider,
                    { backgroundColor: tokens.border.default },
                  ]}
                />
                <View style={styles.billRow}>
                  <Text
                    style={[
                      styles.totalLabel,
                      { color: tokens.content.primary },
                    ]}
                  >
                    Total Amount
                  </Text>
                  <Text
                    style={[styles.totalValue, { color: tokens.content.brand }]}
                  >
                    ₹{total.toFixed(2)}
                  </Text>
                </View>
              </View>
            </FadeInSlideView>
          </ScrollView>

          <View
            style={[
              styles.stickyFooterWrap,
              { bottom: Math.max(insets.bottom + 74, 84) },
            ]}
          >
            <View
              style={[
                styles.stickyFooter,
                {
                  backgroundColor: glassBg,
                  borderColor: glassBorder,
                  width: shellWidth,
                },
              ]}
            >
              <View>
                <Text
                  style={[
                    styles.footerTotalLabel,
                    { color: tokens.content.tertiary },
                  ]}
                >
                  Total Price
                </Text>
                <Text
                  style={[
                    styles.footerTotalValue,
                    { color: tokens.content.primary },
                  ]}
                >
                  ₹{total.toFixed(2)}
                </Text>
              </View>
              <ScalePressable
                accessibilityLabel="Proceed to Checkout"
                accessibilityRole="button"
                onPress={async () => {
                  if (selectedItems.length === 0) {
                    Toast.show('Select at least 1 item to proceed to Checkout.', {
                      duration: Toast.durations.SHORT,
                    });
                    return;
                  }
                  const access = await authorizeClientFlow('Orders', 'CREATE', {
                    requireAuth: true,
                  });
                  if (!access.allowed) {
                    Toast.show(
                      access.reason || 'Please sign in to checkout.',
                      { duration: Toast.durations.SHORT },
                    );
                    if (access.code === 'AUTH_REQUIRED') {
                      navigation.navigate('Login');
                    }
                    return;
                  }
                  navigation.navigate('PlaceOrder', {
                    cartItems: selectedItems,
                    subtotal,
                    discountAmount,
                    appliedCouponCode,
                    shipping,
                    total,
                  });
                }}
              >
                <LinearGradient
                  colors={['#1E3A8A', '#1E3A8A']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.checkoutGradient}
                >
                  <Text
                    style={[
                      styles.checkoutBtnText,
                      { color: '#FFFFFF' },
                    ]}
                  >
                    Checkout ({selectedItems.length}) →
                  </Text>
                </LinearGradient>
              </ScalePressable>
            </View>
          </View>
        </View>
      )}

      {/* Luxury Perforated Promo Vault Modal */}
      <Modal
        visible={couponsModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setCouponsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCouponsModalVisible(false)}
          />
          <FadeInSlideView
            delay={20}
            direction="up"
            distance={28}
            style={[
              styles.modalSheet,
              {
                backgroundColor: tokens.surface.card,
                borderColor: glassBorder,
                maxWidth: isTablet ? 560 : '100%',
                alignSelf: 'center',
                width: '100%',
                paddingBottom: Math.max(insets.bottom + 16, 22),
              },
            ]}
          >
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: tokens.border.strong },
              ]}
            />
            <View style={styles.modalHeader}>
              <View>
                <Text
                  style={[styles.modalEyebrow, { color: tokens.brand.primary }]}
                >
                  EXCLUSIVE VOUCHERS
                </Text>
                <Text
                  style={[
                    styles.modalTitle,
                    {
                      color: tokens.content.primary,
                      fontSize: fs(isSmallPhone ? 16 : 18),
                    },
                  ]}
                >
                  Available Promo Codes
                </Text>
              </View>
              <Pressable
                onPress={() => setCouponsModalVisible(false)}
                style={[
                  styles.modalCloseBtn,
                  { backgroundColor: tokens.surface.secondary },
                ]}
              >
                <SvkIcon
                  name="close"
                  size={17}
                  color={tokens.content.primary}
                />
              </Pressable>
            </View>

            {loadingCoupons ? (
              <SvkLoader
                variant="section"
                size="md"
                label="Unlocking active member offers..."
                style={{ marginVertical: 28 }}
              />
            ) : availableCoupons.length === 0 ? (
              <Text
                style={[
                  styles.noCouponsText,
                  { color: tokens.content.secondary },
                ]}
              >
                No promo coupons available right now.
              </Text>
            ) : (
              <ScrollView
                style={{ maxHeight: 410 }}
                showsVerticalScrollIndicator={false}
              >
                {availableCoupons.map((coupon: any, idx: number) => {
                  const codeStr = (
                    coupon.code ||
                    coupon.Code ||
                    ''
                  ).toUpperCase();
                  const descStr =
                    coupon.description ||
                    coupon.title ||
                    'Get special discount on your order';
                  const isApplied = appliedCouponCode === codeStr;
                  const typeLower = String(coupon.type || '').toLowerCase();
                  const isFreeShip =
                    typeLower === 'free_shipping' || Boolean(coupon.freeShipping);
                  const stubLabel = isFreeShip
                    ? 'FREE'
                    : coupon.discountPercent
                    ? `${coupon.discountPercent}%`
                    : coupon.discountAmount
                    ? `₹${coupon.discountAmount}`
                    : 'VIP';
                  const stubSub = isFreeShip ? 'SHIP' : 'OFF';
                  const stubColors: [string, string] = isApplied
                    ? ['#15803D', '#0F766E']
                    : idx % 3 === 1
                    ? ['#7E22CE', '#1E3A8A']
                    : ['#1E3A8A', '#0369A1'];

                  return (
                    <FadeInSlideView key={coupon.id || idx} delay={idx * 55}>
                      <ScalePressable
                        onPress={() => {
                          if (isApplied) {
                            setAppliedCouponCode('');
                            setAppliedDiscount(0);
                            setPromoCode('');
                            setAsyncData('applied_coupon', '' as any).catch(
                              () => {},
                            );
                            Toast.show(`Removed ${codeStr}`, {
                              duration: Toast.durations.SHORT,
                            });
                          } else {
                            handleApplyPromoCode(codeStr);
                          }
                        }}
                        scaleTo={0.98}
                      >
                        <View
                          style={[
                            styles.promoTicket,
                            {
                              backgroundColor: isDark
                                ? 'rgba(19, 32, 64, 0.92)'
                                : '#EFF6FF',
                              borderColor: isApplied
                                ? '#15803D'
                                : 'rgba(30, 58, 138, 0.22)',
                            },
                          ]}
                        >
                          <LinearGradient
                            colors={stubColors}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.promoStub}
                          >
                            <Text style={styles.promoStubVal}>{stubLabel}</Text>
                            <Text style={styles.promoStubSub}>{stubSub}</Text>
                          </LinearGradient>

                          {/* Perforated Notch Divider */}
                          <View style={styles.promoSeam}>
                            <View
                              style={[
                                styles.promoNotchTop,
                                { backgroundColor: tokens.surface.card },
                              ]}
                            />
                            <View
                              style={[
                                styles.promoDashedLine,
                                { borderColor: tokens.border.default },
                              ]}
                            />
                            <View
                              style={[
                                styles.promoNotchBot,
                                { backgroundColor: tokens.surface.card },
                              ]}
                            />
                          </View>

                          <View style={styles.promoBody}>
                            <View style={styles.promoTitleRow}>
                              <View
                                style={[
                                  styles.promoCodeChip,
                                  {
                                    backgroundColor: isApplied
                                      ? 'rgba(21, 128, 61, 0.14)'
                                      : 'rgba(30, 58, 138, 0.10)',
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.couponCodeText,
                                    {
                                      color: isApplied
                                        ? tokens.semantic.success
                                        : tokens.brand.primary,
                                    },
                                  ]}
                                >
                                  {codeStr}
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.couponApplyBtn,
                                  {
                                    backgroundColor: isApplied
                                      ? tokens.semantic.success
                                      : tokens.brand.primary,
                                  },
                                ]}
                              >
                                <Text style={styles.couponApplyText}>
                                  {isApplied ? '✓ APPLIED' : 'APPLY'}
                                </Text>
                              </View>
                            </View>
                            <Text
                              numberOfLines={2}
                              style={[
                                styles.couponDescText,
                                { color: tokens.content.secondary },
                              ]}
                            >
                              {descStr}
                            </Text>
                          </View>
                        </View>
                      </ScalePressable>
                    </FadeInSlideView>
                  );
                })}
              </ScrollView>
            )}
          </FadeInSlideView>
        </View>
      </Modal>
    </MovingBackground>
  );
};

export default CartScreen;

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 22,
    borderWidth: 1.2,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  countChip: {
    minWidth: 30,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  loaderBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: SPACING.md,
  },
  cartCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 20,
    borderWidth: 1.2,
    marginBottom: 12,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.1,
    marginBottom: 12,
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectAllText: {
    fontSize: 13,
    fontWeight: '800',
  },
  selectedBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  cardCheckHit: {
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkSquare: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMarkGlyph: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    lineHeight: 14,
  },
  itemImage: {
    width: 78,
    height: 78,
    borderRadius: 14,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    lineHeight: 18,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: '900',
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  stepperBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: 14,
    fontWeight: '800',
    marginHorizontal: 12,
  },
  clearCartBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  clearCartBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#EF4444',
  },
  removeItemBtn: {
    marginLeft: 'auto',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoCard: {
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.2,
    marginBottom: 14,
  },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promoFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 10,
  },
  shortPromoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  shortPromoBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  appliedHintText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'right',
  },
  billCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.2,
    marginBottom: 14,
  },
  billHeader: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 12,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  billLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  billValue: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '900',
  },
  stickyFooterWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  stickyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    borderWidth: 1.2,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 12,
  },
  footerTotalLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  footerTotalValue: {
    fontSize: 19,
    fontWeight: '900',
  },
  checkoutGradient: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 20,
  },
  checkoutBtnText: {
    color: '#050816',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(5, 8, 22, 0.65)',
  },
  modalSheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
    borderTopWidth: 1.2,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 2,
  },
  noCouponsText: {
    fontSize: 13,
    textAlign: 'center',
    marginVertical: 20,
  },
  promoTicket: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1.2,
    marginBottom: 12,
    overflow: 'hidden',
    minHeight: 82,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  promoStub: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  promoStubVal: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  promoStubSub: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 1,
  },
  promoSeam: {
    width: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  promoNotchTop: {
    width: 14,
    height: 7,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    marginTop: -1,
  },
  promoDashedLine: {
    flex: 1,
    width: 1,
    borderLeftWidth: 1.2,
    borderStyle: 'dashed',
    marginVertical: 4,
  },
  promoNotchBot: {
    width: 14,
    height: 7,
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    marginBottom: -1,
  },
  promoBody: {
    flex: 1,
    paddingVertical: 11,
    paddingRight: 12,
    paddingLeft: 4,
    justifyContent: 'center',
  },
  promoTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  promoCodeChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  couponCodeText: {
    fontSize: 12.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  couponDescText: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  couponApplyBtn: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 10,
  },
  couponApplyText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
