import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  Pressable,
  Modal,
  TouchableOpacity,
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
  extractImageGallery,
  fetchApiCart,
  addToApiCart,
  removeFromApiCart,
  fetchAllCoupons,
  validateCouponCode,
  calculateCouponDiscount,
  subscribeCartUpdates,
} from '../../../shared/services/main-service';
import { getAsyncData } from '../../../shared/utils/storage';
import { SPACING } from '../../../design-system/tokens/spacing';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import Toast from 'react-native-root-toast';

export const CartScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const { width, maxContentWidth, contentPadding } = useResponsive();
  const shellWidth = Math.min(width - contentPadding * 2, maxContentWidth);

  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState('');
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [imageErrorMap, setImageErrorMap] = useState<
    Record<number | string, boolean>
  >({});

  const [couponsModalVisible, setCouponsModalVisible] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);

  const loadCartData = useCallback(async () => {
    try {
      const cached = await getAsyncData('cart');
      if (Array.isArray(cached) && cached.length > 0) {
        setCartItems(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }
      const items = await fetchApiCart();
      if (Array.isArray(items) && (items.length > 0 || !Array.isArray(cached))) {
        setCartItems(items);
      } else if (Array.isArray(items) && items.length === 0) {
        setCartItems([]);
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
    if (delta < 0) {
      const existing = cartItems.find(
        item => Number(item.id ?? item.product_id) === prodId,
      );
      if (existing && existing.quantity <= 1) {
        await removeFromApiCart(existing.cartItemId ?? prodId, prodId);
      } else {
        await addToApiCart(prodId, -1);
      }
    } else {
      await addToApiCart(prodId, 1);
    }
    await loadCartData();
  };

  const handleImageError = (id: number | string) => {
    setImageErrorMap(prev => ({ ...prev, [id]: true }));
  };

  const subtotal = cartItems.reduce(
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
    const targetCode = (codeToApply || promoCode).trim();
    if (!targetCode) {
      Toast.show('Please enter a valid promo code', {
        duration: Toast.durations.SHORT,
      });
      return;
    }

    const validation = await validateCouponCode(targetCode);
    if (validation?.valid) {
      const disc = await calculateCouponDiscount(targetCode, subtotal);
      const percent = subtotal > 0 ? (disc / subtotal) * 100 : 20;
      setAppliedDiscount(percent);
      setAppliedCouponCode(targetCode.toUpperCase());
      setPromoCode(targetCode.toUpperCase());
      setCouponsModalVisible(false);
      Toast.show(`Coupon ${targetCode.toUpperCase()} Applied!`, {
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
          style={[styles.countChip, { backgroundColor: tokens.brand.goldSoft }]}
        >
          <Text style={[styles.countChipText, { color: tokens.content.gold }]}>
            {cartItems.length}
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
            {cartItems.map((item, idx) => {
              const nameStr = item.title || item.name || 'Product';
              const isErr = imageErrorMap[item.id];
              const resolvedImage = isErr
                ? getFallbackImage(nameStr, 'product', item.category)
                : extractImageGallery(item, 'product')[0] ||
                  buildImageUrl(
                    item.image || (Array.isArray(item.images) ? item.images[0] : ''),
                    nameStr,
                    'product',
                    item.category,
                  );
              const itemPrice = parseFloat(String(item.price ?? '0')) || 0;

              return (
                <FadeInSlideView key={item.id ?? idx} delay={idx * 45}>
                  <View
                    style={[
                      styles.cartCard,
                      { backgroundColor: glassBg, borderColor: glassBorder },
                    ]}
                  >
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
                          onPress={() => updateQuantity(item.id, -1)}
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
                          onPress={() => updateQuantity(item.id, 1)}
                          style={[
                            styles.stepperBtn,
                            { backgroundColor: tokens.brand.primary },
                          ]}
                        >
                          <SvkIcon name="plus" size={13} color="#FFFFFF" />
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
                    placeholder="Apply Promo Code (e.g. SVK20)"
                    value={promoCode}
                    onChangeText={setPromoCode}
                    containerStyle={{ flex: 1, marginVertical: 0 }}
                  />
                  <Button
                    title="Apply"
                    onPress={() => handleApplyPromoCode()}
                    variant="gold"
                    size="sm"
                    fullWidth={false}
                    style={{ marginLeft: 8, height: 48, borderRadius: 16 }}
                  />
                </View>
                <TouchableOpacity
                  onPress={openCouponsModal}
                  style={styles.viewCouponsBtn}
                  activeOpacity={0.75}
                >
                  <SvkIcon name="tag" size={13} color={tokens.content.gold} />
                  <Text
                    style={[
                      styles.viewCouponsText,
                      { color: tokens.content.gold },
                    ]}
                  >
                    View Available Promo Codes
                  </Text>
                </TouchableOpacity>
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
                onPress={() =>
                  navigation.navigate('PlaceOrder', {
                    appliedCouponCode,
                    discountPercent: appliedDiscount,
                    discountAmount,
                  })
                }
              >
                <LinearGradient
                  colors={tokens.gradients.gold}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.checkoutGradient}
                >
                  <Text
                    style={[
                      styles.checkoutBtnText,
                      { color: tokens.brand.onGold },
                    ]}
                  >
                    Checkout →
                  </Text>
                </LinearGradient>
              </ScalePressable>
            </View>
          </View>
        </View>
      )}

      {/* Coupons Modal */}
      <Modal
        visible={couponsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCouponsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setCouponsModalVisible(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: tokens.surface.card,
                borderColor: glassBorder,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text
                style={[styles.modalTitle, { color: tokens.content.primary }]}
              >
                Available Promo Codes
              </Text>
              <Pressable
                onPress={() => setCouponsModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <SvkIcon
                  name="close"
                  size={18}
                  color={tokens.content.primary}
                />
              </Pressable>
            </View>

            {loadingCoupons ? (
              <SvkLoader
                variant="section"
                size="md"
                label="Fetching available offers..."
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
              <ScrollView style={{ maxHeight: 380 }}>
                {availableCoupons.map((coupon: any, idx: number) => {
                  const codeStr = (
                    coupon.code ||
                    coupon.Code ||
                    'SVK20'
                  ).toUpperCase();
                  const descStr =
                    coupon.description ||
                    coupon.title ||
                    'Get special discount on your order';
                  return (
                    <View
                      key={coupon.id || idx}
                      style={[
                        styles.couponCard,
                        { backgroundColor: tokens.surface.secondary },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.couponCodeText,
                            { color: tokens.content.gold },
                          ]}
                        >
                          {codeStr}
                        </Text>
                        <Text
                          style={[
                            styles.couponDescText,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          {descStr}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleApplyPromoCode(codeStr)}
                        style={[
                          styles.couponApplyBtn,
                          { backgroundColor: tokens.brand.primary },
                        ]}
                      >
                        <Text style={styles.couponApplyText}>APPLY</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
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
  viewCouponsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  viewCouponsText: {
    fontSize: 12.5,
    fontWeight: '800',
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
    padding: 6,
  },
  noCouponsText: {
    fontSize: 13,
    textAlign: 'center',
    marginVertical: 20,
  },
  couponCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
  },
  couponCodeText: {
    fontSize: 14,
    fontWeight: '900',
  },
  couponDescText: {
    fontSize: 11.5,
    marginTop: 2,
  },
  couponApplyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
  },
  couponApplyText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
});
