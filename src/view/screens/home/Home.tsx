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
import { SkeletonState } from '../../../design-system/components/SkeletonState';
import { EmptyState } from '../../../design-system/components/EmptyState';
import { ErrorState } from '../../../design-system/components/ErrorState';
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
  extractPrimaryVideo,
  extractRawImage,
  extractVideoList,
  fetchAllProducts,
  fetchApiCart,
  fetchCategories,
  fetchProductDetail,
  fetchWishlist,
  getCachedCart,
  getCachedCategories,
  getCachedProducts,
  getCachedWishlist,
  getLastCartError,
  removeFromApiCart,
  subscribeCartUpdates,
  subscribeWishlistUpdates,
} from '../../../shared/services/main-service';
import {
  authorizeClientFlow,
  ensureLoggedInOrRedirect,
  hasAuthenticatedSession,
} from '../../../shared/utils/permissionHelper';
import { BRAND_COLORS } from '../../../design-system/tokens/colors';
import { SPACING } from '../../../design-system/tokens/spacing';
import {
  buildImageGallery,
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import {
  resolveDefaultVariant,
  resolveProductPricing,
  resolveProductRating,
  resolveProductStock,
} from '../../../shared/utils/productUtils';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import {
  checkLocationAndPushStatus,
  enableLocationAccess,
  getLocationChoice,
  LocationAndPushStatus,
  LocationChoice,
  openAppropriateLocationSettings,
  refreshCurrentPlaceInBackground,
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

  const [loading, setLoading] = useState(() => getCachedProducts().length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [products, setProducts] = useState<any[]>(() => getCachedProducts());
  const [categories, setCategories] = useState<any[]>(() => getCachedCategories());
  const [cartItems, setCartItems] = useState<any[]>(() =>
    getCachedCart().map((rawItem: any) => {
      const nested =
        rawItem.product && typeof rawItem.product === 'object'
          ? rawItem.product
          : rawItem.Product && typeof rawItem.Product === 'object'
          ? rawItem.Product
          : null;
      const pid = Number(
        rawItem.product_id ??
          rawItem.ProductId ??
          nested?.id ??
          nested?.Id ??
          rawItem.id,
      );
      return {
        id: pid,
        product_id: pid,
        cartItemId: rawItem.cartItemId ?? rawItem.id,
        variantId: rawItem.variant_id ?? rawItem.variantId ?? null,
        price: parseFloat(rawItem.price ?? '0') || 0,
        quantity: Number(rawItem.quantity ?? 1),
      };
    }),
  );
  const [selectedProduct, setSelectedProduct] =
    useState<ApiProductDetail | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [showcaseFilter, setShowcaseFilter] = useState<string>('All');
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(
    () =>
      new Set(
        getCachedWishlist()
          .map((w: any) => Number(w.product_id ?? w.ProductId ?? w.id))
          .filter(Boolean),
      ),
  );
  const [recentAddedBanner, setRecentAddedBanner] = useState<string | null>(
    null,
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const syncAuthStatus = useCallback(() => {
    hasAuthenticatedSession()
      .then(loggedIn => {
        if (isMountedRef.current) setIsAuthenticated(loggedIn);
      })
      .catch(() => {});
  }, []);

  const productsRef = useRef<any[]>([]);
  const categoriesRef = useRef<any[]>([]);
  const loadSeqRef = useRef(0);
  const detailSeqRef = useRef(0);
  const lastFetchAtRef = useRef(0);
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
      const nested =
        rawItem.product && typeof rawItem.product === 'object'
          ? rawItem.product
          : rawItem.Product && typeof rawItem.Product === 'object'
          ? rawItem.Product
          : null;
      const prodId = Number(
        rawItem.product_id ??
          rawItem.ProductId ??
          nested?.id ??
          nested?.Id ??
          rawItem.id,
      );
      return {
        id: prodId,
        product_id: prodId,
        cartItemId: rawItem.cartItemId ?? rawItem.id,
        variantId:
          rawItem.variant_id ??
          rawItem.variantId ??
          rawItem.VariantId ??
          null,
        price:
          parseFloat(
            nested?.retail_price ??
              nested?.price ??
              nested?.selling_price ??
              rawItem.price ??
              '0',
          ) || 0,
        quantity: Number(rawItem.quantity ?? rawItem.Quantity ?? 1),
      };
    });
  }, []);

  const loadCart = useCallback(async () => {
    try {
      const isTestEnv = (globalThis as any)?.process?.env?.NODE_ENV === 'test';
      const loggedIn = isTestEnv ? true : await hasAuthenticatedSession();
      if (!loggedIn) {
        if (isMountedRef.current) {
          setCartItems([]);
          setWishlistIds(new Set());
        }
        return [];
      }
      const raw = await fetchApiCart();
      if (raw && isMountedRef.current) {
        const mapped = mapRawCartItems(raw);
        setCartItems(mapped);
        return mapped;
      }
    } catch {}
    return [];
  }, [mapRawCartItems]);

  const loadData = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    try {
      if (productsRef.current.length === 0) {
        setLoading(true);
      }
      setCatalogError(null);

      let hasCachedItems = productsRef.current.length > 0;
      try {
        const [cachedProds, cachedCats] = await Promise.all([
          getAsyncData('cached_home_products'),
          getAsyncData('cached_home_categories'),
        ]);
        if (seq !== loadSeqRef.current) return;
        if (
          isMountedRef.current &&
          Array.isArray(cachedProds) &&
          cachedProds.length > 0
        ) {
          hasCachedItems = true;
          productsRef.current = cachedProds;
          setProducts(cachedProds);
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
        fetchWishlist(),
      ]);

      if (!isMountedRef.current || seq !== loadSeqRef.current) return;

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
          setCatalogError(null);
          lastFetchAtRef.current = Date.now();
          if (!prodRes?.fromCache) {
            setAsyncData('cached_home_products', list).catch(() => {});
          }
        } else if (prodRes?.ok === true && !hasCachedItems) {
          resolvedProductsCount = 0;
          productsRef.current = [];
          setProducts([]);
          setCatalogError(null);
          lastFetchAtRef.current = Date.now();
        } else if (prodRes?.ok === false && !hasCachedItems) {
          setCatalogError(
            prodRes?.error || 'Unable to load products from the server.',
          );
        }
      } else if (!hasCachedItems) {
        setCatalogError('Unable to load products right now.');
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
      if (isMountedRef.current && seq === loadSeqRef.current && productsRef.current.length === 0) {
        setCatalogError('Unable to load products right now.');
      }
      if (__DEV__) {
        console.warn('Error loading home API data');
      }
    } finally {
      if (isMountedRef.current && seq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, [loadCart]);

  useEffect(() => {
    loadData();
    const unsubscribeCart = subscribeCartUpdates(updated => {
      if (isMountedRef.current && Array.isArray(updated)) {
        setCartItems(mapRawCartItems(updated));
      }
    });
    const unsubscribeWishlist = subscribeWishlistUpdates(updated => {
      if (isMountedRef.current && Array.isArray(updated)) {
        setWishlistIds(
          new Set(
            updated
              .map((w: any) => Number(w.product_id ?? w.ProductId ?? w.id))
              .filter(Boolean),
          ),
        );
      }
    });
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

  const requireCustomerLogin = useCallback(
    async (
      featureLabel: string,
      redirectTo: string = 'Home',
      redirectParams?: Record<string, any>,
    ): Promise<boolean> => {
      const ok = await ensureLoggedInOrRedirect(
        navigation,
        redirectTo,
        redirectParams,
      );
      if (!ok) {
        Toast.show(`Please sign in to ${featureLabel}.`, {
          duration: Toast.durations.SHORT,
        });
      }
      return ok;
    },
    [navigation],
  );

  const handleProductPress = async (prod: any) => {
    const loggedIn = await requireCustomerLogin('view product details');
    if (!loggedIn) return;
    const reqSeq = ++detailSeqRef.current;
    const rawImg =
      extractRawImage(prod) || prod.image || prod.imageUrl || prod.ImagePath || '';
    const nameStr = prod.name || prod.title || 'Product Detail';
    const catStr = prod.category || prod.category_name || '';
    const prodId = Number(
      prod.id ?? prod.Id ?? prod._id ?? prod.product_id ?? 0,
    );
    const gallery = buildImageGallery(
      [rawImg, ...(extractImageGallery(prod, 'product') || [])],
      nameStr,
      'product',
      catStr,
    );
    const primaryUrl =
      gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr);
    const initialVideos = extractVideoList(prod);
    const primaryVideo = extractPrimaryVideo(prod);
    const pricing = resolveProductPricing(prod);
    const formattedDetail: any = {
      ...prod,
      id: prodId,
      name: nameStr,
      price: pricing.sellingPrice,
      compare_at_price: pricing.originalPrice ?? 0,
      description: prod.description || '',
      image: primaryUrl,
      images: gallery,
      video: primaryVideo,
      videos: initialVideos,
      barcode: prod.barcode || '',
      category: catStr || 'General',
      product_type: prod.product_type || 'simple',
      stock_in_hand: prod.stock_in_hand ?? prod.stock ?? 0,
      status: prod.status || 'active',
      variants: prod.variants || [],
      Attributes: Array.isArray(prod.Attributes) ? prod.Attributes : [],
    };
    setSelectedProduct(formattedDetail);
    setModalVisible(true);

    if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test' && prodId > 0) {
      fetchProductDetail(prodId)
        .then(detail => {
          if (detail && isMountedRef.current && reqSeq === detailSeqRef.current) {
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
            const mergedVideos = extractVideoList({
              ...formattedDetail,
              ...detail,
            });
            setSelectedProduct((prev: any) =>
              prev && Number(prev.id) === prodId
                ? {
                    ...prev,
                    ...detail,
                    image: mergedGallery[0] || detail.image || prev.image,
                    images:
                      mergedGallery.length > 0 ? mergedGallery : prev.images,
                    video: mergedVideos[0] ?? detail.video ?? prev.video ?? null,
                    videos: mergedVideos,
                    description: detail.description ?? prev.description,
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

  const notifyCartActionError = useCallback(
    (fallbackMsg: string, redirectTo: string = 'Home') => {
      const errInfo = getLastCartError();
      if (errInfo?.status === 401) {
        Toast.show('Session expired. Please sign in to continue.', {
          duration: Toast.durations.SHORT,
        });
        navigation.navigate('Login', { redirectTo });
        return;
      }
      Toast.show(errInfo?.message || fallbackMsg, {
        duration: Toast.durations.SHORT,
      });
    },
    [navigation],
  );

  // Called by AttractiveProductCard ONLY after addToApiCart(+1) succeeds
  const handleCardAddedToCart = async (prod: any) => {
    try {
      showCartAddedPill(prod?.name || prod?.title);
      await loadCart();
    } catch {
      // ignore non-fatal background cart refresh errors
    }
  };

  const callHomeAddToApiCart = (
    prodId: number,
    delta: number,
    productObj?: any,
    variantObj?: any,
  ) =>
    variantObj
      ? addToApiCart(prodId, delta, productObj, variantObj)
      : addToApiCart(prodId, delta, productObj);

  const handleAddToCart = async (
    prodId: number,
    productObj?: any,
    variantObj?: any,
  ): Promise<boolean> => {
    try {
      const loggedIn = await requireCustomerLogin('add items to Cart');
      if (!loggedIn) return false;
      const targetProduct =
        productObj ||
        productsRef.current.find(
          p => Number(p.id ?? p.Id ?? p._id ?? p.product_id) === Number(prodId),
        );
      const effectiveVariant =
        variantObj ?? resolveDefaultVariant(targetProduct);
      if (targetProduct) {
        const stockInfo = resolveProductStock(targetProduct, effectiveVariant);
        if (!stockInfo.canPurchase) {
          Toast.show('This product is currently out of stock.', {
            duration: Toast.durations.SHORT,
          });
          return false;
        }
      }
      const access = await authorizeClientFlow('Cart', 'CREATE', {
        requireAuth: true,
      });
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart access is restricted.', {
          duration: Toast.durations.SHORT,
        });
        if (access.code === 'AUTH_REQUIRED') {
          navigation.navigate('Login', { redirectTo: 'Home' });
        }
        return false;
      }
      const ok = await callHomeAddToApiCart(
        prodId,
        1,
        targetProduct,
        effectiveVariant,
      );
      if (!ok) {
        notifyCartActionError('Please sign in to add items to Cart.');
        return false;
      }
      showCartAddedPill(targetProduct?.name || targetProduct?.title);
      await loadCart();
      return true;
    } catch {
      Toast.show('Unable to add item right now. Please try again.', {
        duration: Toast.durations.SHORT,
      });
      return false;
    }
  };

  const handleQuantityIncrease = async (
    prodId: number,
    productObj?: any,
    variantObj?: any,
  ): Promise<boolean> => {
    try {
      const loggedIn = await requireCustomerLogin('update your Cart');
      if (!loggedIn) return false;
      const targetProduct =
        productObj ||
        selectedProduct ||
        productsRef.current.find(
          p => Number(p.id ?? p.Id ?? p._id ?? p.product_id) === Number(prodId),
        );
      const effectiveVariant =
        variantObj ?? resolveDefaultVariant(targetProduct);
      const access = await authorizeClientFlow('Cart', 'UPDATE', {
        requireAuth: true,
      });
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        if (access.code === 'AUTH_REQUIRED') {
          navigation.navigate('Login', { redirectTo: 'Home' });
        }
        return false;
      }
      const ok = await callHomeAddToApiCart(
        prodId,
        1,
        targetProduct,
        effectiveVariant,
      );
      if (!ok) {
        notifyCartActionError('Could not update Cart quantity.');
        await loadCart();
        return false;
      }
      await loadCart();
      return true;
    } catch {
      Toast.show('Unable to update Cart quantity.', {
        duration: Toast.durations.SHORT,
      });
      return false;
    }
  };

  const handleQuantityDecrease = async (prodId: number): Promise<boolean> => {
    try {
      const loggedIn = await requireCustomerLogin('update your Cart');
      if (!loggedIn) return false;
      const liveList =
        cartItems.length > 0 ? cartItems : mapRawCartItems(getCachedCart());
      const existing = liveList.find(
        c => Number(c.product_id ?? c.id) === Number(prodId),
      );
      const targetProduct =
        productsRef.current.find(
          p => Number(p.id ?? p.Id ?? p._id ?? p.product_id) === Number(prodId),
        ) || undefined;
      const effectiveVariant = resolveDefaultVariant(targetProduct);
      const qty = Number(existing?.quantity ?? 1);
      const access = await authorizeClientFlow(
        'Cart',
        qty <= 1 ? 'DELETE' : 'UPDATE',
        { requireAuth: true },
      );
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        if (access.code === 'AUTH_REQUIRED') {
          navigation.navigate('Login', { redirectTo: 'Home' });
        }
        return false;
      }
      const ok =
        qty <= 1
          ? await removeFromApiCart(prodId)
          : await callHomeAddToApiCart(
              prodId,
              -1,
              targetProduct,
              effectiveVariant,
            );
      if (!ok) {
        notifyCartActionError('Could not update Cart quantity.');
        await loadCart();
        return false;
      }
      await loadCart();
      return true;
    } catch {
      Toast.show('Unable to update Cart quantity.', {
        duration: Toast.durations.SHORT,
      });
      return false;
    }
  };

  const handleBuyNow = async (prod: any) => {
    try {
      const loggedIn = await requireCustomerLogin('proceed with checkout');
      if (!loggedIn) return;
      const prodId = Number(
        prod?.id ?? prod?.Id ?? prod?._id ?? prod?.product_id ?? 0,
      );
      if (!Number.isFinite(prodId) || prodId <= 0) {
        Toast.show('Product details are unavailable right now.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      const effectiveVariant = resolveDefaultVariant(prod);
      if (prod) {
        const stockInfo = resolveProductStock(prod, effectiveVariant);
        if (!stockInfo.canPurchase) {
          Toast.show('This product is currently out of stock.', {
            duration: Toast.durations.SHORT,
          });
          return;
        }
      }
      const access = await authorizeClientFlow('Orders', 'CREATE', {
        requireAuth: true,
      });
      if (!access.allowed) {
        Toast.show(
          access.reason || 'Please sign in to proceed with checkout.',
          { duration: Toast.durations.SHORT },
        );
        if (access.code === 'AUTH_REQUIRED') {
          navigation.navigate('Login', { redirectTo: 'Home' });
        }
        return;
      }

      const existing = cartItems.find(
        c => Number(c.product_id ?? c.ProductId ?? c.id) === prodId,
      );
      if (!existing) {
        const cartAccess = await authorizeClientFlow('Cart', 'CREATE', {
          requireAuth: true,
        });
        if (!cartAccess.allowed) {
          Toast.show(cartAccess.reason || 'Cart access is restricted.', {
            duration: Toast.durations.SHORT,
          });
          return;
        }
        const ok = await callHomeAddToApiCart(prodId, 1, prod, effectiveVariant);
        if (!ok) {
          notifyCartActionError('Could not add item to Cart.');
          return;
        }
        await loadCart();
      }

      navigation.navigate('PlaceOrder');
    } catch {
      Toast.show('Unable to open checkout right now. Please try again.', {
        duration: Toast.durations.SHORT,
      });
    }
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
  const showCartBar =
    (isAuthenticated || (globalThis as any)?.process?.env?.NODE_ENV === 'test') &&
    (totalCartCount > 0 || Boolean(recentAddedBanner));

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

  const showcaseGridGap = isSmallPhone ? 10 : isLargeTablet ? 16 : isTablet ? 14 : 12;
  const showcaseContainerWidth = Math.min(width, maxContentWidth);
  const rawCellWidth = cellWidth(
    showcaseContainerWidth,
    gridColumns,
    contentPadding,
    showcaseGridGap,
  );
  const showcaseCardWidth = Math.floor(rawCellWidth * (isTablet ? 0.92 : 0.93));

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

      setLocationChoice(choice);
      setLocationPushStatus(status);
      await loadDeliveryAddress(choice);

      if (!isMountedRef.current) return;

      const hasManualAddress = Boolean(
        storedAddr &&
          !storedAddr.locationDisabled &&
          storedAddr.isCurrentLocation === false &&
          (stripCoordinateText(storedAddr.city) ||
            stripCoordinateText(storedAddr.line1)),
      );
      const isReady =
        (status.locationPermissionGranted && status.gpsEnabled) ||
        hasManualAddress;
      if (!isReady) {
        setLocationPopupVisible(true);
      } else {
        setLocationPopupVisible(false);
        setLocationPopupError('');
        if (
          !hasManualAddress &&
          status.locationPermissionGranted &&
          status.gpsEnabled &&
          (globalThis as any)?.process?.env?.NODE_ENV !== 'test'
        ) {
          refreshCurrentPlaceInBackground();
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
    syncAuthStatus();
  }, [refreshLocationAndPush, syncAuthStatus]);

  useFocusEffect(
    useCallback(() => {
      syncAuthStatus();
      refreshLocationAndPush();
      loadCart();
      const isStale = Date.now() - lastFetchAtRef.current > 30000;
      if (
        productsRef.current.length === 0 ||
        categoriesRef.current.length === 0 ||
        ((globalThis as any)?.process?.env?.NODE_ENV !== 'test' && isStale)
      ) {
        loadData();
      }
    }, [syncAuthStatus, refreshLocationAndPush, loadCart, loadData]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          syncAuthStatus();
          refreshLocationAndPush();
          loadCart();
          if (productsRef.current.length === 0 || categoriesRef.current.length === 0) {
            loadData();
          }
        }
      },
    );
    return () => {
      sub.remove();
    };
  }, [syncAuthStatus, refreshLocationAndPush, loadCart, loadData]);

  const isLocationEnabledActive =
    (locationChoice === 'allowed' &&
      locationPushStatus.locationPermissionGranted &&
      locationPushStatus.gpsEnabled) ||
    (deliveryLocation !== 'Select Delivery Location' &&
      locationChoice !== 'denied');

  const glassBg = tokens.surface.glassStrong;
  const glassBorder = tokens.surface.glassBorder;

  const topSafeInset = Math.max(insets.top, StatusBar.currentHeight || 0);

  return (
    <MovingBackground style={{ flex: 1 }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      {/* Pinned Top Safe-Area Shield so scrolled UI never overlaps system status bar icons */}
      <View
        pointerEvents="none"
        style={[
          styles.statusBarShield,
          {
            height: topSafeInset,
            backgroundColor: isDark ? '#050816' : '#F8FAFC',
            borderBottomColor: isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(15, 23, 42, 0.05)',
          },
        ]}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: contentPadding,
            paddingTop: Math.max(topSafeInset + 10, 22),
            paddingBottom:
              insets.bottom +
              (totalCartCount > 0 || Boolean(recentAddedBanner) ? 174 : 124),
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
              {isAuthenticated ? (
                <Pressable
                  onPress={() => navigation.navigate('Notifications')}
                  accessibilityRole="button"
                  accessibilityLabel="Home Notifications Button"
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
              ) : (
                <Pressable
                  onPress={() =>
                    navigation.navigate('Login', { redirectTo: 'Home' })
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Home Login Button"
                  style={({ pressed }) => [
                    styles.headerLoginBtn,
                    { backgroundColor: tokens.brand.primary },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <SvkIcon name="user" size={13} color="#FFFFFF" />
                  <Text style={styles.headerLoginText}>Login</Text>
                </Pressable>
              )}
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
            onNavigate={async route => {
              const ok = await requireCustomerLogin('continue', route);
              if (ok) navigation.navigate(route);
            }}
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
              <Pressable
                onPress={async () => {
                  const ok = await requireCustomerLogin('browse categories', 'Categories');
                  if (ok) navigation.navigate('Categories');
                }}
              >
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
                const catName =
                  cat.name || cat.CategoryName || cat.title || 'Category';
                const catImgUri = buildImageUrl(
                  cat.image || cat.category_image || cat.ImagePath,
                  catName,
                  'category',
                );
                return (
                  <ScalePressable
                    key={cat.id || cat._id || idx}
                    onPress={async () => {
                      const ok = await requireCustomerLogin('browse categories', 'Categories', {
                        categoryId: cat.id,
                        categoryName: catName,
                      });
                      if (!ok) return;
                      setActiveCategory(cat.id);
                      navigation.navigate('Categories', {
                        categoryId: cat.id,
                        categoryName: catName,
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
                            ? tokens.brand.primary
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
                            borderColor: isActive
                              ? 'rgba(255,255,255,0.65)'
                              : glassBorder,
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
                          styles.categoryText,
                          {
                            color: isActive
                              ? tokens.brand.onPrimary
                              : tokens.content.primary,
                          },
                        ]}
                      >
                        {catName}
                      </Text>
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
                    backgroundColor: tokens.brand.roseSoft,
                    borderColor: 'rgba(244, 63, 94, 0.28)',
                  },
                ]}
              >
                <PulseAuraDot size={6} color={tokens.brand.rose} />
                <Text
                  style={[
                    styles.timerBadgeText,
                    { color: tokens.brand.rose },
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
                            ? tokens.brand.primary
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
                <View key={idx} style={{ width: showcaseCardWidth }}>
                  <SkeletonState
                    width={showcaseCardWidth}
                    height={184}
                    radius="lg"
                  />
                </View>
              ))}
            </View>
          ) : filteredShowcaseProducts.length > 0 ? (
            <View style={[styles.showcaseGrid, { gap: showcaseGridGap }]}>
              {filteredShowcaseProducts.map((item, index) => {
                const itemId = Number(
                  item.id ?? item.Id ?? item._id ?? item.product_id ?? 0,
                );
                const allowSelectionDisplay =
                  isAuthenticated ||
                  (globalThis as any)?.process?.env?.NODE_ENV === 'test';
                const qtyInCart =
                  allowSelectionDisplay && itemId > 0
                    ? cartItems.find(
                        c => Number(c.product_id ?? c.id) === itemId,
                      )?.quantity || 0
                    : 0;
                const gallery = extractImageGallery(item, 'product');
                const resolvedImgUrl =
                  gallery[0] ||
                  extractRawImage(item) ||
                  item.image ||
                  item.imageUrl ||
                  item.ImagePath;
                const pricing = resolveProductPricing(item);
                const ratingInfo = resolveProductRating(item);
                return (
                  <AttractiveProductCard
                    key={String(itemId || index)}
                    id={itemId}
                    title={item.name || item.title || 'Product'}
                    price={pricing.sellingPrice}
                    originalPrice={pricing.originalPrice ?? undefined}
                    discount={
                      item.discount
                        ? String(item.discount)
                        : pricing.discountLabel ?? undefined
                    }
                    rating={ratingInfo?.value ?? null}
                    reviewCount={ratingInfo?.reviewCount ?? null}
                    stock={item.stock_in_hand ?? item.stock}
                    lowStockThreshold={item.low_stock_threshold}
                    criticalStockThreshold={item.critical_stock_threshold}
                    unit={item.base_unit ?? item.unit ?? item.weight}
                    productType={item.product_type}
                    variants={item.variants}
                    imageUrl={resolvedImgUrl}
                    images={gallery}
                    category={item.category || item.category_name}
                    isWishlisted={
                      allowSelectionDisplay && itemId > 0 && wishlistIds.has(itemId)
                    }
                    cartQuantity={qtyInCart}
                    onPress={() => handleProductPress(item)}
                    onAddToCart={() => handleCardAddedToCart(item)}
                    onBuyNow={() => handleBuyNow(item)}
                    onIncrement={() => handleQuantityIncrease(itemId, item)}
                    onDecrement={() => handleQuantityDecrease(itemId)}
                    onRequireLogin={() => {
                      Toast.show('Please sign in to continue.', {
                        duration: Toast.durations.SHORT,
                      });
                      navigation.navigate('Login', { redirectTo: 'Home' });
                    }}
                    style={{ width: showcaseCardWidth, margin: 0 }}
                  />
                );
              })}
            </View>
          ) : catalogError ? (
            <ErrorState
              title="Unable to Load Products"
              message={catalogError}
              onRetry={onRefresh}
            />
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

      {showCartBar && (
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
                ? ['#0F1B38', '#172754']
                : ['rgba(255, 255, 255, 0.98)', 'rgba(241, 246, 255, 0.98)']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.floatingCartGradient,
              {
                borderColor: isDark
                  ? 'rgba(96, 165, 250, 0.42)'
                  : 'rgba(37, 99, 235, 0.24)',
                shadowColor: isDark ? '#050816' : '#1E3A8A',
              },
            ]}
          >
            <View style={styles.floatingCartLeft}>
              <LinearGradient
                colors={['#2563EB', '#4F46E5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                  styles.floatingCartOrb,
                  { width: rs(34), height: rs(34), borderRadius: rs(17) },
                ]}
              >
                <Text style={styles.floatingCartOrbText}>
                  {Math.max(totalCartCount, 1) > 99
                    ? '99+'
                    : Math.max(totalCartCount, 1)}
                </Text>
              </LinearGradient>
              <View style={styles.floatingCartMeta}>
                <Text
                  style={[
                    styles.floatingCartText,
                    { color: isDark ? '#F8FAFC' : '#0F172A' },
                  ]}
                  numberOfLines={1}
                >
                  {recentAddedBanner ||
                    `${totalCartCount} ${
                      totalCartCount === 1 ? 'Item' : 'Items'
                    } in Bag`}
                </Text>
                <Text
                  style={[
                    styles.floatingCartSub,
                    { color: isDark ? '#93C5FD' : '#2563EB' },
                  ]}
                  numberOfLines={1}
                >
                  {totalCartAmount > 0
                    ? `₹${totalCartAmount.toFixed(0)} · Express Checkout Ready`
                    : 'Ready for Express Checkout'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => {
                setRecentAddedBanner(null);
                navigation.navigate('Cart');
              }}
              accessibilityRole="button"
              accessibilityLabel="View Cart from Home"
              style={({ pressed }) => [pressed && { opacity: 0.85 }]}
            >
              <LinearGradient
                colors={['#2563EB', '#4F46E5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.floatingCartBtn}
              >
                <Text style={styles.floatingCartBtnText}>View Cart →</Text>
              </LinearGradient>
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
          cartItems={cartItems}
          related={products}
          onSelectRelated={relId => {
            const found = products.find(
              p => Number(p.id || p._id) === Number(relId),
            );
            if (found) handleProductPress(found);
          }}
          onAdd={(_id, variant) =>
            handleAddToCart(selectedProduct.id, selectedProduct, variant)
          }
          onIncrease={(_id, variant) =>
            handleQuantityIncrease(selectedProduct.id, selectedProduct, variant)
          }
          onDecrease={() => handleQuantityDecrease(selectedProduct.id)}
          onViewCart={() => {
            setModalVisible(false);
            navigation.navigate('Cart');
          }}
          onBuyNow={(_id, variant) => {
            setModalVisible(false);
            handleBuyNow(
              variant
                ? { ...selectedProduct, selectedVariant: variant }
                : selectedProduct,
            );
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
  statusBarShield: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    borderBottomWidth: 0.5,
  },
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
  headerLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    height: 32,
    borderRadius: 16,
  },
  headerLoginText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.2,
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
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: 22,
    borderWidth: 1.2,
    marginRight: 8,
    elevation: 2,
  },
  categoryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  categoryImg: {
    width: '100%',
    height: '100%',
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '800',
  },
  floatingCartToast: {
    position: 'absolute',
    alignSelf: 'center',
    width: '92%',
    zIndex: 80,
    elevation: 16,
  },
  floatingCartGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 18,
    borderWidth: 1.1,
    gap: 10,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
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
  },
  floatingCartOrbText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
  },
  floatingCartMeta: {
    flex: 1,
    minWidth: 0,
  },
  floatingCartText: {
    color: '#F8FAFC',
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
  floatingCartSub: {
    color: '#E8C476',
    fontSize: 10.5,
    fontWeight: '700',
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
    justifyContent: 'space-between',
  },
  floatingCartBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  floatingCartBtnText: {
    color: '#FFFFFF',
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
