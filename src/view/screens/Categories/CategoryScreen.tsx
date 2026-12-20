import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StatusBar,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import {
  addToApiCart,
  extractImageGallery,
  extractVideoList,
  fetchApiCart,
  fetchCategories,
  fetchMyWishlist,
  fetchProductDetail,
  fetchProductsByCategory,
  getLastCartError,
  removeFromApiCart,
  subscribeCartUpdates,
  subscribeWishlistUpdates,
  toggleWishlist,
} from '../../../shared/services/main-service';
import {
  resolveProductPricing,
  resolveProductStock,
} from '../../../shared/utils/productUtils';
import Toast from 'react-native-root-toast';
import { useTabBar } from '../../../shared/context/TabBarContext';
import ApiProductDetailModal, {
  ApiProductDetail,
} from '../../elements/ApiProductDetailModal';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { SkeletonState } from '../../../design-system/components/SkeletonState';
import { EmptyState } from '../../../design-system/components/EmptyState';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  FadeInSlideView,
  ScalePressable,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';
import { resolveCategoryAccent } from '../../../design-system/tokens/colors';
import {
  DietaryBadge,
  DietaryFilter,
  DietaryFilterPills,
  resolveDietaryType,
} from '../../../design-system/components/DietaryBadge';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';

type ApiProduct = {
  id: number;
  name: string;
  description: string;
  price: string;
  image: string;
  images: string[] | null;
  product_type: 'simple' | 'variant';
  stock_in_hand: number;
  status: 'active' | 'inactive';
  variants: any[];
  [key: string]: any;
};

type SortKey = 'default' | 'price_lh' | 'price_hl' | 'stock';

const FILTER_CHIPS = [
  { key: 'default', label: 'All' },
  { key: 'stock', label: 'In Stock' },
  { key: 'price_lh', label: 'Price: Low' },
  { key: 'price_hl', label: 'Price: High' },
];

const ProductCard = React.memo(
  ({
    item,
    qty,
    isWished,
    cardWidth,
    onAdd,
    onBuy,
    onIncrease,
    onDecrease,
    onPress,
    onToggleWishlist,
  }: {
    item: ApiProduct;
    qty: number;
    isWished: boolean;
    cardWidth: number;
    onAdd: (id: number) => void;
    onBuy: (id: number) => void;
    onIncrease: (id: number) => void;
    onDecrease: (id: number) => void;
    onPress: (id: number) => void;
    onToggleWishlist: (id: number) => void;
  }) => {
    const { tokens, isDark } = useTheme();
    const galleryUrls = useMemo(
      () => extractImageGallery(item, 'product'),
      [item],
    );
    const [imgIdx, setImgIdx] = useState(0);
    const [allFailed, setAllFailed] = useState(false);

    useEffect(() => {
      setImgIdx(0);
      setAllFailed(false);
    }, [item.id, item.image, galleryUrls.length]);

    const fallbackUri = getFallbackImage(
      item.name,
      'product',
      item.category,
    );
    const imgSrc = allFailed
      ? fallbackUri
      : galleryUrls[imgIdx] || fallbackUri;

    const stockInfo = resolveProductStock(item);
    const inStock = stockInfo.canPurchase;
    const pricing = resolveProductPricing(item);
    const price = pricing.sellingPrice;
    const mrp = pricing.originalPrice ?? 0;
    const discount = pricing.discountPercent;
    const dietaryType = useMemo(() => resolveDietaryType(item), [item]);
    const catAccent = useMemo(
      () => resolveCategoryAccent(item.category || item.name),
      [item.category, item.name],
    );

    return (
      <ScalePressable scaleTo={0.975} onPress={() => onPress(item.id)}>
        <View
          style={[
            cardStyles.root,
            {
              width: cardWidth,
              backgroundColor: tokens.surface.glassStrong,
              borderColor: tokens.surface.glassBorder,
            },
          ]}
        >
          <View style={{ position: 'relative' }}>
            <View
              style={[
                cardStyles.imgBox,
                { backgroundColor: isDark ? '#0A1229' : '#EEF2FA' },
              ]}
            >
              {discount > 0 && (
                <View
                  style={[
                    cardStyles.discountBadge,
                    { backgroundColor: tokens.brand.gold },
                  ]}
                >
                  <Text style={cardStyles.discountText}>{discount}% OFF</Text>
                </View>
              )}
              <BlurhashImage
                category={item.category || item.name}
                fallbackUri={fallbackUri}
                source={{ uri: imgSrc }}
                style={cardStyles.img}
                resizeMode="cover"
                onError={() => {
                  if (imgIdx + 1 < galleryUrls.length) {
                    setImgIdx(imgIdx + 1);
                  } else {
                    setAllFailed(true);
                  }
                }}
              />
              {galleryUrls.length > 1 && (
                <Pressable
                  onPress={() =>
                    setImgIdx(prev => (prev + 1) % galleryUrls.length)
                  }
                  style={cardStyles.multiPhotoPill}
                  hitSlop={6}
                >
                  <Text style={cardStyles.multiPhotoText}>
                    {imgIdx + 1}/{galleryUrls.length}
                  </Text>
                </Pressable>
              )}
              {!inStock && (
                <View style={cardStyles.oosOverlay}>
                  <Text style={cardStyles.oosLabel}>Out of Stock</Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={[
                cardStyles.heartBtn,
                {
                  backgroundColor: isDark
                    ? 'rgba(5, 8, 22, 0.82)'
                    : 'rgba(255, 255, 255, 0.92)',
                  borderColor: tokens.surface.glassBorder,
                },
              ]}
              onPress={() => onToggleWishlist(item.id)}
              activeOpacity={0.7}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`${isWished ? 'Remove from' : 'Add to'} wishlist: ${item.name}`}
            >
              <SvkIcon
                name={isWished ? 'heartFilled' : 'heart'}
                size={15}
                color={isWished ? tokens.brand.rose : tokens.content.tertiary}
              />
            </TouchableOpacity>
          </View>

          <View
            pointerEvents="none"
            style={{
              height: 2,
              backgroundColor: catAccent.accent,
              opacity: 0.72,
            }}
          />

          <View style={cardStyles.body}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              {dietaryType ? <DietaryBadge type={dietaryType} size={12} /> : null}
              <Text
                style={[
                  cardStyles.name,
                  { color: tokens.content.primary, flex: 1 },
                ]}
                numberOfLines={2}
              >
                {item.name}
              </Text>
            </View>
            <Text
              style={[cardStyles.unit, { color: tokens.content.tertiary }]}
              numberOfLines={1}
            >
              {item.base_unit || item.unit || item.weight || ''}
            </Text>

            <View style={cardStyles.priceRow}>
              <Text
                style={[cardStyles.price, { color: tokens.content.brand }]}
              >
                ₹{price.toFixed(0)}
              </Text>
              {mrp > price && (
                <Text
                  style={[cardStyles.mrp, { color: tokens.content.tertiary }]}
                >
                  ₹{mrp.toFixed(0)}
                </Text>
              )}
            </View>

            {inStock && (
              <View style={cardStyles.actionRow}>
                <View style={cardStyles.actionLeft}>
                  {qty === 0 ? (
                    <TouchableOpacity
                      style={[
                        cardStyles.addBtn,
                        { backgroundColor: tokens.brand.primary },
                      ]}
                      onPress={() => onAdd(item.id)}
                      activeOpacity={0.85}
                    >
                      <Text style={cardStyles.addTxt}>+ Add</Text>
                    </TouchableOpacity>
                  ) : (
                    <View
                      style={[
                        cardStyles.stepper,
                        { backgroundColor: tokens.brand.primary },
                      ]}
                    >
                      <TouchableOpacity
                        style={cardStyles.stepBtn}
                        onPress={() => onDecrease(item.id)}
                      >
                        <SvkIcon name="minus" size={11} color="#FFFFFF" />
                      </TouchableOpacity>
                      <Text style={cardStyles.stepQty}>{qty}</Text>
                      <TouchableOpacity
                        style={cardStyles.stepBtn}
                        onPress={() => onIncrease(item.id)}
                      >
                        <SvkIcon name="plus" size={11} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                <View style={cardStyles.actionRight}>
                  <TouchableOpacity
                    style={[
                      cardStyles.buyBtn,
                      { backgroundColor: tokens.brand.gold },
                    ]}
                    onPress={() => onBuy(item.id)}
                    activeOpacity={0.85}
                  >
                    <Text style={cardStyles.buyTxt}>Buy</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </ScalePressable>
    );
  },
);

export const CategoryScreen = ({ route }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark } = useTheme();
  const {
    width: screenWidth,
    isTablet,
    maxContentWidth,
    cellWidth,
    contentPadding,
  } = useResponsive();
  const navigation = useNavigation<any>();
  const { showTabBar } = useTabBar();

  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<any | null>(null);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [sort, setSort] = useState<SortKey>('default');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const productsReqSeqRef = React.useRef(0);
  const detailReqSeqRef = React.useRef(0);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [wishlistProductIds, setWishlistProductIds] = useState<Set<number>>(
    new Set(),
  );

  const [detailVisible, setDetailVisible] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailProduct, setDetailProduct] = useState<ApiProductDetail | null>(
    null,
  );

  const sidebarWidth = isTablet ? 116 : 78;
  const productAreaWidth = screenWidth - sidebarWidth;
  const productCols =
    productAreaWidth >= 680 ? 4 : productAreaWidth >= 430 ? 3 : 2;
  const cardWidth = cellWidth(productAreaWidth, productCols, SPACING.sm, 8);
  const floatingBarMaxWidth = Math.min(screenWidth - 32, maxContentWidth);

  const loadCategories = useCallback(async () => {
    try {
      const cats = await fetchCategories();
      const filtered = cats.filter((c: any) => c.status !== false);
      setAllCategories(filtered);

      const paramCat = route?.params?.category;
      const paramCatId = route?.params?.categoryId;
      if (paramCat) {
        setActiveCategory(paramCat);
      } else if (paramCatId) {
        const match = filtered.find(
          (c: any) => Number(c.id) === Number(paramCatId),
        );
        setActiveCategory(match ?? filtered[0] ?? null);
      } else {
        setActiveCategory((prev: any) => prev ?? filtered[0] ?? null);
      }
    } catch {
      if (__DEV__) {
        console.warn('loadCategories error');
      }
    }
  }, [route?.params?.category, route?.params?.categoryId]);

  const loadCart = useCallback(async () => {
    try {
      const raw = await fetchApiCart();
      if (raw) {
        const mapped = raw.map((rawItem: any) => {
          const product = rawItem.product ?? rawItem.Product ?? rawItem;
          const prodId = Number(
            product.id ??
              product.Id ??
              rawItem.product_id ??
              rawItem.ProductId ??
              rawItem.id,
          );
          return {
            cartItemId: rawItem.id ?? rawItem.Id,
            id: prodId,
            name: product.name ?? rawItem.name ?? 'Product',
            price: parseFloat(product.price ?? rawItem.price ?? '0') || 0,
            quantity: Number(rawItem.quantity ?? rawItem.Quantity ?? 1),
          };
        });
        setCartItems(mapped);
      }
    } catch {
      if (__DEV__) {
        console.warn('loadCart error');
      }
    }
  }, []);

  const loadWishlist = useCallback(async () => {
    try {
      const dataList = await fetchMyWishlist();
      if (dataList) {
        const ids = dataList.map((item: any) => {
          const product = item.product ?? item.Product ?? item;
          return Number(
            product.id ??
              product.Id ??
              item.product_id ??
              item.ProductId ??
              item.id,
          );
        });
        setWishlistProductIds(new Set(ids));
      }
    } catch {
      if (__DEV__) {
        console.warn('loadWishlist error');
      }
    }
  }, []);

  useEffect(() => {
    const mapRaw = (raw: any[]) =>
      raw.map((rawItem: any) => {
        const product = rawItem.product ?? rawItem.Product ?? rawItem;
        const prodId = Number(
          product.id ??
            product.Id ??
            rawItem.product_id ??
            rawItem.ProductId ??
            rawItem.id,
        );
        return {
          cartItemId: rawItem.id ?? rawItem.Id,
          id: prodId,
          name: product.name ?? rawItem.name ?? 'Product',
          price: parseFloat(product.price ?? rawItem.price ?? '0') || 0,
          quantity: Number(rawItem.quantity ?? rawItem.Quantity ?? 1),
        };
      });

    const unsubCart = subscribeCartUpdates(raw => {
      if (Array.isArray(raw)) setCartItems(mapRaw(raw));
    });
    const unsubWish = subscribeWishlistUpdates(dataList => {
      if (Array.isArray(dataList)) {
        const ids = dataList.map((item: any) => {
          const product = item.product ?? item.Product ?? item;
          return Number(
            product.id ??
              product.Id ??
              item.product_id ??
              item.ProductId ??
              item.id,
          );
        });
        setWishlistProductIds(new Set(ids));
      }
    });
    return () => {
      unsubCart();
      unsubWish();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      showTabBar();
      loadCategories();
      loadCart();
      loadWishlist();
    }, [showTabBar, loadCategories, loadCart, loadWishlist]),
  );

  const loadProducts = useCallback(async () => {
    if (!activeCategory) return;
    const seq = ++productsReqSeqRef.current;
    setLoadingProducts(true);
    try {
      const data = await fetchProductsByCategory(
        activeCategory.id,
        activeCategory.name,
      );
      if (seq === productsReqSeqRef.current) {
        setProducts(Array.isArray(data) ? data : []);
      }
    } finally {
      if (seq === productsReqSeqRef.current) {
        setLoadingProducts(false);
      }
    }
  }, [activeCategory]);

  useEffect(() => {
    if (activeCategory) loadProducts();
  }, [activeCategory, loadProducts]);

  const toggleWish = useCallback(
    async (id: number) => {
      const targetId = Number(id);
      const isWished = wishlistProductIds.has(targetId);
      const access = await authorizeClientFlow(
        'Wishlist',
        isWished ? 'DELETE' : 'CREATE',
        { requireAuth: true },
      );
      if (!access.allowed) {
        Toast.show(
          access.reason || 'Please sign in to save items to Wishlist.',
          { duration: Toast.durations.SHORT },
        );
        return;
      }

      setWishlistProductIds(prev => {
        const next = new Set(prev);
        if (isWished) next.delete(targetId);
        else next.add(targetId);
        return next;
      });

      const finalState = await toggleWishlist(targetId, isWished);
      const succeeded = isWished ? finalState === false : finalState === true;
      if (succeeded) {
        Toast.show(isWished ? 'Removed from Wishlist' : 'Saved to Wishlist', {
          duration: Toast.durations.SHORT,
        });
      } else {
        setWishlistProductIds(prev => {
          const rollback = new Set(prev);
          if (isWished) rollback.add(targetId);
          else rollback.delete(targetId);
          return rollback;
        });
        Toast.show('Could not update Wishlist right now.', {
          duration: Toast.durations.SHORT,
        });
      }
    },
    [wishlistProductIds],
  );

  const handleAddToCart = async (id: number, variantObj?: any) => {
    const targetId = Number(id);
    const productObj =
      products.find(p => Number(p.id) === targetId) ||
      (detailProduct && Number(detailProduct.id) === targetId
        ? detailProduct
        : undefined);
    if (productObj && !resolveProductStock(productObj, variantObj).canPurchase) {
      Toast.show('This product is currently out of stock.', {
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
    const success = await addToApiCart(targetId, 1, productObj, variantObj);
    if (success) {
      loadCart();
    } else {
      const err = getLastCartError();
      if (err?.message) {
        Toast.show(err.message, { duration: Toast.durations.SHORT });
      }
    }
  };

  const handleBuy = async (id: number) => {
    const targetId = Number(id);
    const productObj = products.find(p => Number(p.id) === targetId);
    if (productObj && !resolveProductStock(productObj).canPurchase) {
      Toast.show('This product is currently out of stock.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const access = await authorizeClientFlow('Orders', 'CREATE', {
      requireAuth: true,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Please sign in to place an order.', {
        duration: Toast.durations.SHORT,
      });
      if (access.code === 'AUTH_REQUIRED') {
        navigation.navigate('Login');
      }
      return;
    }
    const existing = cartItems.find(c => Number(c.id) === targetId);
    if (!existing) {
      const ok = await addToApiCart(targetId, 1, productObj);
      if (!ok) {
        const err = getLastCartError();
        Toast.show(err?.message || 'Could not add item to Cart.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      await loadCart();
    }
    navigation.navigate('PlaceOrder');
  };

  const handleQuantityIncrease = async (id: number, variantObj?: any) => {
    const access = await authorizeClientFlow('Cart', 'UPDATE', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Cart update is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const targetId = Number(id);
    const productObj =
      products.find(p => Number(p.id) === targetId) ||
      (detailProduct && Number(detailProduct.id) === targetId
        ? detailProduct
        : undefined);
    const existing = cartItems.find(c => Number(c.id) === targetId);
    if (existing) {
      const ok = await addToApiCart(targetId, 1, productObj, variantObj);
      if (!ok) {
        const err = getLastCartError();
        if (err?.message) {
          Toast.show(err.message, { duration: Toast.durations.SHORT });
        }
        return;
      }
      loadCart();
    }
  };

  const handleQuantityDecrease = async (id: number) => {
    const targetId = Number(id);
    const existing = cartItems.find(c => Number(c.product_id ?? c.id) === targetId);
    if (existing) {
      const access = await authorizeClientFlow(
        'Cart',
        existing.quantity <= 1 ? 'DELETE' : 'UPDATE',
        { requireAuth: false },
      );
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      if (existing.quantity <= 1) {
        await removeFromApiCart(targetId);
      } else {
        await addToApiCart(targetId, -1, existing);
      }
      loadCart();
    }
  };

  const openProductDetail = async (id: number) => {
    const seq = ++detailReqSeqRef.current;
    const localProd = products.find(p => Number(p.id) === Number(id));
    if (localProd) {
      const localGallery = extractImageGallery(localProd, 'product');
      const localVideos = extractVideoList(localProd);
      setDetailProduct({
        ...(localProd as any),
        image: localGallery[0] || localProd.image,
        images: localGallery,
        video: localVideos[0] ?? (localProd as any).video ?? null,
        videos: localVideos,
      });
      setDetailLoading(false);
    } else {
      setDetailProduct(null);
      setDetailLoading(true);
    }
    setDetailVisible(true);
    try {
      const detail = await fetchProductDetail(id);
      if (seq !== detailReqSeqRef.current) return;
      if (detail) {
        const mergedSource = { ...(localProd as any), ...detail };
        const mergedGallery = extractImageGallery(mergedSource, 'product');
        const mergedVideos = extractVideoList(mergedSource);
        setDetailProduct({
          ...mergedSource,
          image: mergedGallery[0] || detail.image || localProd?.image,
          images: mergedGallery,
          video: mergedVideos[0] ?? detail.video ?? (localProd as any)?.video ?? null,
          videos: mergedVideos,
        });
      }
    } finally {
      if (seq === detailReqSeqRef.current) {
        setDetailLoading(false);
      }
    }
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];
    if (dietaryFilter !== 'all') {
      result = result.filter(p => resolveDietaryType(p) === dietaryFilter);
    }
    if (sort === 'stock') {
      result = result.filter(p => (p.stock_in_hand ?? 1) > 0);
    } else if (sort === 'price_lh') {
      result.sort(
        (a, b) => (parseFloat(a.price) || 0) - (parseFloat(b.price) || 0),
      );
    } else if (sort === 'price_hl') {
      result.sort(
        (a, b) => (parseFloat(b.price) || 0) - (parseFloat(a.price) || 0),
      );
    }
    return result;
  }, [products, sort, dietaryFilter]);

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );
  const totalCartPrice = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <MovingBackground style={styles.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      {/* Header Bar */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 8, 14),
            paddingHorizontal: contentPadding,
            backgroundColor: tokens.surface.glassStrong,
            borderBottomColor: tokens.surface.glassBorder,
          },
        ]}
      >
        <View style={styles.headerTitleRow}>
          <Text style={[styles.headerTitle, { color: tokens.content.primary }]}>
            Explore Category
          </Text>
          <View style={styles.headerActions}>
            <ThemeTogglePill compact />
            <Pressable
              onPress={() => navigation.navigate('Search')}
              style={[
                styles.searchIconBtn,
                { backgroundColor: tokens.brand.primarySoft },
              ]}
            >
              <SvkIcon name="search" size={18} color={tokens.brand.primary} />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Main Dual-Column Body */}
      <View style={styles.mainBody}>
        <View
          style={[
            styles.sidebar,
            {
              width: sidebarWidth,
              backgroundColor: tokens.surface.glass,
              borderRightColor: tokens.border.subtle,
            },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sidebarContent}
          >
            {allCategories.map(cat => {
              const isActive = activeCategory?.id === cat.id;
              const catImgUri = buildImageUrl(
                cat.image || cat.category_image || cat.ImagePath,
                cat.name,
                'category',
              );
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setActiveCategory(cat)}
                  style={[
                    styles.sidebarItem,
                    isActive && {
                      backgroundColor: tokens.brand.primarySoft,
                      borderLeftColor: tokens.brand.primary,
                    },
                  ]}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.sidebarThumbRing,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: isActive
                          ? tokens.brand.gold
                          : tokens.surface.glassBorder,
                      },
                    ]}
                  >
                    <BlurhashImage
                      category={cat.name}
                      fallbackType="category"
                      fallbackUri={getFallbackImage(cat.name, 'category')}
                      source={{ uri: catImgUri }}
                      style={styles.sidebarThumbImg}
                      resizeMode="cover"
                    />
                  </View>
                  <Text
                    style={[
                      styles.sidebarLabel,
                      {
                        color: isActive
                          ? tokens.content.brand
                          : tokens.content.secondary,
                      },
                      isActive && { fontWeight: '800' },
                    ]}
                    numberOfLines={2}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.productPanel}>
          {activeCategory && (
            <View style={styles.categoryBanner}>
              <View style={styles.categoryBannerHeader}>
                <View
                  style={[
                    styles.bannerCatThumbWrap,
                    { borderColor: tokens.border.gold },
                  ]}
                >
                  <BlurhashImage
                    category={activeCategory.name}
                    fallbackType="category"
                    fallbackUri={getFallbackImage(
                      activeCategory.name,
                      'category',
                    )}
                    source={{
                      uri: buildImageUrl(
                        activeCategory.image ||
                          activeCategory.category_image ||
                          activeCategory.ImagePath,
                        activeCategory.name,
                        'category',
                      ),
                    }}
                    style={styles.bannerCatThumbImg}
                    resizeMode="cover"
                  />
                </View>
                <View style={styles.bannerCatMeta}>
                  <Text
                    style={[
                      styles.categoryBannerTitle,
                      { color: tokens.content.primary },
                    ]}
                  >
                    {activeCategory.name}
                  </Text>
                  <Text
                    style={[
                      styles.categoryBannerCount,
                      { color: tokens.content.tertiary },
                    ]}
                  >
                    {filteredProducts.length} Curated Items Available
                  </Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterRail}
                contentContainerStyle={{ alignItems: 'center', gap: 6 }}
              >
                <DietaryFilterPills
                  value={dietaryFilter}
                  onChange={setDietaryFilter}
                />
                {FILTER_CHIPS.map(chip => {
                  const activeCatAccent = resolveCategoryAccent(
                    activeCategory?.name,
                  );
                  return (
                    <TouchableOpacity
                      key={chip.key}
                      onPress={() => setSort(chip.key as SortKey)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={`Sort by ${chip.label}`}
                      accessibilityState={{ selected: sort === chip.key }}
                      style={[
                        styles.filterChip,
                        {
                          backgroundColor: tokens.surface.glassStrong,
                          borderColor: tokens.surface.glassBorder,
                        },
                        sort === chip.key && {
                          backgroundColor: activeCatAccent.accent,
                          borderColor: activeCatAccent.accent,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          { color: tokens.content.secondary },
                          sort === chip.key && {
                            color: '#FFFFFF',
                            fontWeight: '800',
                          },
                        ]}
                      >
                        {chip.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {loadingProducts ? (
            <View style={styles.loadingGrid}>
              {[1, 2, 3, 4].map(n => (
                <View key={n} style={{ width: cardWidth, marginBottom: 10 }}>
                  <SkeletonState width="100%" height={180} radius="lg" />
                </View>
              ))}
            </View>
          ) : filteredProducts.length > 0 ? (
            <FlatList
              key={`cat-cols-${productCols}`}
              data={filteredProducts}
              numColumns={productCols}
              columnWrapperStyle={{ gap: 8 }}
              keyExtractor={item => String(item.id)}
              contentContainerStyle={[
                styles.gridContent,
                { paddingBottom: insets.bottom + 150 },
              ]}
              renderItem={({ item, index }) => {
                const cartMatch = cartItems.find(c => c.id === item.id);
                const qty = cartMatch ? cartMatch.quantity : 0;
                const isWished = wishlistProductIds.has(item.id);
                const cardNode = (
                  <ProductCard
                    item={item}
                    qty={qty}
                    isWished={isWished}
                    cardWidth={cardWidth}
                    onAdd={handleAddToCart}
                    onBuy={handleBuy}
                    onIncrease={handleQuantityIncrease}
                    onDecrease={handleQuantityDecrease}
                    onPress={openProductDetail}
                    onToggleWishlist={toggleWish}
                  />
                );
                return index < 8 ? (
                  <FadeInSlideView
                    delay={index * 32}
                    direction="up"
                    distance={14}
                    duration={300}
                  >
                    {cardNode}
                  </FadeInSlideView>
                ) : (
                  cardNode
                );
              }}
            />
          ) : (
            <EmptyState
              icon="bag"
              title="Category Currently Empty"
              subtitle="Select another category to explore our curated collection."
            />
          )}
        </View>
      </View>

      {/* One-UI Right-Hand Thumb-Arc Search FAB */}
      <Pressable
        onPress={() => navigation.navigate('Search')}
        accessibilityRole="button"
        accessibilityLabel="Quick search products"
        hitSlop={6}
        style={({ pressed }) => [
          {
            position: 'absolute',
            right: 16,
            bottom:
              totalCartCount > 0
                ? Math.max(insets.bottom + 148, 158)
                : Math.max(insets.bottom + 84, 94),
            width: 48,
            height: 48,
            borderRadius: 24,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tokens.brand.primary,
            elevation: 10,
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.28,
            shadowRadius: 12,
            zIndex: 50,
            transform: [{ scale: pressed ? 0.94 : 1 }],
          },
        ]}
      >
        <SvkIcon name="search" size={20} color="#FFFFFF" />
      </Pressable>

      {totalCartCount > 0 && (
        <View
          style={[
            styles.floatingCartBarWrap,
            { bottom: Math.max(insets.bottom + 76, 86) },
          ]}
        >
          <View
            style={[styles.floatingCartBar, { width: floatingBarMaxWidth }]}
          >
            <LinearGradient
              colors={tokens.gradients.primary}
              style={styles.floatingCartGradient}
            >
              <View>
                <Text style={styles.floatingCartQty}>
                  {totalCartCount} Items in Cart
                </Text>
                <Text style={styles.floatingCartPrice}>
                  ₹{totalCartPrice.toFixed(2)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => navigation.navigate('Cart')}
                style={styles.floatingCartBtn}
              >
                <Text style={styles.floatingCartBtnText}>View Cart →</Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        </View>
      )}

      {detailProduct && (
        <ApiProductDetailModal
          visible={detailVisible}
          onClose={() => setDetailVisible(false)}
          productDetail={detailProduct}
          loading={detailLoading}
          qty={cartItems.find(c => Number(c.id) === Number(detailProduct.id))?.quantity || 0}
          cartItems={cartItems}
          onAdd={(_id, variant) => handleAddToCart(detailProduct.id, variant)}
          onIncrease={(_id, variant) =>
            handleQuantityIncrease(detailProduct.id, variant)
          }
          onDecrease={() => handleQuantityDecrease(detailProduct.id)}
          onViewCart={() => {
            setDetailVisible(false);
            navigation.navigate('Cart');
          }}
        />
      )}
    </MovingBackground>
  );
};

export default CategoryScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    ...TYPOGRAPHY.headingM,
    fontWeight: '800',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBody: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    borderRightWidth: 1,
  },
  sidebarContent: {
    paddingVertical: SPACING.xs,
    paddingBottom: 120,
  },
  sidebarItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: 4,
    borderLeftWidth: 3,
    borderLeftColor: 'transparent',
  },
  sidebarThumbRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    overflow: 'hidden',
    marginBottom: 5,
  },
  sidebarThumbImg: {
    width: '100%',
    height: '100%',
  },
  sidebarLabel: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    fontSize: 10.5,
  },
  productPanel: { flex: 1 },
  categoryBanner: { padding: SPACING.sm },
  categoryBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerCatThumbWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  bannerCatThumbImg: {
    width: '100%',
    height: '100%',
  },
  bannerCatMeta: {
    flex: 1,
    minWidth: 0,
  },
  categoryBannerTitle: {
    ...TYPOGRAPHY.headingS,
    fontWeight: '800',
  },
  categoryBannerCount: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  filterRail: { marginTop: SPACING.xs },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 6,
  },
  filterChipText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  loadingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: SPACING.sm,
    gap: 8,
  },
  gridContent: {
    padding: SPACING.sm,
    gap: 8,
  },
  floatingCartBarWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  floatingCartBar: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  floatingCartGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
  },
  floatingCartQty: {
    ...TYPOGRAPHY.caption,
    color: '#E2E8F0',
  },
  floatingCartPrice: {
    ...TYPOGRAPHY.title,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  floatingCartBtn: {
    backgroundColor: '#F6C453',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 3,
    borderRadius: 14,
  },
  floatingCartBtnText: {
    ...TYPOGRAPHY.caption,
    color: '#0B1220',
    fontWeight: '800',
  },
});

const cardStyles = StyleSheet.create({
  root: {
    borderRadius: 15,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 4,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  imgBox: {
    width: '100%',
    height: 94,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  multiPhotoPill: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(4, 8, 20, 0.78)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  multiPhotoText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  discountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    elevation: 3,
  },
  discountText: {
    color: '#050816',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  oosOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 22, 0.80)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  oosLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  heartBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  body: { padding: 8 },
  name: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    fontSize: 11.5,
    lineHeight: 15,
    height: 30,
  },
  unit: {
    ...TYPOGRAPHY.caption,
    fontSize: 9.5,
    marginVertical: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 2,
    marginBottom: 6,
  },
  price: {
    ...TYPOGRAPHY.bodyS,
    fontSize: 13.5,
    fontWeight: '900',
  },
  mrp: {
    ...TYPOGRAPHY.caption,
    fontSize: 9.5,
    textDecorationLine: 'line-through',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  actionLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  actionRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  addBtn: {
    width: '100%',
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTxt: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  buyBtn: {
    width: '100%',
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyTxt: {
    color: '#050816',
    fontSize: 10.5,
    fontWeight: '900',
  },
  stepper: {
    width: '100%',
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    paddingHorizontal: 3,
  },
  stepBtn: {
    paddingHorizontal: 5,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTxt: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  stepQty: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    textAlign: 'center',
  },
});
