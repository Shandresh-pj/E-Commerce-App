import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  AppState,
  AppStateStatus,
  Image,
  Modal,
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Pressable,
  RefreshControl,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { SkeletonState } from '../../../design-system/components/SkeletonState';
import { EmptyState } from '../../../design-system/components/EmptyState';
import { HomeHeroBanner, HomeBannerCampaign } from './HomeHeroBanner';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { AttractiveProductCard } from '../../elements/AttractiveProductCard';
import ApiProductDetailModal, {
  ApiProductDetail,
} from '../../elements/ApiProductDetailModal';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  fetchAllProducts,
  fetchCategories,
  addToApiCart,
  fetchApiCart,
  removeFromApiCart,
} from '../../../shared/services/main-service';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { SPACING } from '../../../design-system/tokens/spacing';
import { buildImageUrl } from '../../../shared/utils/imageHelper';
import { getAsyncData } from '../../../shared/utils/storage';
import {
  checkLocationAndPushStatus,
  enableLocationAccess,
  getLocationChoice,
  LocationAndPushStatus,
  LocationChoice,
  openLocationDeviceSettings,
  stripCoordinateText,
} from '../../../shared/utils/locationService';
import Toast from 'react-native-root-toast';

export const HomeScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const {
    width,
    gridColumns,
    contentPadding,
    maxContentWidth,
    formMaxWidth,
    isSmallPhone,
    isTablet,
    fs,
  } = useResponsive();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] =
    useState<ApiProductDetail | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);

  const loadCart = useCallback(async () => {
    try {
      const raw = await fetchApiCart();
      if (raw) {
        const mapped = raw.map((rawItem: any) => {
          const product = rawItem.product ?? rawItem.Product ?? rawItem;
          return {
            id: Number(
              product.id ??
                product.Id ??
                rawItem.product_id ??
                rawItem.ProductId ??
                rawItem.id,
            ),
            quantity: Number(rawItem.quantity ?? rawItem.Quantity ?? 1),
          };
        });
        setCartItems(mapped);
      }
    } catch {}
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const prodRes: any = await fetchAllProducts();
      const list = Array.isArray(prodRes)
        ? prodRes
        : prodRes?.items || prodRes?.data || [];
      setProducts(list);

      const catRes: any = await fetchCategories();
      const catList = Array.isArray(catRes) ? catRes : catRes?.data || [];
      setCategories(catList);
      await loadCart();
    } catch {
      if (__DEV__) {
        console.warn('Error loading home API data');
      }
    } finally {
      setLoading(false);
    }
  }, [loadCart]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleProductPress = (prod: any) => {
    const rawImg = prod.image || prod.imageUrl || prod.ImagePath || '';
    const nameStr = prod.name || prod.title || 'Product Detail';
    const formattedDetail: any = {
      id: Number(prod.id || prod._id || 1),
      name: nameStr,
      price: parseFloat(prod.price) || 0,
      regular_price:
        parseFloat(
          prod.originalPrice || prod.compare_at_price || prod.mrp || prod.price,
        ) || 0,
      description:
        prod.description || 'Authentic product with official SVK warranty.',
      image: buildImageUrl(rawImg, nameStr),
      images:
        Array.isArray(prod.images) && prod.images.length > 0
          ? prod.images.map((im: any) =>
              buildImageUrl(
                typeof im === 'string' ? im : im?.url || im?.ImagePath,
                nameStr,
              ),
            )
          : [buildImageUrl(rawImg, nameStr)],
      barcode: prod.barcode || 'SVK-PROD-001',
      category: prod.category || prod.category_name || 'General',
      product_type: prod.product_type || 'simple',
      stock_in_hand: prod.stock_in_hand ?? 50,
      status: 'active',
      variants: prod.variants || [],
    };
    setSelectedProduct(formattedDetail);
    setModalVisible(true);
  };

  const handleAddToCart = async (prodId: number, productObj?: any) => {
    await addToApiCart(prodId, 1, productObj);
    Toast.show('Item added to Cart', { duration: Toast.durations.SHORT });
    await loadCart();
  };

  const handleQuantityIncrease = async (prodId: number) => {
    await addToApiCart(prodId, 1, selectedProduct);
    await loadCart();
  };

  const handleQuantityDecrease = async (prodId: number) => {
    const existing = cartItems.find(c => Number(c.id) === Number(prodId));
    if (existing) {
      if (existing.quantity <= 1) {
        await removeFromApiCart(prodId);
      } else {
        await addToApiCart(prodId, -1, selectedProduct);
      }
      await loadCart();
    }
  };

  const currentSelectedQty = selectedProduct
    ? cartItems.find(c => Number(c.id) === Number(selectedProduct.id))
        ?.quantity ?? 0
    : 0;

  const heroCampaigns: HomeBannerCampaign[] = [
    {
      id: 'atelier-edit',
      tabLabel: 'Featured',
      badge: 'SVK E-COM · CURATED EDIT',
      title: 'Timeless Essentials, Wrapped in Care',
      subtitle:
        'Handpicked originals from certified partners with official SVK warranty.',
      highlightLabel: 'Authenticity Certified',
      highlightValue: 'UP TO 30% OFF',
      cta: 'Explore Collection',
      icon: 'sparkles',
      route: 'Categories',
      accentGradient: [BRAND_COLORS.primary, BRAND_COLORS.auroraViolet],
      bannerUrl:
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'rose-gold-perks',
      tabLabel: 'Privileges',
      badge: 'ROSE & GOLD PRIVILEGES',
      title: 'Signature Gifts, Memorable Moments',
      subtitle: 'Unlock boutique member offers and seasonal champagne rewards.',
      highlightLabel: 'VIP Wallet Bonus',
      highlightValue: 'EARN 2X PTS',
      cta: 'Claim Perks',
      icon: 'crown',
      route: 'Coupons',
      accentGradient: [BRAND_COLORS.gold, BRAND_COLORS.roseDeep],
      bannerUrl:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'express-magic',
      tabLabel: 'Express',
      badge: 'EXPRESS CONCIERGE CARE',
      title: 'Arriving Warm & Right on Time',
      subtitle:
        'Live GPS milestone updates & instant push alerts right to your doorstep.',
      highlightLabel: 'Live GPS + Push',
      highlightValue: '10-MIN ETA',
      cta: 'Track Orders',
      icon: 'navigationRider',
      route: 'MyOrders',
      accentGradient: [BRAND_COLORS.auroraCyanDeep, BRAND_COLORS.primary],
      bannerUrl:
        'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=800&auto=format&fit=crop&q=80',
    },
    {
      id: 'curated-favorites',
      tabLabel: 'Favorites',
      badge: 'YOUR HEART EDITION',
      title: 'Treasures Saved Just For You',
      subtitle:
        'Keep every coveted pick organized and ready with instant checkout.',
      highlightLabel: 'Curated For You',
      highlightValue: 'PRIORITY ACCESS',
      cta: 'View Wishlist',
      icon: 'heartFilled',
      route: 'WishList',
      accentGradient: [BRAND_COLORS.roseDeep, BRAND_COLORS.auroraViolet],
      bannerUrl:
        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80',
    },
  ];

  const [deliveryLocation, setDeliveryLocation] = useState<string>(
    'Select Delivery Location',
  );
  const [locationChoice, setLocationChoice] = useState<LocationChoice>('unset');
  const [locationPushStatus, setLocationPushStatus] =
    useState<LocationAndPushStatus>({
      locationPermissionGranted: false,
      gpsEnabled: false,
      pushEnabled: false,
      readyForHome: false,
    });
  const [locationPopupVisible, setLocationPopupVisible] = useState(false);
  const [locationPopupError, setLocationPopupError] = useState('');
  const [processingLocationAction, setProcessingLocationAction] =
    useState(false);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadDeliveryAddress = useCallback(
    async (choiceOverride?: LocationChoice) => {
      try {
        const effectiveChoice = choiceOverride ?? (await getLocationChoice());
        if (effectiveChoice === 'denied') {
          if (isMountedRef.current) {
            setDeliveryLocation('Select Delivery Location');
          }
          return;
        }

        const stored = await getAsyncData('selected_delivery_address');
        if (!isMountedRef.current) return;

        if (stored && !stored.locationDisabled) {
          if (stored.isCurrentLocation) {
            const cleanLine1 = stripCoordinateText(stored.line1);
            const cleanCity = stripCoordinateText(stored.city);
            const cleanFull = stripCoordinateText(stored.fullAddress);
            const locStr =
              cleanCity && cleanLine1 && cleanCity !== cleanLine1
                ? `${cleanLine1.split(',')[0]}, ${cleanCity}`
                : cleanCity ||
                  cleanFull ||
                  cleanLine1 ||
                  'Current Delivery Area';
            setDeliveryLocation(locStr);
          } else if (stored.city || stored.line1) {
            const cleanCity = stripCoordinateText(stored.city);
            const cleanLine1 = stripCoordinateText(stored.line1);
            setDeliveryLocation(
              cleanCity || cleanLine1
                ? `${stored.label || 'Saved'}: ${cleanCity || cleanLine1}`
                : 'Saved Delivery Address',
            );
          } else if (stripCoordinateText(stored.fullAddress)) {
            setDeliveryLocation(stripCoordinateText(stored.fullAddress)!);
          } else if (effectiveChoice === 'allowed') {
            setDeliveryLocation('Current Delivery Area');
          }
        } else if (effectiveChoice === 'allowed') {
          setDeliveryLocation('Current Delivery Area');
        }
      } catch {
        if (__DEV__) {
          console.warn('Error loading delivery location in Home');
        }
      }
    },
    [],
  );

  const refreshLocationAndPush = useCallback(async () => {
    try {
      const [choice, status] = await Promise.all([
        getLocationChoice(),
        checkLocationAndPushStatus(),
      ]);
      if (!isMountedRef.current) return;

      setLocationChoice(choice);
      setLocationPushStatus(status);
      await loadDeliveryAddress(choice);

      if (!isMountedRef.current) return;

      const isReady = status.locationPermissionGranted && status.gpsEnabled;
      if (!isReady) {
        setLocationPopupVisible(true);
      } else {
        setLocationPopupVisible(false);
        setLocationPopupError('');
      }
    } catch {
      if (isMountedRef.current) {
        setLocationPopupVisible(true);
      }
    }
  }, [loadDeliveryAddress]);

  const handleAllowLocation = async () => {
    setProcessingLocationAction(true);
    setLocationPopupError('');
    try {
      const res = await enableLocationAccess();
      const nextStatus = await checkLocationAndPushStatus();
      if (!isMountedRef.current) return;

      setLocationPushStatus(nextStatus);
      if (
        res.enabled &&
        nextStatus.locationPermissionGranted &&
        nextStatus.gpsEnabled
      ) {
        setLocationChoice('allowed');
        await loadDeliveryAddress('allowed');
        setLocationPopupVisible(false);
        Toast.show('Location access verified', {
          duration: Toast.durations.SHORT,
        });
      } else {
        setLocationPopupVisible(true);
        setLocationPopupError(
          res.error ||
            'Location permission and active GPS are required for SVK E-COM Home.',
        );
      }
    } catch {
      if (isMountedRef.current) {
        setLocationPopupVisible(true);
        setLocationPopupError(
          'Unable to enable location right now. Please allow permission in Settings.',
        );
      }
    } finally {
      if (isMountedRef.current) {
        setProcessingLocationAction(false);
      }
    }
  };

  useEffect(() => {
    refreshLocationAndPush();
  }, [refreshLocationAndPush]);

  useFocusEffect(
    useCallback(() => {
      refreshLocationAndPush();
    }, [refreshLocationAndPush]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          refreshLocationAndPush();
        }
      },
    );
    return () => {
      sub.remove();
    };
  }, [refreshLocationAndPush]);

  const isLocationEnabledActive =
    locationChoice === 'allowed' &&
    locationPushStatus.locationPermissionGranted &&
    locationPushStatus.gpsEnabled;

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;

  return (
    <MovingBackground style={{ flex: 1 }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: contentPadding,
            paddingTop: Math.max(insets.top + 8, 16),
            paddingBottom: insets.bottom + 115,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '100%',
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={tokens.brand.primary}
            colors={[tokens.brand.primary, tokens.brand.gold]}
          />
        }
      >
        {/* Floating Glass Header */}
        <FadeInSlideView delay={40}>
          <View
            style={[
              styles.headerRow,
              {
                backgroundColor: glassBg,
                borderColor: glassBorder,
                shadowColor: BRAND_COLORS.primaryDeep,
              },
            ]}
          >
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.avatarCircle,
                  { borderColor: tokens.brand.gold },
                ]}
              >
                <Image
                  source={require('../../../../assets/logo.png')}
                  style={styles.avatarLogoImg}
                  resizeMode="cover"
                  accessibilityLabel="SVK Home Logo"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.greeting, { color: tokens.content.secondary }]}
                >
                  Curated for your day
                </Text>
                <Pressable
                  onPress={() => {
                    if (isLocationEnabledActive) {
                      navigation.navigate('Addresses');
                    } else {
                      setLocationPopupVisible(true);
                    }
                  }}
                  style={styles.locationRow}
                  accessibilityRole="button"
                  accessibilityLabel="Header Delivery Location Button"
                >
                  <SvkIcon
                    name="mapPin"
                    size={13}
                    color={
                      isLocationEnabledActive
                        ? tokens.semantic.success
                        : tokens.brand.primary
                    }
                  />
                  <Text
                    style={[
                      styles.locationText,
                      {
                        color: tokens.content.primary,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {deliveryLocation}
                  </Text>
                  <SvkIcon
                    name="chevronDown"
                    size={12}
                    color={tokens.content.tertiary}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.headerRightActions}>
              <ThemeTogglePill compact />
              <Pressable
                onPress={() => navigation.navigate('Notifications')}
                style={[
                  styles.iconBtn,
                  { backgroundColor: tokens.surface.muted },
                ]}
              >
                <SvkIcon name="bell" size={18} color={tokens.content.primary} />
                <View
                  style={[
                    styles.notificationDot,
                    { backgroundColor: BRAND_COLORS.rose },
                  ]}
                />
              </Pressable>
            </View>
          </View>
        </FadeInSlideView>

        {/* Floating Search Bar */}
        <FadeInSlideView delay={90}>
          <ScalePressable
            onPress={() => navigation.navigate('Search')}
            scaleTo={0.985}
          >
            <View
              style={[
                styles.searchBar,
                {
                  backgroundColor: glassBg,
                  borderColor: glassBorder,
                  shadowColor: BRAND_COLORS.primaryDeep,
                },
              ]}
            >
              <SvkIcon name="search" size={18} color={tokens.brand.primary} />
              <Text
                style={[
                  styles.searchPlaceholder,
                  { color: tokens.content.tertiary },
                ]}
              >
                Search curated essentials, deals...
              </Text>
              <LinearGradient
                colors={tokens.gradients.primary}
                style={styles.filterBtn}
              >
                <SvkIcon
                  name="filter"
                  size={15}
                  color={tokens.brand.onPrimary}
                />
              </LinearGradient>
            </View>
          </ScalePressable>
        </FadeInSlideView>

        {/* Modern Responsive Multi-Slide Hero Showcase */}
        <FadeInSlideView delay={140}>
          <HomeHeroBanner
            campaigns={heroCampaigns}
            onNavigate={route => navigation.navigate(route)}
          />
        </FadeInSlideView>

        {/* Categories Rail */}
        {loading ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoriesRail}
          >
            {[1, 2, 3, 4, 5].map(n => (
              <View
                key={n}
                style={{ marginRight: SPACING.xs, marginVertical: 4 }}
              >
                <SkeletonState width={110} height={38} radius="xl" />
              </View>
            ))}
          </ScrollView>
        ) : categories.length > 0 ? (
          <FadeInSlideView delay={190}>
            <View style={styles.sectionHeader}>
              <Text
                style={[styles.sectionTitle, { color: tokens.content.primary }]}
              >
                Explore Categories
              </Text>
              <Pressable onPress={() => navigation.navigate('Categories')}>
                <Text
                  style={[styles.seeAllText, { color: tokens.content.brand }]}
                >
                  See All →
                </Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoriesRail}
            >
              {categories.map((cat: any, idx: number) => {
                const isActive = activeCategory === cat.id;
                return (
                  <ScalePressable
                    key={cat.id || cat._id || idx}
                    onPress={() => {
                      setActiveCategory(cat.id);
                      navigation.navigate('Categories', {
                        categoryId: cat.id,
                        categoryName: cat.name || cat.CategoryName,
                      });
                    }}
                  >
                    <View
                      style={[
                        styles.categoryChip,
                        {
                          backgroundColor: isActive
                            ? tokens.brand.primary
                            : glassBg,
                          borderColor: isActive
                            ? tokens.brand.gold
                            : glassBorder,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.categoryIconCircle,
                          {
                            backgroundColor: isActive
                              ? 'rgba(255,255,255,0.22)'
                              : tokens.brand.primarySoft,
                          },
                        ]}
                      >
                        <SvkIcon
                          name="categories"
                          size={14}
                          color={
                            isActive
                              ? tokens.brand.onPrimary
                              : tokens.brand.primary
                          }
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryText,
                          {
                            color: isActive
                              ? tokens.brand.onPrimary
                              : tokens.content.primary,
                          },
                        ]}
                      >
                        {cat.name ||
                          cat.CategoryName ||
                          cat.title ||
                          'Category'}
                      </Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </ScrollView>
          </FadeInSlideView>
        ) : null}

        {/* Flash Deals */}
        <FadeInSlideView delay={230}>
          <View style={styles.sectionHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text
                style={[styles.sectionTitle, { color: tokens.content.primary }]}
              >
                Curated Spotlight
              </Text>
              <View
                style={[
                  styles.timerBadge,
                  {
                    backgroundColor: tokens.brand.goldSoft,
                    borderColor: tokens.border.gold,
                  },
                ]}
              >
                <PulseAuraDot size={6} color={tokens.brand.rose} />
                <Text
                  style={[
                    styles.timerBadgeText,
                    { color: tokens.content.gold },
                  ]}
                >
                  LIVE OFFERS
                </Text>
              </View>
            </View>
          </View>

          {loading ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ paddingVertical: 8 }}
            >
              {[1, 2, 3, 4].map(n => (
                <View key={n} style={{ width: 168, marginRight: 10 }}>
                  <SkeletonState width={168} height={206} radius="lg" />
                </View>
              ))}
            </ScrollView>
          ) : products.length > 0 ? (
            <FlatList
              data={products.slice(0, 8)}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => String(item.id || item._id)}
              renderItem={({ item }) => (
                <AttractiveProductCard
                  id={item.id}
                  title={item.name || item.title || 'Product'}
                  price={parseFloat(item.price) || 0}
                  originalPrice={parseFloat(
                    item.compare_at_price || item.mrp || item.originalPrice,
                  )}
                  discount={item.discount ? String(item.discount) : undefined}
                  imageUrl={item.image || item.imageUrl || item.ImagePath}
                  category={item.category || item.category_name}
                  onPress={() => handleProductPress(item)}
                  onAddToCart={() => handleAddToCart(Number(item.id))}
                  style={{ width: isTablet ? 190 : 168 }}
                />
              )}
            />
          ) : (
            <EmptyState
              title="No Spotlight Items Yet"
              subtitle="Check back shortly for curated live offers."
            />
          )}
        </FadeInSlideView>

        {/* Recommended Products Grid */}
        <FadeInSlideView delay={270}>
          <View style={[styles.sectionHeader, { marginTop: SPACING.lg }]}>
            <Text
              style={[styles.sectionTitle, { color: tokens.content.primary }]}
            >
              Recommended For You
            </Text>
          </View>

          {loading ? (
            <View style={styles.gridContainer}>
              {[1, 2, 3, 4].map(n => (
                <View
                  key={n}
                  style={{ width: `${100 / gridColumns}%`, padding: 4 }}
                >
                  <SkeletonState width="100%" height={206} radius="lg" />
                </View>
              ))}
            </View>
          ) : products.length > 0 ? (
            <View style={styles.gridContainer}>
              {products.map(item => (
                <View
                  key={String(item.id || item._id)}
                  style={{ width: `${100 / gridColumns}%` }}
                >
                  <AttractiveProductCard
                    id={item.id}
                    title={item.name || item.title || 'Product'}
                    price={parseFloat(item.price) || 0}
                    originalPrice={parseFloat(
                      item.compare_at_price || item.mrp || item.originalPrice,
                    )}
                    discount={item.discount ? String(item.discount) : undefined}
                    imageUrl={item.image || item.imageUrl || item.ImagePath}
                    category={item.category || item.category_name}
                    onPress={() => handleProductPress(item)}
                    onAddToCart={() => handleAddToCart(Number(item.id))}
                  />
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              title="Catalog Empty"
              subtitle="Pull down to refresh live product catalog from server."
            />
          )}
        </FadeInSlideView>
      </ScrollView>

      {selectedProduct && (
        <ApiProductDetailModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          productDetail={selectedProduct}
          loading={false}
          qty={currentSelectedQty}
          onAdd={() => handleAddToCart(selectedProduct.id, selectedProduct)}
          onIncrease={() => handleQuantityIncrease(selectedProduct.id)}
          onDecrease={() => handleQuantityDecrease(selectedProduct.id)}
          onViewCart={() => {
            setModalVisible(false);
            navigation.navigate('Cart');
          }}
        />
      )}

      {/* Mandatory Home Location Permission Gate */}
      <Modal
        visible={locationPopupVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {}}
      >
        <View
          style={[
            styles.locPopupBackdrop,
            { backgroundColor: tokens.surface.backdrop },
          ]}
        >
          <View
            style={[
              styles.locPopupCard,
              {
                maxWidth: Math.min(width - contentPadding * 2, formMaxWidth),
                padding: isSmallPhone ? 18 : 24,
                backgroundColor: tokens.surface.card,
                borderColor: tokens.border.gold,
              },
            ]}
            accessibilityLabel="Home Location Permission Modal"
          >
            <LinearGradient
              colors={tokens.gradients.accent}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.locPopupIconWrap}
            >
              <SvkIcon
                name="mapPin"
                size={26}
                color={tokens.brand.accentContrast}
              />
            </LinearGradient>

            <View
              style={[
                styles.locPopupReqChip,
                {
                  backgroundColor: tokens.brand.goldSoft,
                  borderColor: tokens.border.gold,
                },
              ]}
            >
              <Text
                style={[styles.locPopupReqText, { color: tokens.content.gold }]}
              >
                REQUIRED FOR HOME
              </Text>
            </View>

            <Text
              style={[
                styles.locPopupTitle,
                {
                  color: tokens.content.primary,
                  fontSize: fs(isSmallPhone ? 18 : 20),
                },
              ]}
            >
              Location Permission Required
            </Text>
            <Text
              style={[
                styles.locPopupSub,
                {
                  color: tokens.content.secondary,
                  fontSize: fs(isSmallPhone ? 12.5 : 13.5),
                },
              ]}
            >
              Location permission and active GPS are required to browse curated
              products, local availability, and delivery ETAs on SVK E-COM Home.
            </Text>

            {locationPopupError ? (
              <View
                style={[
                  styles.locPopupErrorBox,
                  {
                    backgroundColor: tokens.semantic.warningSoft,
                    borderColor: tokens.semantic.warning,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.locPopupErrorText,
                    { color: tokens.content.primary },
                  ]}
                >
                  {locationPopupError}
                </Text>
              </View>
            ) : null}

            <View style={styles.locPopupActionsCol}>
              <TouchableOpacity
                onPress={handleAllowLocation}
                disabled={processingLocationAction}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Allow Location Access"
                style={[
                  styles.locAllowBtn,
                  { backgroundColor: tokens.brand.accent },
                ]}
              >
                {processingLocationAction ? (
                  <SvkLoader
                    variant="inline"
                    size="sm"
                    color={tokens.brand.accentContrast}
                  />
                ) : (
                  <Text
                    style={[
                      styles.locAllowText,
                      { color: tokens.brand.accentContrast },
                    ]}
                  >
                    Allow Location Access
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => openLocationDeviceSettings()}
                disabled={processingLocationAction}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Open Location Settings"
                style={[
                  styles.locSettingsBtn,
                  {
                    backgroundColor: tokens.surface.secondary,
                    borderColor: tokens.border.default,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.locSettingsText,
                    { color: tokens.content.primary },
                  ]}
                >
                  Open Device Location Settings
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </MovingBackground>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  scrollContent: {},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1.2,
    marginBottom: SPACING.md,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1.5,
    backgroundColor: '#040814',
  },
  avatarLogoImg: {
    width: '100%',
    height: '100%',
  },
  greeting: {
    fontSize: 11,
    fontWeight: '600',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  locationText: {
    fontSize: 12.5,
    fontWeight: '800',
    marginHorizontal: 4,
    flex: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 6,
    height: 50,
    borderRadius: 25,
    borderWidth: 1.2,
    marginBottom: SPACING.md,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  searchPlaceholder: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    fontWeight: '500',
  },
  filterBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  seeAllText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    marginLeft: 8,
  },
  timerBadgeText: {
    fontSize: 10,
    fontWeight: '900',
  },
  categoriesRail: {
    marginBottom: SPACING.md,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.2,
    marginRight: 8,
    elevation: 2,
  },
  categoryIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '800',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -SPACING.xs,
  },
  locPopupBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  locPopupCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 26,
    borderWidth: 1.4,
    padding: 22,
    alignItems: 'center',
    elevation: 14,
  },
  locPopupIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  locPopupReqChip: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  locPopupReqText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  locPopupTitle: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  locPopupSub: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 16,
  },
  locPopupErrorBox: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    marginBottom: 14,
  },
  locPopupErrorText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  locPopupActionsCol: {
    width: '100%',
    gap: 10,
  },
  locAllowBtn: {
    width: '100%',
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locAllowText: {
    fontSize: 14.5,
    fontWeight: '900',
  },
  locSettingsBtn: {
    width: '100%',
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locSettingsText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
