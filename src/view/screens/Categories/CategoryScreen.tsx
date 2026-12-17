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
  fetchApiCart,
  fetchCategories,
  fetchMyWishlist,
  fetchProductDetail,
  fetchProductsByCategory,
  removeFromApiCart,
  subscribeCartUpdates,
  subscribeWishlistUpdates,
  toggleWishlist,
} from '../../../shared/services/main-service';
import Toast from 'react-native-root-toast';
import { useTabBar } from '../../../shared/context/TabBarContext';
import ApiProductDetailModal, {
  ApiProductDetail,
} from '../../elements/ApiProductDetailModal';
import LinearGradient from 'react-native-linear-gradient';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { ProductCardSkeleton } from '../../../design-system/components/SkeletonState';
import { EmptyState } from '../../../design-system/components/EmptyState';
import { MovingBackground } from '../../elements/MovingBackground';
import {
  FadeInSlideView,
  ScalePressable,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import { TYPOGRAPHY } from '../../../design-system/tokens/typography';
import { SPACING } from '../../../design-system/tokens/spacing';
import {
  buildImageGallery,
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import { AddToCartButton } from '../../../design-system/components/AddToCartButton';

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

    const inStock = (item.stock_in_hand ?? 1) > 0;
    const price = parseFloat(item.price) || 0;
    const mrp = parseFloat(item.compare_at_price || item.mrp) || 0;
    const discount =
      mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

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
            >
              <SvkIcon
                name={isWished ? 'heartFilled' : 'heart'}
                size={15}
                color={isWished ? tokens.brand.rose : tokens.content.tertiary}
              />
            </TouchableOpacity>
          </View>

          <View style={cardStyles.body}>
            <Text
              style={[cardStyles.name, { color: tokens.content.primary }]}
              numberOfLines={2}
            >
              {item.name}
            </Text>
            <Text
              style={[cardStyles.unit, { color: tokens.content.tertiary }]}
              numberOfLines={1}
            >
              {item.unit || item.weight || 'SVK Certified'}
            </Text>

            <View style={cardStyles.priceRow}>
              <View>
                <Text
                  style={[cardStyles.price, { color: tokens.content.brand }]}
                >
                  ₹{price.toFixed(2)}
                </Text>
                {mrp > price && (
                  <Text
                    style={[cardStyles.mrp, { color: tokens.content.tertiary }]}
                  >
                    ₹{mrp.toFixed(2)}
                  </Text>
                )}
              </View>

              <AddToCartButton
                variant="compact"
                quantity={qty}
                inStock={inStock}
                onAdd={() => onAdd(item.id)}
                onIncrement={() => onIncrease(item.id)}
                onDecrement={() => onDecrease(item.id)}
                showFloatingFeedback={false}
                addAccessibilityLabel={`Add ${item.name} to cart`}
                decrementAccessibilityLabel={`Decrease quantity of ${item.name}`}
              />
            </View>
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
    setLoadingProducts(true);
    try {
      const data = await fetchProductsByCategory(
        activeCategory.id,
        activeCategory.name,
      );
      setProducts(data);
    } finally {
      setLoadingProducts(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    if (activeCategory) loadProducts();
  }, [activeCategory, loadProducts]);

  const handleBuyNowFromDetail = async (
    product: ApiProductDetail,
    selectedVariant?: any,
    desiredQty = 1,
  ) => {
    const qtyToUse = Math.max(1, Number(desiredQty) || 1);
    const targetId = Number(product.id);
    const unitPrice = selectedVariant
      ? parseFloat(String(selectedVariant.Price ?? '0')) || 0
      : parseFloat(String(product.price ?? '0')) || 0;
    const buyNowItem = {
      id: targetId,
      name: product.name,
      title: product.name,
      price: unitPrice,
      image: product.image,
      images: product.images,
      category: product.category,
      unit: product.base_unit || product.unit || '',
      quantity: qtyToUse,
      variantId: selectedVariant?.Id ?? null,
      variantLabel:
        selectedVariant?.ProductAttributeValue?.Name ||
        selectedVariant?.ProductAttribute?.Name ||
        null,
      barcode: selectedVariant?.Barcode || product.barcode || '',
    };
    setDetailVisible(false);
    navigation.navigate('PlaceOrder', { buyNowItem });
  };

  const toggleWish = useCallback(
    async (id: number) => {
      const targetId = Number(id);
      const isWished = wishlistProductIds.has(targetId);
      setWishlistProductIds(prev => {
        const next = new Set(prev);
        if (isWished) next.delete(targetId);
        else next.add(targetId);
        return next;
      });

      const success = await toggleWishlist(targetId, isWished);
      if (success) {
        Toast.show(isWished ? 'Removed from Wishlist' : 'Saved to Wishlist ♥', {
          duration: Toast.durations.SHORT,
        });
      }
    },
    [wishlistProductIds],
  );

  const handleAddToCart = async (id: number) => {
    const targetId = Number(id);
    const productObj = products.find(p => Number(p.id) === targetId);
    const success = await addToApiCart(targetId, 1, productObj);
    if (success) {
      Toast.show('Item added to Cart', { duration: Toast.durations.SHORT });
      loadCart();
    }
  };

  const handleQuantityIncrease = async (id: number) => {
    const targetId = Number(id);
    const productObj = products.find(p => Number(p.id) === targetId);
    const existing = cartItems.find(c => Number(c.id) === targetId);
    if (existing) {
      await addToApiCart(targetId, 1, productObj);
      loadCart();
    }
  };

  const handleQuantityDecrease = async (id: number) => {
    const targetId = Number(id);
    const existing = cartItems.find(c => Number(c.id) === targetId);
    if (existing) {
      if (existing.quantity <= 1) {
        await removeFromApiCart(existing.cartItemId || targetId, targetId);
      } else {
        await addToApiCart(targetId, -1);
      }
      loadCart();
    }
  };

  const openProductDetail = async (id: number) => {
    const localProd = products.find(p => Number(p.id) === Number(id));
    const localGallery = localProd
      ? extractImageGallery(localProd, 'product')
      : [];
    if (localProd) {
      setDetailProduct({
        ...(localProd as any),
        stock_in_hand: localProd.stock_in_hand ?? localProd.stock ?? 50,
        image: localGallery[0] || localProd.image,
        images: localGallery,
      });
      setDetailLoading(false);
    } else {
      setDetailProduct(null);
      setDetailLoading(true);
    }
    setDetailVisible(true);
    try {
      const detail = await fetchProductDetail(id);
      if (detail) {
        const mergedGallery = buildImageGallery(
          [
            detail.image,
            ...(Array.isArray(detail.images) ? detail.images : []),
            ...extractImageGallery(detail, 'product'),
            ...localGallery,
          ],
          detail.name || localProd?.name,
          'product',
          detail.category || localProd?.category,
        );
        setDetailProduct({
          ...(localProd || {}),
          ...detail,
          stock_in_hand:
            detail.stock_in_hand ??
            detail.stock ??
            localProd?.stock_in_hand ??
            50,
          image: mergedGallery[0] || detail.image,
          images: mergedGallery,
        });
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];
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
  }, [products, sort]);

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
              >
                {FILTER_CHIPS.map(chip => (
                  <TouchableOpacity
                    key={chip.key}
                    onPress={() => setSort(chip.key as SortKey)}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: tokens.surface.glassStrong,
                        borderColor: tokens.surface.glassBorder,
                      },
                      sort === chip.key && {
                        backgroundColor: tokens.brand.primary,
                        borderColor: tokens.brand.primary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        { color: tokens.content.secondary },
                        sort === chip.key && {
                          color: tokens.brand.onPrimary,
                          fontWeight: '800',
                        },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {loadingProducts ? (
            <View style={styles.loadingGrid}>
              {[1, 2, 3, 4].map(n => (
                <View key={n} style={{ marginBottom: 10 }}>
                  <ProductCardSkeleton width={cardWidth} imageHeight={112} />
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
          qty={cartItems.find(c => c.id === detailProduct.id)?.quantity || 0}
          isWishlisted={wishlistProductIds.has(Number(detailProduct.id))}
          related={products}
          onSelectRelated={openProductDetail}
          onAdd={() => handleAddToCart(detailProduct.id)}
          onIncrease={() => handleQuantityIncrease(detailProduct.id)}
          onDecrease={() => handleQuantityDecrease(detailProduct.id)}
          onBuyNow={handleBuyNowFromDetail}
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
    shadowColor: '#2563EB',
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
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
    marginBottom: 4,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  imgBox: {
    width: '100%',
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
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
  body: { padding: 10 },
  name: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    fontSize: 12,
    lineHeight: 16,
    height: 32,
  },
  unit: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    marginVertical: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  price: {
    ...TYPOGRAPHY.bodyS,
    fontWeight: '900',
  },
  mrp: {
    ...TYPOGRAPHY.caption,
    fontSize: 9.5,
    textDecorationLine: 'line-through',
  },
});
