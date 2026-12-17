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
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import {
  CategoryCardSkeleton,
  ProductCardSkeleton,
} from '../../../design-system/components/SkeletonState';
import { EmptyState } from '../../../design-system/components/EmptyState';
import { HomeHeroBanner, HomeBannerCampaign } from './HomeHeroBanner';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import { AttractiveProductCard } from '../../elements/AttractiveProductCard';
import ApiProductDetailModal, {
  ApiProductDetail,
} from '../../elements/ApiProductDetailModal';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  addToApiCart,
  extractImageGallery,
  extractRawImage,
  fetchAllProducts,
  fetchApiCart,
  fetchCategories,
  fetchMyWishlist,
  fetchProductDetail,
  normalizeProductItem,
  removeFromApiCart,
  subscribeCartUpdates,
  subscribeWishlistUpdates,
} from '../../../shared/services/main-service';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { SPACING } from '../../../design-system/tokens/spacing';
import {
  buildImageGallery,
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import {
  checkLocationAndPushStatus,
  enableLocationAccess,
  getLocationChoice,
  LocationAndPushStatus,
  LocationChoice,
  openAppropriateLocationSettings,
  refreshCurrentPlaceInBackground,
  seedCurrentAreaFallbackIfNeeded,
  setLocationChoice as persistLocationChoice,
  stripCoordinateText,
  subscribeLocationUpdates,
} from '../../../shared/utils/locationService';
import Toast from 'react-native-root-toast';

export const HomeScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const {
    width,
    contentPadding,
    maxContentWidth,
    formMaxWidth,
    isSmallPhone,
    isTablet,
    isLargeTablet,
    gridColumns,
    cellWidth,
    fs,
    rs,
  } = useResponsive();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [selectedProduct, setSelectedProduct] =
    useState<ApiProductDetail | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [showcaseFilter, setShowcaseFilter] = useState<string>('All');
  const [recentAddedBanner, setRecentAddedBanner] = useState<string | null>(
    null,
  );

  const productsRef = useRef<any[]>([]);
  const categoriesRef = useRef<any[]>([]);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const addedBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);

  const mapRawCartItems = useCallback((raw: any[]) => {
    return raw.map((rawItem: any) => {
      const product = rawItem.product ?? rawItem.Product ?? rawItem;
      const prodId = Number(
        product.id ??
          product.Id ??
          rawItem.product_id ??
          rawItem.ProductId ??
          rawItem.id,
      );
      return {
        cartItemId:
          rawItem.cartItemId ??
          (rawItem.product || rawItem.Product ? rawItem.id ?? rawItem.Id : undefined),
        id: prodId,
        price: parseFloat(product.price ?? rawItem.price ?? '0') || 0,
        quantity: Number(rawItem.quantity ?? rawItem.Quantity ?? 1),
      };
    });
  }, []);

  const loadCart = useCallback(async () => {
    try {
      const raw = await fetchApiCart();
      if (raw && isMountedRef.current) {
        setCartItems(mapRawCartItems(raw));
      }
    } catch {}
  }, [mapRawCartItems]);

  const loadWishlist = useCallback(async () => {
    try {
      const list = await fetchMyWishlist?.();
      if (Array.isArray(list) && isMountedRef.current) {
        const ids = list
          .map((item: any) => {
            const p = item.product ?? item.Product ?? item;
            return Number(p.id ?? p.Id ?? item.product_id ?? item.ProductId ?? item.id);
          })
          .filter((n: number) => Number.isFinite(n) && n > 0);
        setWishlistIds(new Set(ids));
      }
    } catch {}
  }, []);

  const loadData = useCallback(async () => {
    try {
      if (productsRef.current.length === 0) {
        setLoading(true);
      }

      let hasCachedItems = productsRef.current.length > 0;
      try {
        const [cachedProds, cachedCats] = await Promise.all([
          getAsyncData('cached_home_products'),
          getAsyncData('cached_home_categories'),
        ]);
        if (
          isMountedRef.current &&
          Array.isArray(cachedProds) &&
          cachedProds.length > 0
        ) {
          const normalizedCached = cachedProds.map((p: any) =>
            typeof normalizeProductItem === 'function' ? normalizeProductItem(p) : p,
          );
          hasCachedItems = true;
          productsRef.current = normalizedCached;
          setProducts(normalizedCached);
          setLoading(false);
        }
        if (
          isMountedRef.current &&
          Array.isArray(cachedCats) &&
          cachedCats.length > 0
        ) {
          categoriesRef.current = cachedCats;
          setCategories(cachedCats);
        }
      } catch {}

      const [prodResult, catResult] = await Promise.allSettled([
        fetchAllProducts(),
        fetchCategories(),
        loadCart(),
        loadWishlist(),
      ]);

      if (!isMountedRef.current) return;

      let resolvedProductsCount = productsRef.current.length;

      if (prodResult.status === 'fulfilled') {
        const prodRes: any = prodResult.value;
        const list = Array.isArray(prodRes)
          ? prodRes
          : prodRes?.items || prodRes?.data || [];
        if (list.length > 0) {
          resolvedProductsCount = list.length;
          productsRef.current = list;
          setProducts(list);
          if (!prodRes?.fromCache) {
            setAsyncData('cached_home_products', list).catch(() => {});
          }
        } else if (prodRes?.ok === true && !hasCachedItems) {
          resolvedProductsCount = 0;
          productsRef.current = [];
          setProducts([]);
        }
      }

      if (catResult.status === 'fulfilled') {
        const catRes: any = catResult.value;
        const catList = Array.isArray(catRes) ? catRes : catRes?.data || [];
        if (catList.length > 0) {
          categoriesRef.current = catList;
          setCategories(catList);
          setAsyncData('cached_home_categories', catList).catch(() => {});
        }
      }

      // Automatic silent retry when backend cold-start returns empty on launch
      if (
        resolvedProductsCount === 0 &&
        (globalThis as any)?.process?.env?.NODE_ENV !== 'test' &&
        !retryTimerRef.current
      ) {
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          if (isMountedRef.current && productsRef.current.length === 0) {
            loadData();
          }
        }, 2200);
      }
    } catch {
      if (__DEV__) {
        console.warn('Error loading home API data');
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [loadCart, loadWishlist]);

  useEffect(() => {
    loadData();
    const unsubscribeCart = subscribeCartUpdates(updated => {
      if (isMountedRef.current && Array.isArray(updated)) {
        setCartItems(mapRawCartItems(updated));
      }
    });
    const unsubscribeWishlist =
      typeof subscribeWishlistUpdates === 'function'
        ? subscribeWishlistUpdates(updated => {
            if (isMountedRef.current && Array.isArray(updated)) {
              const ids = updated
                .map((item: any) => {
                  const p = item.product ?? item.Product ?? item;
                  return Number(
                    p.id ?? p.Id ?? item.product_id ?? item.ProductId ?? item.id,
                  );
                })
                .filter((n: number) => Number.isFinite(n) && n > 0);
              setWishlistIds(new Set(ids));
            }
          })
        : () => {};
    return () => {
      unsubscribeCart();
      unsubscribeWishlist();
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
      if (addedBannerTimerRef.current) {
        clearTimeout(addedBannerTimerRef.current);
      }
    };
  }, [loadData, mapRawCartItems]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleProductPress = (prod: any) => {
    const rawImg =
      extractRawImage(prod) || prod.image || prod.imageUrl || prod.ImagePath || '';
    const nameStr = prod.name || prod.title || 'Product Detail';
    const catStr = prod.category || prod.category_name || '';
    const prodId = Number(prod.id ?? prod.Id ?? prod._id ?? prod.product_id ?? 1);
    const gallery = extractImageGallery(prod, 'product');
    const primaryUrl =
      gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr);
    const formattedDetail: any = {
      ...prod,
      id: prodId,
      name: nameStr,
      price: parseFloat(prod.price) || 0,
      regular_price:
        parseFloat(
          prod.originalPrice || prod.compare_at_price || prod.mrp || prod.price,
        ) || 0,
      description:
        prod.description || 'Authentic product with official SVK MART warranty.',
      image: primaryUrl,
      images: gallery,
      barcode: prod.barcode || 'SVK-PROD-001',
      category: catStr || 'General',
      product_type: prod.product_type || 'simple',
      stock_in_hand: prod.stock_in_hand ?? prod.stock ?? 50,
      status: 'active',
      variants: prod.variants || [],
      Attributes: Array.isArray(prod.Attributes) ? prod.Attributes : [],
    };
    setSelectedProduct(formattedDetail);
    setModalVisible(true);

    if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test' && prodId > 0) {
      fetchProductDetail(prodId)
        .then(detail => {
          if (detail && isMountedRef.current) {
            const detailGallery = extractImageGallery(detail, 'product');
            const mergedGallery = buildImageGallery(
              [
                detail.image,
                ...(Array.isArray(detail.images) ? detail.images : []),
                ...detailGallery,
                ...gallery,
              ],
              detail.name || nameStr,
              'product',
              detail.category || catStr,
            );
            setSelectedProduct((prev: any) =>
              prev && Number(prev.id) === prodId
                ? {
                    ...prev,
                    ...detail,
                    stock_in_hand:
                      detail.stock_in_hand ??
                      detail.stock ??
                      prev.stock_in_hand,
                    image: mergedGallery[0] || detail.image || prev.image,
                    images:
                      mergedGallery.length > 0 ? mergedGallery : prev.images,
                    description: detail.description || prev.description,
                  }
                : prev,
            );
          }
        })
        .catch(() => {});
    }
  };

  const showCartAddedPill = (productTitle?: string) => {
    setRecentAddedBanner(productTitle ? `${productTitle} added to Cart` : 'Added to Cart');
    if (addedBannerTimerRef.current) {
      clearTimeout(addedBannerTimerRef.current);
    }
    addedBannerTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) setRecentAddedBanner(null);
    }, 3200);
  };

  // Called by AttractiveProductCard after it completes addToApiCart(+1) cleanly without duplicating quantity
  const handleCardAddedToCart = async (prod: any) => {
    showCartAddedPill(prod?.name || prod?.title);
    await loadCart();
  };

  const handleAddToCart = async (prodId: number, productObj?: any) => {
    showCartAddedPill(productObj?.name || productObj?.title);
    await addToApiCart(prodId, 1, productObj);
    await loadCart();
  };

  const handleQuantityIncrease = async (prodId: number, productObj?: any) => {
    const targetObj = productObj || selectedProduct;
    showCartAddedPill(targetObj?.name || targetObj?.title);
    await addToApiCart(prodId, 1, targetObj);
    await loadCart();
  };

  const handleQuantityDecrease = async (prodId: number) => {
    const existing = cartItems.find(c => Number(c.id) === Number(prodId));
    if (existing) {
      if (existing.quantity <= 1) {
        await removeFromApiCart(existing.cartItemId ?? prodId, prodId);
      } else {
        await addToApiCart(prodId, -1, selectedProduct);
      }
      await loadCart();
    }
  };

  const handleBuyNow = (
    prod: any,
    selectedVariant?: any,
    desiredQty?: number,
  ) => {
    if (!prod) return;
    const prodId = Number(prod.id ?? prod.Id ?? prod._id ?? prod.product_id);
    const gallery = extractImageGallery(prod, 'product');
    const primaryUrl =
      gallery[0] ||
      extractRawImage(prod) ||
      prod.image ||
      getFallbackImage(prod.name || 'Product', 'product', prod.category);
    const unitPrice = selectedVariant
      ? parseFloat(String(selectedVariant.Price ?? '0')) || 0
      : parseFloat(String(prod.price ?? '0')) || 0;
    const buyNowItem = {
      id: prodId,
      name: prod.name || prod.title || 'Product',
      title: prod.name || prod.title || 'Product',
      price: unitPrice,
      image: primaryUrl,
      images: gallery.length > 0 ? gallery : [primaryUrl],
      category: prod.category || prod.category_name || 'General',
      unit: prod.base_unit || prod.unit || '',
      quantity: Math.max(1, Number(desiredQty) || 1),
      variantId: selectedVariant?.Id ?? null,
      variantLabel:
        selectedVariant?.ProductAttributeValue?.Name ||
        selectedVariant?.ProductAttribute?.Name ||
        null,
      barcode: selectedVariant?.Barcode || prod.barcode || '',
    };
    setModalVisible(false);
    navigation.navigate('PlaceOrder', { buyNowItem });
  };

  const currentSelectedQty = selectedProduct
    ? cartItems.find(c => Number(c.id) === Number(selectedProduct.id))
        ?.quantity ?? 0
    : 0;

  const totalCartCount = cartItems.reduce(
    (sum, ci) => sum + (Number(ci.quantity) || 0),
    0,
  );
  const totalCartAmount = cartItems.reduce(
    (sum, ci) => sum + (Number(ci.price) || 0) * (Number(ci.quantity) || 0),
    0,
  );

  const showcaseCategories = [
    'All',
    ...Array.from(
      new Set(
        products
          .map(p => String(p.category || p.category_name || '').trim())
          .filter(Boolean),
      ),
    ),
  ];

  const activeShowcaseFilter = showcaseCategories.includes(showcaseFilter)
    ? showcaseFilter
    : 'All';

  const filteredShowcaseProducts =
    activeShowcaseFilter === 'All'
      ? products
      : products.filter(
          p =>
            String(p.category || p.category_name || '')
              .trim()
              .toLowerCase() === activeShowcaseFilter.toLowerCase(),
        );

  const showcaseGridGap = isSmallPhone ? 8 : isLargeTablet ? 16 : isTablet ? 14 : 10;
  const showcaseContainerWidth = Math.min(width, maxContentWidth);
  const showcaseCardWidth = cellWidth(
    showcaseContainerWidth,
    gridColumns,
    contentPadding,
    showcaseGridGap,
  );

  const heroCampaigns: HomeBannerCampaign[] = [
    {
      id: 'atelier-edit',
      tabLabel: 'Featured',
      badge: 'SVK MART · CURATED EDIT',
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
  const [_locationChoice, setLocationChoice] =
    useState<LocationChoice>('unset');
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
  const processingLocationRef = useRef(false);
  const isRefreshingLocationRef = useRef(false);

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

  useEffect(() => {
    return subscribeLocationUpdates(() => {
      loadDeliveryAddress('allowed');
    });
  }, [loadDeliveryAddress]);

  const refreshLocationAndPush = useCallback(async () => {
    if (processingLocationRef.current || isRefreshingLocationRef.current) {
      return;
    }
    isRefreshingLocationRef.current = true;
    try {
      const [choice, status, storedAddr] = await Promise.all([
        getLocationChoice(),
        checkLocationAndPushStatus(),
        getAsyncData('selected_delivery_address'),
      ]);
      if (!isMountedRef.current) return;

      setLocationPushStatus(status);
      const isLocationReady = Boolean(
        status.locationPermissionGranted && status.gpsEnabled,
      );

      if (!isLocationReady) {
        setLocationChoice(choice);
        setLocationPopupVisible(true);
        await loadDeliveryAddress(choice);
      } else {
        setLocationPopupVisible(false);
        setLocationPopupError('');
        if (choice !== 'allowed') {
          await persistLocationChoice('allowed');
          if (!isMountedRef.current) return;
        }
        setLocationChoice('allowed');

        if (!storedAddr || storedAddr.locationDisabled) {
          await seedCurrentAreaFallbackIfNeeded();
          if (!isMountedRef.current) return;
        }

        await loadDeliveryAddress('allowed');
        if (!isMountedRef.current) return;

        if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test') {
          const needsImmediateGeo =
            Boolean(storedAddr?.locationDisabled) ||
            !stripCoordinateText(storedAddr?.city) ||
            storedAddr?.city === 'Current Delivery Area';
          refreshCurrentPlaceInBackground(needsImmediateGeo);
        }
      }
    } catch {
      if (isMountedRef.current) {
        setLocationPopupVisible(true);
      }
    } finally {
      isRefreshingLocationRef.current = false;
    }
  }, [loadDeliveryAddress]);

  const handleAllowLocation = async () => {
    processingLocationRef.current = true;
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
            'Location permission and active GPS are required for SVK MART Home.',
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
      processingLocationRef.current = false;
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
      loadCart();
      if (productsRef.current.length === 0 || categoriesRef.current.length === 0) {
        loadData();
      }
    }, [refreshLocationAndPush, loadCart, loadData]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          refreshLocationAndPush();
          loadCart();
          if (productsRef.current.length === 0 || categoriesRef.current.length === 0) {
            loadData();
          }
        }
      },
    );

    const isTestEnv = (globalThis as any)?.process?.env?.NODE_ENV === 'test';
    const intervalId = isTestEnv
      ? null
      : setInterval(() => {
          if (AppState.currentState === 'active') {
            refreshLocationAndPush();
          }
        }, 1600);

    return () => {
      sub.remove();
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [refreshLocationAndPush, loadCart, loadData]);

  const isLocationEnabledActive = Boolean(
    locationPushStatus.locationPermissionGranted &&
      locationPushStatus.gpsEnabled,
  );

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
            paddingBottom:
              insets.bottom +
              (recentAddedBanner || totalCartCount > 0 ? 172 : 124),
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
          <View>
            <View style={styles.sectionHeader}>
              <Text
                style={[styles.sectionTitle, { color: tokens.content.primary }]}
              >
                Explore Categories
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoriesRail}
            >
              {[1, 2, 3, 4].map(n => (
                <CategoryCardSkeleton
                  key={n}
                  width={isSmallPhone ? 106 : isTablet ? 136 : 118}
                />
              ))}
            </ScrollView>
          </View>
        ) : categories.length > 0 ? (
          <FadeInSlideView delay={190}>
            <View style={styles.sectionHeader}>
              <View>
                <Text
                  style={[styles.sectionTitle, { color: tokens.content.primary }]}
                >
                  Explore Categories
                </Text>
                <Text
                  style={[
                    styles.sectionSubtitle,
                    { color: tokens.content.tertiary },
                  ]}
                >
                  Handpicked departments delivered fresh
                </Text>
              </View>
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
              contentContainerStyle={styles.categoriesRailContent}
            >
              {categories.map((cat: any, idx: number) => {
                const isActive = activeCategory === cat.id;
                const catName =
                  cat.name || cat.CategoryName || cat.title || 'Category';
                const catImgUri = buildImageUrl(
                  cat.image || cat.category_image || cat.ImagePath,
                  catName,
                  'category',
                );
                const catCount = products.filter(
                  p =>
                    Number(p.category_id) === Number(cat.id) ||
                    String(p.category || p.category_name || '')
                      .trim()
                      .toLowerCase() === String(catName).trim().toLowerCase(),
                ).length;
                const cardW = isSmallPhone ? 108 : isTablet ? 138 : 120;
                return (
                  <ScalePressable
                    key={cat.id || cat._id || idx}
                    onPress={() => {
                      setActiveCategory(cat.id);
                      navigation.navigate('Categories', {
                        categoryId: cat.id,
                        categoryName: catName,
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Explore ${catName} category`}
                  >
                    <View
                      style={[
                        styles.categoryCard,
                        {
                          width: cardW,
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
                          styles.categoryMediaFrame,
                          {
                            backgroundColor: isActive
                              ? 'rgba(255,255,255,0.2)'
                              : tokens.brand.primarySoft,
                            borderColor: isActive
                              ? tokens.brand.gold
                              : tokens.surface.glassBorder,
                          },
                        ]}
                      >
                        <BlurhashImage
                          category={catName}
                          fallbackType="category"
                          fallbackUri={getFallbackImage(catName, 'category')}
                          source={{ uri: catImgUri }}
                          style={styles.categoryImg}
                          resizeMode="cover"
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryCardTitle,
                          {
                            color: isActive
                              ? tokens.brand.onPrimary
                              : tokens.content.primary,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {catName}
                      </Text>
                      <View style={styles.categoryMetaRow}>
                        <Text
                          style={[
                            styles.categoryCardCount,
                            {
                              color: isActive
                                ? 'rgba(255,255,255,0.82)'
                                : tokens.content.tertiary,
                            },
                          ]}
                        >
                          {catCount > 0
                            ? `${catCount} ${catCount === 1 ? 'Item' : 'Items'}`
                            : 'Explore'}
                        </Text>
                        <SvkIcon
                          name="chevronRight"
                          size={11}
                          color={
                            isActive
                              ? tokens.brand.gold
                              : tokens.content.brand
                          }
                        />
                      </View>
                    </View>
                  </ScalePressable>
                );
              })}
            </ScrollView>
          </FadeInSlideView>
        ) : null}

        {/* Responsive Multi-Column Product Showcase */}
        <FadeInSlideView delay={230}>
          <View style={styles.sectionHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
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
            {filteredShowcaseProducts.length > 0 ? (
              <Text
                style={[
                  styles.showcaseCountLabel,
                  { color: tokens.content.tertiary },
                ]}
              >
                {filteredShowcaseProducts.length}{' '}
                {filteredShowcaseProducts.length === 1 ? 'Item' : 'Items'}
              </Text>
            ) : null}
          </View>

          {showcaseCategories.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterRail}
            >
              {showcaseCategories.map(catLabel => {
                const selected = activeShowcaseFilter === catLabel;
                return (
                  <ScalePressable
                    key={catLabel}
                    onPress={() => setShowcaseFilter(catLabel)}
                  >
                    <View
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: selected
                            ? tokens.brand.primary
                            : glassBg,
                          borderColor: selected
                            ? tokens.brand.gold
                            : glassBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          {
                            color: selected
                              ? tokens.brand.onPrimary
                              : tokens.content.primary,
                          },
                        ]}
                      >
                        {catLabel}
                      </Text>
                    </View>
                  </ScalePressable>
                );
              })}
            </ScrollView>
          )}

          {loading ? (
            <View style={[styles.showcaseGrid, { gap: showcaseGridGap }]}>
              {Array.from({ length: gridColumns * 2 }).map((_, idx) => (
                <ProductCardSkeleton
                  key={idx}
                  width={showcaseCardWidth}
                  imageHeight={
                    isLargeTablet ? 192 : isTablet ? 172 : isSmallPhone ? 130 : 154
                  }
                />
              ))}
            </View>
          ) : filteredShowcaseProducts.length > 0 ? (
            <View style={[styles.showcaseGrid, { gap: showcaseGridGap }]}>
              {filteredShowcaseProducts.map((item, index) => {
                const itemId = Number(
                  item.id ?? item.Id ?? item._id ?? item.product_id,
                );
                const qtyInCart =
                  cartItems.find(c => Number(c.id) === itemId)?.quantity || 0;
                const gallery = extractImageGallery(item, 'product');
                const resolvedImgUrl =
                  gallery[0] ||
                  extractRawImage(item) ||
                  item.image ||
                  item.imageUrl ||
                  item.ImagePath;
                const rawOrig =
                  item.compare_at_price ?? item.mrp ?? item.originalPrice;
                const parsedOrig =
                  rawOrig != null ? parseFloat(String(rawOrig)) : NaN;
                const hasVid = Boolean(
                  item.video ||
                    (Array.isArray(item.videos) && item.videos.length > 0),
                );
                return (
                  <AttractiveProductCard
                    key={String(item.id ?? item.Id ?? item._id ?? index)}
                    id={item.id ?? item.Id ?? item._id}
                    title={item.name || item.title || 'Product'}
                    price={parseFloat(item.price) || 0}
                    originalPrice={
                      Number.isFinite(parsedOrig) ? parsedOrig : undefined
                    }
                    discount={item.discount ? String(item.discount) : undefined}
                    imageUrl={resolvedImgUrl}
                    images={gallery}
                    category={item.category || item.category_name}
                    unit={item.base_unit || item.unit}
                    hasVideo={hasVid}
                    stock={item.stock_in_hand ?? item.stock}
                    isWishlisted={wishlistIds.has(itemId)}
                    cartQuantity={qtyInCart}
                    onPress={() => handleProductPress(item)}
                    onAddToCart={() => handleCardAddedToCart(item)}
                    onIncrement={() => handleQuantityIncrease(itemId, item)}
                    onDecrement={() => handleQuantityDecrease(itemId)}
                    onBuyNow={() =>
                      handleBuyNow(item, null, Math.max(1, qtyInCart || 1))
                    }
                    style={{ width: showcaseCardWidth, margin: 0 }}
                  />
                );
              })}
            </View>
          ) : (
            <EmptyState
              title="No Products Available"
              subtitle="Live catalog items will appear here shortly."
              actionTitle="Refresh Store"
              onAction={onRefresh}
            />
          )}
        </FadeInSlideView>
      </ScrollView>

      {(Boolean(recentAddedBanner) || totalCartCount > 0) && (
        <FadeInSlideView
          delay={0}
          distance={16}
          style={[
            styles.floatingCartToast,
            {
              bottom: Math.max(insets.bottom, 12) + 74,
              maxWidth: maxContentWidth - contentPadding * 2,
            },
          ]}
        >
          <LinearGradient
            colors={
              isDark
                ? ['#0B1733', '#152A54']
                : [BRAND_COLORS.primaryDeep, BRAND_COLORS.primary]
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.floatingCartGradient,
              { borderColor: tokens.border.gold },
            ]}
          >
            <View style={styles.floatingCartLeft}>
              <LinearGradient
                colors={['#10B981', '#059669']}
                style={[
                  styles.floatingCartOrb,
                  { width: rs(32), height: rs(32), borderRadius: rs(16) },
                ]}
              >
                {totalCartCount > 0 ? (
                  <Text style={styles.floatingCartOrbText}>
                    {totalCartCount}
                  </Text>
                ) : (
                  <SvkIcon name="checkCircle" size={16} color="#FFFFFF" />
                )}
              </LinearGradient>
              <View style={styles.floatingCartMeta}>
                <Text style={styles.floatingCartText} numberOfLines={1}>
                  {recentAddedBanner ||
                    `${totalCartCount} ${
                      totalCartCount === 1 ? 'Item' : 'Items'
                    } in Bag`}
                </Text>
                <Text style={styles.floatingCartSub} numberOfLines={1}>
                  {totalCartAmount > 0
                    ? `Subtotal ₹${totalCartAmount.toFixed(2)} · Express Delivery`
                    : 'Synced cleanly · Ready to checkout'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => {
                setRecentAddedBanner(null);
                navigation.navigate('Cart');
              }}
              style={[
                styles.floatingCartBtn,
                { backgroundColor: tokens.brand.gold },
              ]}
              accessibilityRole="button"
              accessibilityLabel="View Cart from Home"
            >
              <Text style={styles.floatingCartBtnText}>View Cart →</Text>
            </Pressable>
          </LinearGradient>
        </FadeInSlideView>
      )}

      {selectedProduct && (
        <ApiProductDetailModal
          visible={modalVisible}
          onClose={() => setModalVisible(false)}
          productDetail={selectedProduct}
          loading={false}
          qty={currentSelectedQty}
          isWishlisted={wishlistIds.has(Number(selectedProduct.id))}
          related={products}
          onSelectRelated={relId => {
            const found = products.find(
              p =>
                Number(p.id ?? p.Id ?? p._id ?? p.product_id) === Number(relId),
            );
            if (found) {
              handleProductPress(found);
            }
          }}
          onAdd={() => handleAddToCart(selectedProduct.id, selectedProduct)}
          onIncrease={() => handleQuantityIncrease(selectedProduct.id)}
          onDecrease={() => handleQuantityDecrease(selectedProduct.id)}
          onBuyNow={(prod, variant, desiredQty) =>
            handleBuyNow(prod, variant, desiredQty)
          }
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
              products, local availability, and delivery ETAs on SVK MART Home.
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
                onPress={() =>
                  openAppropriateLocationSettings(
                    locationPushStatus.locationPermissionGranted,
                  )
                }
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
                  {locationPushStatus.locationPermissionGranted
                    ? 'Open Device GPS Settings'
                    : 'Open App Permission Settings'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setLocationPopupVisible(false);
                  navigation.navigate('Addresses');
                }}
                disabled={processingLocationAction}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Select Delivery Location Manually"
                style={[
                  styles.locSettingsBtn,
                  {
                    backgroundColor: 'transparent',
                    borderColor: tokens.border.subtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.locSettingsText,
                    { color: tokens.content.brand },
                  ]}
                >
                  Select Delivery Area Manually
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
  categoriesRailContent: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  sectionSubtitle: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
  categoryCard: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 10,
    alignItems: 'center',
    marginRight: 10,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  categoryMediaFrame: {
    width: 58,
    height: 58,
    borderRadius: 18,
    borderWidth: 1.2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  categoryCardTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  categoryMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  categoryCardCount: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  categoryImg: {
    width: '100%',
    height: '100%',
  },
  floatingCartToast: {
    position: 'absolute',
    alignSelf: 'center',
    width: '92%',
    zIndex: 80,
    elevation: 14,
  },
  floatingCartGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
  },
  floatingCartLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  floatingCartOrb: {
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  floatingCartOrbText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  floatingCartMeta: {
    flex: 1,
    minWidth: 0,
  },
  floatingCartText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  floatingCartSub: {
    color: 'rgba(226, 232, 240, 0.85)',
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  showcaseCountLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  filterRail: {
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  showcaseGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  floatingCartBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  floatingCartBtnText: {
    color: '#050816',
    fontSize: 11.5,
    fontWeight: '900',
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
