import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  StatusBar,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import {
  extractImageGallery,
  extractVideoList,
  fetchAllProductsComplete,
  fetchCategories,
  fetchProductDetail,
  fetchApiCart,
  addToApiCart,
  getLastCartError,
  removeFromApiCart,
} from '../../../shared/services/main-service';
import {
  resolveProductPricing,
  resolveProductStock,
} from '../../../shared/utils/productUtils';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import ApiProductDetailModal, {
  ApiProductDetail,
} from '../../elements/ApiProductDetailModal';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { resolveCategoryAccent } from '../../../design-system/tokens/colors';
import {
  DietaryBadge,
  resolveDietaryType,
} from '../../../design-system/components/DietaryBadge';
import { MovingBackground } from '../../elements/MovingBackground';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { EmptyState } from '../../../design-system/components/EmptyState';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import {
  FadeInSlideView,
  ScalePressable,
  ThemeTogglePill,
} from '../../../design-system/components/AnimatedPrimitives';
import Toast from 'react-native-root-toast';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';

const GUTTER = 12;
const RECENT_KEY = 'recent_searches';
const MAX_RECENT = 8;

const getPriceInfo = (item: any) => {
  if (item.product_type === 'variant' && item.variants?.length > 0) {
    const prices = item.variants
      .map((v: any) => resolveProductPricing(item, v).sellingPrice)
      .filter((p: number) => p > 0);
    if (prices.length > 0) return { price: Math.min(...prices) };
  }
  return { price: resolveProductPricing(item).sellingPrice };
};

const getDiscountPercent = (item: any) =>
  resolveProductPricing(item).discountPercent;

const ProductCard = React.memo(
  ({
    item,
    qty,
    cardWidth,
    onAdd,
    onIncrease,
    onDecrease,
    onPress,
    onBuy,
  }: {
    item: any;
    qty: number;
    cardWidth: number;
    onAdd: (id: number) => void;
    onIncrease: (id: number) => void;
    onDecrease: (id: number) => void;
    onPress: (id: number) => void;
    onBuy: (id: number) => void;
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

    const pricing = resolveProductPricing(item);
    const inStock = resolveProductStock(item).canPurchase;
    const { price } = getPriceInfo(item);
    const discount = pricing.discountPercent;
    const mrp = pricing.originalPrice ?? 0;
    const dietaryType = useMemo(() => resolveDietaryType(item), [item]);
    const catAccent = useMemo(
      () => resolveCategoryAccent(item.category || item.name),
      [item.category, item.name],
    );

    return (
      <ScalePressable scaleTo={0.975} onPress={() => onPress(item.id)}>
        <View
          style={[
            card.root,
            {
              width: cardWidth,
              backgroundColor: tokens.surface.glassStrong,
              borderColor: tokens.surface.glassBorder,
            },
          ]}
        >
          <View
            style={[
              card.imgBox,
              { backgroundColor: isDark ? '#0A1229' : '#EEF2FA' },
            ]}
          >
            {discount > 0 && (
              <View
                style={[
                  card.discountBadge,
                  { backgroundColor: tokens.brand.gold },
                ]}
              >
                <Text style={card.discountText}>{discount}% OFF</Text>
              </View>
            )}
            <BlurhashImage
              category={item.category || item.name}
              fallbackUri={fallbackUri}
              source={{ uri: imgSrc }}
              style={card.img}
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
              <View style={card.multiBadge}>
                <Text style={card.multiBadgeText}>
                  {imgIdx + 1}/{galleryUrls.length}
                </Text>
              </View>
            )}
            {!inStock && (
              <View style={card.oosOverlay}>
                <Text style={card.oosLabel}>Out of Stock</Text>
              </View>
            )}
          </View>
          <View
            pointerEvents="none"
            style={{
              height: 2,
              backgroundColor: catAccent.accent,
              opacity: 0.72,
              marginBottom: 4,
            }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {dietaryType ? <DietaryBadge type={dietaryType} size={12} /> : null}
            <Text
              style={[card.name, { color: tokens.content.primary, flex: 1 }]}
              numberOfLines={2}
            >
              {item.name}
            </Text>
          </View>
          <Text style={[card.unit, { color: tokens.content.tertiary }]}>
            {item.base_unit || item.unit || item.weight || ''}
          </Text>
          <View style={card.priceRow}>
            <Text style={[card.price, { color: tokens.content.brand }]}>
              ₹{price.toLocaleString('en-IN')}
            </Text>
            {mrp > price && (
              <Text style={[card.mrp, { color: tokens.content.tertiary }]}>
                ₹{mrp.toLocaleString('en-IN')}
              </Text>
            )}
          </View>
          {inStock ? (
            <View style={card.actionRow}>
              <View style={card.actionLeft}>
                {qty === 0 ? (
                  <TouchableOpacity
                    style={[
                      card.addBtn,
                      { backgroundColor: tokens.brand.primary },
                    ]}
                    onPress={() => onAdd(item.id)}
                    activeOpacity={0.82}
                  >
                    <Text style={card.addTxt}>+ Add</Text>
                  </TouchableOpacity>
                ) : (
                  <View
                    style={[
                      card.stepper,
                      { backgroundColor: tokens.brand.primary },
                    ]}
                  >
                    <TouchableOpacity
                      style={card.stepBtn}
                      onPress={() => onDecrease(item.id)}
                    >
                      <Text style={card.stepTxt}>−</Text>
                    </TouchableOpacity>
                    <Text style={card.stepQty}>{qty}</Text>
                    <TouchableOpacity
                      style={card.stepBtn}
                      onPress={() => onIncrease(item.id)}
                    >
                      <Text style={card.stepTxt}>+</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              <View style={card.actionRight}>
                <TouchableOpacity
                  style={[card.buyBtn, { backgroundColor: tokens.brand.gold }]}
                  onPress={() => onBuy(item.id)}
                  activeOpacity={0.82}
                >
                  <Text style={card.buyTxt}>Buy</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={[card.notifyBtn, { borderColor: tokens.border.strong }]}>
              <Text style={[card.notifyTxt, { color: tokens.content.secondary }]}>
                OUT OF STOCK
              </Text>
            </View>
          )}
        </View>
      </ScalePressable>
    );
  },
);

const SearchScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { tokens, isDark } = useTheme();
  const { width, gridColumns, contentPadding, maxContentWidth, cellWidth } =
    useResponsive();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState('');
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recent, setRecent] = useState<string[]>([]);
  const [cartItems, setCartItems] = useState<any[]>([]);

  const [detailVisible, setDetailVisible] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailProduct, setDetailProduct] = useState<ApiProductDetail | null>(
    null,
  );

  const effectiveWidth = Math.min(width, maxContentWidth);
  const cardWidth = cellWidth(
    effectiveWidth,
    gridColumns,
    contentPadding,
    GUTTER,
  );

  const loadCart = useCallback(async () => {
    try {
      const raw = await fetchApiCart().catch(() => []);
      if (raw) {
        const mapped = raw.map((rawItem: any) => {
          const product = rawItem.product ?? rawItem.Product ?? rawItem;
          return {
            cartItemId: rawItem.id ?? rawItem.Id,
            id:
              product.id ??
              product.Id ??
              rawItem.product_id ??
              rawItem.ProductId,
            name: product.name ?? rawItem.name ?? 'Product',
            image: product.image ?? rawItem.image ?? '',
            images: product.images ?? rawItem.images ?? [],
            unit: product.unit ?? product.weight ?? rawItem.unit ?? '',
            points:
              parseFloat(
                String(
                  product.retail_price ?? product.price ?? rawItem.price ?? '0',
                ),
              ) || 0,
            quantity: rawItem.quantity ?? rawItem.Quantity ?? 1,
            variantId:
              rawItem.variant_id ??
              rawItem.VariantId ??
              product.variant_id ??
              null,
          };
        });
        setCartItems(mapped);
        await setAsyncData('cart_items', mapped as any);
      }
    } catch {
      if (__DEV__) {
        console.warn('loadCart error');
      }
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, cats, storedRecent] = await Promise.all([
        fetchAllProductsComplete().catch(() => []),
        fetchCategories().catch(() => []),
        getAsyncData(RECENT_KEY).catch(() => []),
      ]);
      setAllProducts(Array.isArray(prods) ? prods : []);
      setCategories(
        Array.isArray(cats) ? cats.filter((c: any) => c.status !== false) : [],
      );
      setRecent(Array.isArray(storedRecent) ? storedRecent : []);
      await loadCart();
    } finally {
      setLoading(false);
    }
  }, [loadCart]);

  useEffect(() => {
    load();
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(t);
  }, [load]);

  const trimmed = query.trim().toLowerCase();
  const isSearching = trimmed.length > 0;

  const matchedCategories = useMemo(() => {
    if (!isSearching) return [];
    return categories.filter((c: any) =>
      (c.name || '').toLowerCase().includes(trimmed),
    );
  }, [categories, trimmed, isSearching]);

  const matchedProducts = useMemo(() => {
    if (!isSearching) return [];
    return allProducts.filter((p: any) => {
      const name = (p.name || '').toLowerCase();
      const cat = (p.category || '').toLowerCase();
      const desc = (p.description || '').toLowerCase();
      return (
        name.includes(trimmed) ||
        cat.includes(trimmed) ||
        desc.includes(trimmed)
      );
    });
  }, [allProducts, trimmed, isSearching]);

  const trendingTerms = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const c of categories) {
      const name = String(c?.name || '').trim();
      const key = name.toLowerCase();
      if (name && !seen.has(key)) {
        seen.add(key);
        out.push(name);
      }
      if (out.length >= 8) break;
    }
    if (out.length < 6) {
      for (const p of allProducts) {
        const name = String(p?.name || '').trim();
        const key = name.toLowerCase();
        if (name && !seen.has(key)) {
          seen.add(key);
          out.push(name);
        }
        if (out.length >= 8) break;
      }
    }
    return out;
  }, [categories, allProducts]);

  const persistRecent = useCallback(
    async (term: string) => {
      const t = term.trim();
      if (!t) return;
      const next = [
        t,
        ...recent.filter(r => r.toLowerCase() !== t.toLowerCase()),
      ].slice(0, MAX_RECENT);
      setRecent(next);
      await setAsyncData(RECENT_KEY, next as any);
    },
    [recent],
  );

  const runSearch = (term: string) => {
    setQuery(term);
    persistRecent(term);
    Keyboard.dismiss();
  };

  const clearRecent = async () => {
    setRecent([]);
    await setAsyncData(RECENT_KEY, [] as any);
  };

  const getQty = useCallback(
    (id: number) =>
      cartItems.find(i => Number(i.id) === Number(id))?.quantity || 0,
    [cartItems],
  );

  const addToCart = useCallback(
    async (id: number, variantObj?: any) => {
      const product =
        allProducts.find(p => Number(p.id) === Number(id)) ||
        (detailProduct && Number(detailProduct.id) === Number(id)
          ? detailProduct
          : undefined);
      if (!product) return;
      const stockInfo = resolveProductStock(product, variantObj);
      if (!stockInfo.canPurchase) {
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
      const priceVal = resolveProductPricing(product, variantObj).sellingPrice;
      const existingIndex = cartItems.findIndex(
        i => Number(i.id) === Number(id),
      );
      let updated: any[];
      if (existingIndex >= 0) {
        updated = cartItems.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item,
        );
      } else {
        updated = [
          ...cartItems,
          { ...product, id, quantity: 1, points: priceVal, price: priceVal },
        ];
      }
      setCartItems(updated);
      await setAsyncData('cart_items', updated as any);

      const success = await addToApiCart(id, 1, product, variantObj);
      if (success) {
        await loadCart();
      } else {
        const stored = (await getAsyncData('cart_items')) || [];
        setCartItems(Array.isArray(stored) ? stored : []);
        const err = getLastCartError();
        if (err?.message) {
          Toast.show(err.message, { duration: Toast.durations.SHORT });
        }
      }
    },
    [cartItems, allProducts, detailProduct, loadCart],
  );

  const handleBuy = useCallback(
    async (id: number) => {
      const product = allProducts.find(p => Number(p.id) === Number(id));
      if (product && !resolveProductStock(product).canPurchase) {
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
      const qty = getQty(id);
      if (qty === 0) {
        await addToCart(id);
      }
      navigation.navigate('PlaceOrder');
    },
    [allProducts, getQty, navigation, addToCart],
  );

  const increase = useCallback(
    async (id: number, variantObj?: any) => {
      const access = await authorizeClientFlow('Cart', 'UPDATE', {
        requireAuth: false,
      });
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      const product =
        allProducts.find(p => Number(p.id) === Number(id)) ||
        (detailProduct && Number(detailProduct.id) === Number(id)
          ? detailProduct
          : undefined);
      const updated = cartItems.map(i =>
        Number(i.id) === Number(id)
          ? { ...i, quantity: (i.quantity || 1) + 1 }
          : i,
      );
      setCartItems(updated);
      await setAsyncData('cart_items', updated as any);

      const success = await addToApiCart(id, 1, product, variantObj);
      if (success) {
        await loadCart();
      } else {
        const stored = (await getAsyncData('cart_items')) || [];
        setCartItems(Array.isArray(stored) ? stored : []);
        const err = getLastCartError();
        if (err?.message) {
          Toast.show(err.message, { duration: Toast.durations.SHORT });
        }
      }
    },
    [allProducts, detailProduct, cartItems, loadCart],
  );

  const decrease = useCallback(
    async (id: number) => {
      const item = cartItems.find(i => Number(i.id) === Number(id));
      if (!item) return;
      const access = await authorizeClientFlow(
        'Cart',
        (item.quantity || 1) <= 1 ? 'DELETE' : 'UPDATE',
        { requireAuth: false },
      );
      if (!access.allowed) {
        Toast.show(access.reason || 'Cart update is restricted.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      const cartItemId = item.cartItemId;

      const updated = cartItems
        .map(i =>
          Number(i.id) === Number(id)
            ? { ...i, quantity: (i.quantity || 1) - 1 }
            : i,
        )
        .filter(i => (i.quantity || 0) > 0);
      setCartItems(updated);
      await setAsyncData('cart_items', updated as any);

      let success = false;
      if ((item.quantity || 1) <= 1) {
        if (cartItemId) {
          success = await removeFromApiCart(cartItemId);
        } else {
          const raw = await fetchApiCart();
          const match = raw?.find(
            (r: any) => Number(r.product?.id ?? r.product_id) === Number(id),
          );
          if (match?.id) {
            success = await removeFromApiCart(match.id);
          }
        }
      } else {
        success = await addToApiCart(id, -1);
      }

      if (success) {
        await loadCart();
      } else {
        const stored = (await getAsyncData('cart_items')) || [];
        setCartItems(Array.isArray(stored) ? stored : []);
      }
    },
    [cartItems, loadCart],
  );

  const cartCount = useMemo(
    () => cartItems.reduce((s, i) => s + (i.quantity || 1), 0),
    [cartItems],
  );
  const cartTotal = useMemo(
    () =>
      cartItems.reduce(
        (s, i) =>
          s +
          (parseFloat(String(i.points ?? i.price ?? '0')) || 0) *
            (i.quantity || 1),
        0,
      ),
    [cartItems],
  );

  const openDetail = useCallback(
    async (id: number) => {
      const localProd = allProducts.find(p => Number(p.id) === Number(id));
      if (localProd) {
        const localGallery = extractImageGallery(localProd, 'product');
        const localVideos = extractVideoList(localProd);
        setDetailProduct({
          ...localProd,
          image: localGallery[0] || localProd.image,
          images: localGallery,
          video: localVideos[0] ?? localProd.video ?? null,
          videos: localVideos,
        });
        setDetailLoading(false);
      } else {
        setDetailProduct(null);
        setDetailLoading(true);
      }
      setDetailVisible(true);
      const data = await fetchProductDetail(id);
      if (data) {
        const mergedSource = { ...localProd, ...data };
        const mergedGallery = extractImageGallery(mergedSource, 'product');
        const mergedVideos = extractVideoList(mergedSource);
        setDetailProduct({
          ...mergedSource,
          image: mergedGallery[0] || data.image || localProd?.image,
          images: mergedGallery,
          video: mergedVideos[0] ?? data.video ?? localProd?.video ?? null,
          videos: mergedVideos,
        });
      }
      setDetailLoading(false);
    },
    [allProducts],
  );

  const renderProduct = useCallback(
    ({ item }: { item: any }) => (
      <ProductCard
        item={item}
        qty={getQty(item.id)}
        cardWidth={cardWidth}
        onAdd={addToCart}
        onIncrease={increase}
        onDecrease={decrease}
        onPress={openDetail}
        onBuy={handleBuy}
      />
    ),
    [getQty, cardWidth, addToCart, increase, decrease, openDetail, handleBuy],
  );

  const renderIdle = () => (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        s.idleContent,
        {
          paddingHorizontal: contentPadding,
          paddingBottom: insets.bottom + 120,
          maxWidth: maxContentWidth,
          alignSelf: 'center',
          width: '100%',
        },
      ]}
    >
      {recent.length > 0 && (
        <FadeInSlideView delay={40}>
          <View style={s.sectionHead}>
            <Text style={[s.sectionTitle, { color: tokens.content.secondary }]}>
              RECENT SEARCHES
            </Text>
            <TouchableOpacity onPress={clearRecent}>
              <Text style={[s.clearBtn, { color: tokens.content.brand }]}>
                Clear
              </Text>
            </TouchableOpacity>
          </View>
          <View style={s.chipWrap}>
            {recent.map(term => (
              <TouchableOpacity
                key={term}
                style={[
                  s.recentChip,
                  {
                    backgroundColor: tokens.surface.glassStrong,
                    borderColor: tokens.surface.glassBorder,
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => runSearch(term)}
              >
                <SvkIcon
                  name="clock"
                  size={13}
                  color={tokens.content.tertiary}
                />
                <Text style={[s.recentTxt, { color: tokens.content.primary }]}>
                  {term}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FadeInSlideView>
      )}

      {trendingTerms.length > 0 && (
        <FadeInSlideView delay={90}>
          <Text
            style={[
              s.sectionTitle,
              {
                color: tokens.content.secondary,
                marginTop: recent.length ? 22 : 4,
              },
            ]}
          >
            POPULAR FROM STORE
          </Text>
          <View style={s.chipWrap}>
            {trendingTerms.map(term => (
              <TouchableOpacity
                key={term}
                style={[
                  s.trendChip,
                  {
                    backgroundColor: tokens.brand.goldSoft,
                    borderColor: tokens.border.gold,
                  },
                ]}
                activeOpacity={0.8}
                onPress={() => runSearch(term)}
              >
                <Text style={[s.trendTxt, { color: tokens.content.gold }]}>
                  {term}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FadeInSlideView>
      )}

      {categories.length > 0 && (
        <FadeInSlideView delay={140}>
          <Text
            style={[
              s.sectionTitle,
              { color: tokens.content.secondary, marginTop: 24 },
            ]}
          >
            SHOP BY CATEGORY
          </Text>
          <View style={s.chipWrap}>
            {categories.slice(0, 12).map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  s.catPill,
                  {
                    backgroundColor: tokens.surface.glassStrong,
                    borderColor: tokens.surface.glassBorder,
                  },
                ]}
                activeOpacity={0.82}
                onPress={() =>
                  navigation.navigate('Categories', { category: cat })
                }
              >
                <View
                  style={[
                    s.catPillIcon,
                    { backgroundColor: tokens.brand.primarySoft },
                  ]}
                >
                  {cat.image ? (
                    <BlurhashImage
                      category={cat.name}
                      fallbackType="category"
                      fallbackUri={getFallbackImage(cat.name, 'category')}
                      source={{ uri: buildImageUrl(cat.image, cat.name, 'category') }}
                      style={s.catPillImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <SvkIcon
                      name="categories"
                      size={14}
                      color={tokens.brand.primary}
                    />
                  )}
                </View>
                <Text style={[s.catPillTxt, { color: tokens.content.primary }]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FadeInSlideView>
      )}

      {allProducts.length > 0 && (
        <FadeInSlideView delay={190}>
          <Text
            style={[
              s.sectionTitle,
              {
                color: tokens.content.secondary,
                marginTop: 24,
                marginBottom: 4,
              },
            ]}
          >
            POPULAR DISCOVERIES
          </Text>
          <FlatList
            key={`search-idle-${gridColumns}`}
            data={allProducts.slice(0, 8)}
            keyExtractor={(item, index) => String(item.id ?? index)}
            numColumns={gridColumns}
            scrollEnabled={false}
            renderItem={renderProduct}
            columnWrapperStyle={{ gap: GUTTER }}
            contentContainerStyle={{ gap: GUTTER, paddingTop: 8 }}
          />
        </FadeInSlideView>
      )}
    </ScrollView>
  );

  const renderResults = () => (
    <FlatList
      key={`search-res-${gridColumns}`}
      data={matchedProducts}
      keyExtractor={(item, index) => String(item.id ?? index)}
      numColumns={gridColumns}
      keyboardShouldPersistTaps="handled"
      renderItem={renderProduct}
      columnWrapperStyle={
        matchedProducts.length > 0 ? { gap: GUTTER } : undefined
      }
      contentContainerStyle={[
        s.resultsContent,
        {
          paddingHorizontal: contentPadding,
          paddingBottom: insets.bottom + 120,
          maxWidth: maxContentWidth,
          alignSelf: 'center',
          width: '100%',
        },
      ]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        matchedCategories.length > 0 ? (
          <View style={s.resultCatBlock}>
            <Text style={[s.sectionTitle, { color: tokens.content.secondary }]}>
              CATEGORIES
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.resultCatRow}
            >
              {matchedCategories.map(cat => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    s.catPill,
                    {
                      backgroundColor: tokens.surface.glassStrong,
                      borderColor: tokens.surface.glassBorder,
                    },
                  ]}
                  activeOpacity={0.82}
                  onPress={() =>
                    navigation.navigate('Categories', { category: cat })
                  }
                >
                  <View
                    style={[
                      s.catPillIcon,
                      { backgroundColor: tokens.brand.primarySoft },
                    ]}
                  >
                    {cat.image ? (
                      <BlurhashImage
                        category={cat.name}
                        fallbackType="category"
                        fallbackUri={getFallbackImage(cat.name, 'category')}
                        source={{ uri: buildImageUrl(cat.image, cat.name, 'category') }}
                        style={s.catPillImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <SvkIcon
                        name="categories"
                        size={14}
                        color={tokens.brand.primary}
                      />
                    )}
                  </View>
                  <Text
                    style={[s.catPillTxt, { color: tokens.content.primary }]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Text
              style={[
                s.sectionTitle,
                { color: tokens.content.secondary, marginTop: 18 },
              ]}
            >
              PRODUCTS ({matchedProducts.length})
            </Text>
          </View>
        ) : null
      }
      ListEmptyComponent={
        <EmptyState
          type="search"
          title={`No results for “${query.trim()}”`}
          subtitle="Try another keyword or browse our curated categories."
        />
      }
    />
  );

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />
      <ApiProductDetailModal
        visible={detailVisible}
        onClose={() => setDetailVisible(false)}
        productDetail={detailProduct}
        loading={detailLoading}
        qty={detailProduct ? getQty(detailProduct.id) : 0}
        cartItems={cartItems}
        onAdd={(id, variant) => addToCart(id, variant)}
        onIncrease={(id, variant) => increase(id, variant)}
        onDecrease={decrease}
        related={allProducts}
        onSelectRelated={openDetail}
        onViewCart={() => navigation.navigate('Cart')}
      />

      {/* Glass Search Header */}
      <View
        style={[
          s.headerBlock,
          {
            marginTop: Math.max(insets.top + 6, 14),
            marginHorizontal: contentPadding,
            backgroundColor: tokens.surface.glassStrong,
            borderColor: tokens.surface.glassBorder,
            maxWidth: maxContentWidth,
            alignSelf: 'center',
            width: '92%',
          },
        ]}
      >
        <View style={s.searchRow}>
          <TouchableOpacity
            style={[s.backBtn, { backgroundColor: tokens.brand.primarySoft }]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <SvkIcon name="back" size={18} color={tokens.brand.primary} />
          </TouchableOpacity>
          <View
            style={[
              s.searchBox,
              {
                backgroundColor: tokens.surface.secondary,
                borderColor: tokens.border.default,
              },
            ]}
          >
            <SvkIcon name="search" size={16} color={tokens.brand.primary} />
            <TextInput
              ref={inputRef}
              style={[s.input, { color: tokens.content.primary }]}
              placeholder="Search curated products, brands..."
              placeholderTextColor={tokens.content.tertiary}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              onSubmitEditing={() => runSearch(query)}
              autoCorrect={false}
            />
            {query.length > 0 && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <SvkIcon
                  name="close"
                  size={15}
                  color={tokens.content.tertiary}
                />
              </TouchableOpacity>
            )}
          </View>
          <ThemeTogglePill compact />
        </View>
      </View>

      {loading ? (
        <View style={s.center}>
          <SvkLoader variant="section" size="lg" label="Searching catalog..." />
        </View>
      ) : isSearching ? (
        renderResults()
      ) : (
        renderIdle()
      )}

      {cartCount > 0 && (
        <TouchableOpacity
          style={[s.cartBarWrap, { bottom: Math.max(insets.bottom + 16, 20) }]}
          onPress={() => navigation.navigate('Cart')}
          activeOpacity={0.92}
        >
          <LinearGradient colors={tokens.gradients.primary} style={s.cartBar}>
            <View>
              <Text style={s.cartItems}>
                {cartCount} item{cartCount > 1 ? 's' : ''}
              </Text>
              <Text style={s.cartTotal}>
                ₹{cartTotal.toLocaleString('en-IN')}
              </Text>
            </View>
            <View style={s.cartCta}>
              <Text style={s.cartCtaText}>View Bag →</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </MovingBackground>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerBlock: {
    padding: 10,
    borderRadius: 22,
    borderWidth: 1.2,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    padding: 0,
  },
  idleContent: { paddingTop: 18 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  clearBtn: { fontSize: 12.5, fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 12 },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  recentTxt: { fontSize: 13, fontWeight: '600' },
  trendChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  trendTxt: { fontSize: 13, fontWeight: '800' },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 22,
    paddingRight: 14,
    paddingLeft: 5,
    paddingVertical: 5,
  },
  catPillIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  catPillImg: { width: 30, height: 30 },
  catPillTxt: { fontSize: 13, fontWeight: '700' },
  resultsContent: { paddingTop: 16, gap: GUTTER },
  resultCatBlock: { marginBottom: 12 },
  resultCatRow: { gap: 10, paddingTop: 12, paddingBottom: 2 },
  cartBarWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 10,
  },
  cartBar: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  cartItems: { fontSize: 12, fontWeight: '700', color: '#DBEAFE' },
  cartTotal: { fontSize: 17, fontWeight: '900', color: '#FFFFFF' },
  cartCta: {
    backgroundColor: '#F6C453',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
  },
  cartCtaText: { fontSize: 13.5, fontWeight: '900', color: '#0B1220' },
});

const card = StyleSheet.create({
  root: {
    borderWidth: 1,
    borderRadius: 15,
    padding: 8,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  imgBox: {
    width: '100%',
    height: 92,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  discountBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    zIndex: 1,
  },
  discountText: { fontSize: 9.5, fontWeight: '900', color: '#050816' },
  img: { width: '100%', height: '100%' },
  multiBadge: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: 'rgba(4, 8, 20, 0.78)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  multiBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  oosOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 22, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  oosLabel: { fontSize: 10.5, fontWeight: '800', color: '#FFFFFF' },
  name: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 6,
    lineHeight: 15.5,
    height: 31,
  },
  unit: { fontSize: 10, marginTop: 1 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
    marginTop: 4,
    marginBottom: 6,
  },
  price: { fontSize: 13.5, fontWeight: '900' },
  mrp: {
    fontSize: 9.5,
    textDecorationLine: 'line-through',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  actionLeft: { flex: 1, alignItems: 'flex-start' },
  actionRight: { flex: 1, alignItems: 'flex-end' },
  addBtn: {
    width: '100%',
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTxt: { fontSize: 10.5, fontWeight: '900', color: '#FFFFFF' },
  buyBtn: {
    width: '100%',
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyTxt: { fontSize: 10.5, fontWeight: '900', color: '#050816' },
  stepper: {
    width: '100%',
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
    paddingHorizontal: 3,
    overflow: 'hidden',
  },
  stepBtn: {
    width: 22,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepTxt: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  stepQty: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    textAlign: 'center',
  },
  notifyBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 5,
    alignItems: 'center',
  },
  notifyTxt: { fontSize: 9.5, fontWeight: '800' },
});

export default SearchScreen;
