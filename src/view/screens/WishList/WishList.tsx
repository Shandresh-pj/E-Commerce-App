import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../../shared/utils/imageHelper';
import {
  addToApiCart,
  extractRawImage,
  fetchMyWishlist,
  subscribeWishlistUpdates,
  toggleWishlist,
} from '../../../shared/services/main-service';
import Toast from 'react-native-root-toast';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { resolveCategoryAccent } from '../../../design-system/tokens/colors';
import {
  DietaryBadge,
  resolveDietaryType,
} from '../../../design-system/components/DietaryBadge';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { BlurhashImage } from '../../../design-system/components/BlurhashImage';
import { MovingBackground } from '../../elements/MovingBackground';
import { EmptyWishlistIllustration } from '../../elements/SvgIllustrations';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';

const GUTTER = 12;

const WishCard = ({
  product,
  index,
  cardWidth,
  onRemove,
  onMove,
}: {
  product: any;
  index: number;
  cardWidth: number;
  onRemove: (id: number) => Promise<void>;
  onMove: (product: any) => Promise<void>;
}) => {
  const { tokens } = useTheme();
  const [removing, setRemoving] = useState(false);
  const [moving, setMoving] = useState(false);

  const imageUrl = buildImageUrl(
    product.image || (product.images && product.images[0]),
    product.name,
    'product',
    product.category,
  );
  const fallbackImg = getFallbackImage(
    product.name,
    'product',
    product.category,
  );
  const price = parseFloat(String(product.points ?? product.price ?? 0)) || 0;
  const dietaryType = resolveDietaryType(product);
  const catAccent = resolveCategoryAccent(product.category || product.name);

  const handleRemove = async () => {
    if (removing) return;
    setRemoving(true);
    try {
      await onRemove(product.id);
    } finally {
      setRemoving(false);
    }
  };
  const handleMove = async () => {
    if (moving) return;
    setMoving(true);
    try {
      await onMove(product);
    } finally {
      setMoving(false);
    }
  };

  return (
    <FadeInSlideView delay={index * 45} style={{ width: cardWidth }}>
      <View
        style={[
          s.card,
          {
            backgroundColor: tokens.surface.glassStrong,
            borderColor: tokens.surface.glassBorder,
          },
        ]}
      >
        <View style={[s.imgBox, { backgroundColor: tokens.surface.secondary }]}>
          <BlurhashImage
            category={product.category || product.name}
            fallbackUri={fallbackImg}
            source={{ uri: imageUrl }}
            containerStyle={s.img}
            style={s.img}
            resizeMode="cover"
          />
          <TouchableOpacity
            style={[
              s.heartBtn,
              {
                backgroundColor: tokens.surface.floating,
              },
            ]}
            onPress={handleRemove}
            activeOpacity={0.8}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${product.name} from wishlist`}
          >
            {removing ? (
              <SvkLoader variant="inline" size="sm" color={tokens.brand.rose} />
            ) : (
              <SvkIcon name="heartFilled" size={16} color={tokens.brand.rose} />
            )}
          </TouchableOpacity>
        </View>

        <View
          pointerEvents="none"
          style={{
            height: 2,
            backgroundColor: catAccent.accent,
            borderRadius: 1,
            marginBottom: 4,
            opacity: 0.72,
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {dietaryType ? <DietaryBadge type={dietaryType} size={12} /> : null}
          <Text
            style={[s.name, { color: tokens.content.primary, flex: 1 }]}
            numberOfLines={2}
          >
            {product.name}
          </Text>
        </View>
        <Text style={[s.price, { color: tokens.content.brand }]}>
          ₹{price.toFixed(2)}
        </Text>

        <ScalePressable onPress={handleMove} disabled={moving}>
          <LinearGradient
            colors={tokens.gradients.primary}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.addBtnInner}
          >
            {moving ? (
              <SvkLoader
                variant="inline"
                size="sm"
                color="#FFFFFF"
              />
            ) : (
              <>
                <SvkIcon name="cart" size={14} color="#FFFFFF" />
                <Text style={[s.addBtnText, { color: '#FFFFFF' }]}>
                  Move to Bag
                </Text>
              </>
            )}
          </LinearGradient>
        </ScalePressable>
      </View>
    </FadeInSlideView>
  );
};

export default function WishListScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { tokens, isDark } = useTheme();
  const { width, gridColumns, contentPadding, maxContentWidth, cellWidth } =
    useResponsive();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<any[]>([]);
  const hasLoadedOnceRef = useRef(false);

  const effectiveWidth = Math.min(width, maxContentWidth);
  const cardWidth = cellWidth(
    effectiveWidth,
    gridColumns,
    contentPadding,
    GUTTER,
  );

  const mapWishlist = useCallback((dataList: any[]) => {
    return dataList.map((item: any) => {
      const product = item.product ?? item.Product ?? item;
      const resolvedImg =
        extractRawImage(product) ||
        extractRawImage(item) ||
        product.image ||
        item.image ||
        null;
      return {
        wishlistId: item.wishlistItemId ?? item.id ?? item.Id,
        id: product.id ?? product.Id ?? item.product_id ?? item.ProductId ?? item.id,
        name: product.name ?? item.name ?? 'Product',
        category: product.category ?? item.category ?? '',
        points:
          parseFloat(
            product.retail_price ?? product.price ?? item.price ?? '0',
          ) || 0,
        image: resolvedImg,
        images: product.images ?? item.images ?? [],
        unit: product.unit ?? product.weight ?? item.unit ?? '',
      };
    });
  }, []);

  const fetchWishlist = useCallback(
    async (isPull = false) => {
      const access = await authorizeClientFlow('Wishlist', 'READ', {
        requireAuth: false,
      });
      if (!access.allowed) {
        setLoading(false);
        setRefreshing(false);
        Toast.show(access.reason || 'Wishlist access is restricted.', {
          duration: Toast.durations.SHORT,
        });
        return;
      }
      if (!isPull && !hasLoadedOnceRef.current) setLoading(true);
      try {
        const dataList = await fetchMyWishlist();
        if (Array.isArray(dataList)) {
          hasLoadedOnceRef.current = true;
          setWishlistItems(mapWishlist(dataList));
        }
      } catch {
        if (__DEV__) {
          console.warn('fetchWishlist error');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mapWishlist],
  );

  useEffect(() => {
    const unsub = subscribeWishlistUpdates(updated => {
      if (Array.isArray(updated)) {
        setWishlistItems(mapWishlist(updated));
      }
    });
    return unsub;
  }, [mapWishlist]);

  useFocusEffect(
    useCallback(() => {
      fetchWishlist();
    }, [fetchWishlist]),
  );

  const removeItem = useCallback(async (productId: number) => {
    const access = await authorizeClientFlow('Wishlist', 'DELETE', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Toast.show(access.reason || 'Wishlist remove access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    try {
      const finalState = await toggleWishlist(productId, true);
      if (finalState === false) {
        setWishlistItems(prev => prev.filter(item => item.id !== productId));
        Toast.show('Removed from wishlist', {
          duration: Toast.durations.SHORT,
        });
      }
    } catch {
      if (__DEV__) {
        console.warn('removeItem error');
      }
    }
  }, []);

  const moveToCart = async (product: any) => {
    const cartAccess = await authorizeClientFlow('Cart', 'CREATE', {
      requireAuth: false,
    });
    if (!cartAccess.allowed) {
      Toast.show(cartAccess.reason || 'Cart access is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    const wishAccess = await authorizeClientFlow('Wishlist', 'DELETE', {
      requireAuth: false,
    });
    if (!wishAccess.allowed) {
      Toast.show(wishAccess.reason || 'Wishlist update is restricted.', {
        duration: Toast.durations.SHORT,
      });
      return;
    }
    try {
      const success = await addToApiCart(product.id, 1, {
        name: product.name,
        title: product.name,
        price: product.points,
        image: product.image || product.images?.[0],
      });
      if (success) {
        await removeItem(product.id);
        Toast.show('Moved to cart', { duration: Toast.durations.SHORT });
      } else {
        Toast.show('Failed to add to cart', {
          duration: Toast.durations.SHORT,
        });
      }
    } catch {
      if (__DEV__) {
        console.warn('moveToCart error');
      }
      Toast.show('Failed to move to cart', { duration: Toast.durations.SHORT });
    }
  };

  const totalSavedValue = wishlistItems.reduce(
    (sum, item) => sum + (parseFloat(String(item.points ?? 0)) || 0),
    0,
  );

  return (
    <MovingBackground style={{ flex: 1 }}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      {/* Header */}
      <View
        style={[
          s.header,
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
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <SvkIcon name="back" size={18} color={tokens.content.primary} />
        </TouchableOpacity>
        <Text style={[s.headerTitle, { color: tokens.content.primary }]}>
          Saved Favorites
        </Text>
        {wishlistItems.length > 0 ? (
          <View style={[s.countBadge, { backgroundColor: tokens.brand.primary }]}>
            <Text style={[s.countText, { color: '#FFFFFF' }]}>
              {wishlistItems.length}
            </Text>
          </View>
        ) : (
          <View style={{ width: 36 }} />
        )}
      </View>

      {loading ? (
        <View style={s.center}>
          <SvkLoader variant="section" size="lg" label="Loading favorites…" />
        </View>
      ) : (
        <FlatList
          key={`wish-${gridColumns}`}
          data={wishlistItems}
          keyExtractor={item => String(item.id)}
          numColumns={gridColumns}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchWishlist(true);
              }}
              tintColor={tokens.brand.primary}
              colors={[tokens.brand.primary, tokens.brand.gold]}
            />
          }
          columnWrapperStyle={
            wishlistItems.length > 0 ? { gap: GUTTER } : undefined
          }
          contentContainerStyle={[
            s.listContent,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 36,
              maxWidth: maxContentWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <WishCard
              product={item}
              index={index}
              cardWidth={cardWidth}
              onRemove={removeItem}
              onMove={moveToCart}
            />
          )}
          ListHeaderComponent={
            wishlistItems.length > 0 ? (
              <FadeInSlideView delay={20}>
                <LinearGradient
                  colors={
                    isDark ? ['#111D38', '#0A1228'] : ['#1E3A8A', '#1E3A8A']
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.summaryBanner}
                >
                  <View style={{ flex: 1 }}>
                    <View style={s.summaryTagRow}>
                      <PulseAuraDot size={6} color="#93C5FD" />
                      <Text style={s.summaryEyebrow}>SVK MART PRIVÉ WISHLIST</Text>
                    </View>
                    <Text style={s.summaryCountText}>
                      {wishlistItems.length} saved piece
                      {wishlistItems.length > 1 ? 's' : ''} · ₹
                      {totalSavedValue.toFixed(2)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => navigation.navigate('Cart')}
                    style={s.summaryCartBtn}
                    activeOpacity={0.85}
                  >
                    <Text style={s.summaryCartBtnText}>View Cart →</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </FadeInSlideView>
            ) : null
          }
          ListEmptyComponent={
            <View style={s.emptyState}>
              <EmptyWishlistIllustration size={160} isDark={isDark} />
              <Text style={[s.emptyTitle, { color: tokens.content.primary }]}>
                Your Wishlist is Empty
              </Text>
              <Text style={[s.emptySub, { color: tokens.content.secondary }]}>
                Tap the heart icon on any piece you love to save it here for
                later.
              </Text>
              <TouchableOpacity
                style={[
                  s.emptyCtaBtn,
                  { backgroundColor: tokens.brand.primary },
                ]}
                onPress={() => {
                  const routeNames = navigation.getState?.()?.routeNames;
                  if (
                    Array.isArray(routeNames) &&
                    routeNames.includes('HomeTab')
                  ) {
                    navigation.navigate('HomeTab');
                  } else {
                    navigation.navigate('Home', { screen: 'HomeTab' });
                  }
                }}
                activeOpacity={0.85}
              >
                <Text style={s.emptyCtaText}>Start Exploring →</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </MovingBackground>
  );
}

const s = StyleSheet.create({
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { fontWeight: '800', fontSize: 18, letterSpacing: 0.2 },
  countBadge: {
    borderRadius: 12,
    minWidth: 26,
    height: 26,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  countText: { fontWeight: '900', fontSize: 11.5, color: '#050816' },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 32,
  },
  loadingText: { fontSize: 14, fontWeight: '700' },
  listContent: { paddingTop: 14, gap: GUTTER },
  summaryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
    gap: 10,
  },
  summaryTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  summaryEyebrow: {
    color: '#BFDBFE',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryCountText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  summaryCartBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 12,
  },
  summaryCartBtnText: { color: '#1E3A8A', fontSize: 11.5, fontWeight: '900' },
  subHeading: {
    fontWeight: '800',
    fontSize: 12.5,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  card: {
    borderWidth: 1.2,
    borderRadius: 22,
    padding: 10,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  imgBox: {
    width: '100%',
    height: 136,
    borderRadius: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  fallback: { fontSize: 38, fontWeight: '800' },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  name: {
    fontWeight: '700',
    fontSize: 12.5,
    marginTop: 8,
    lineHeight: 16,
    height: 32,
  },
  price: { fontWeight: '900', fontSize: 15, marginTop: 4, marginBottom: 8 },
  addBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 14,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#050816',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 14,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    maxWidth: 280,
  },
  emptyCtaBtn: {
    marginTop: 20,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
  },
  emptyCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
