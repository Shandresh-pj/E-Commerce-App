import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  Image,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {
  fetchMobileBanners,
  getCachedMobileBanners,
  isSafeExternalUrl,
  MobileBanner,
  resolveBannerImageUrl,
  trackBannerClick,
  trackBannerImpression,
} from '../../shared/services/banner.service';
import { useResponsive } from '../../hooks/useResponsive';
import { useTheme } from '../../shared/context/ThemeContext';
import {
  BRAND_COLORS,
  resolveCategoryAccent,
} from '../../design-system/tokens/colors';
import { SkeletonState } from '../../design-system/components/SkeletonState';

export interface DynamicBannerProps {
  navigation: any;
  categoryId?: number;
  autoPlay?: boolean;
  intervalMs?: number;
  height?: number;
  onBannerPress?: (banner: MobileBanner) => void;
  /** Optional fallback rendered cleanly if API returns no banners or fails without cache */
  hideWhenEmpty?: boolean;
}

export const DynamicBanner: React.FC<DynamicBannerProps> = ({
  navigation,
  categoryId,
  autoPlay = true,
  intervalMs = 4500,
  height,
  onBannerPress,
  hideWhenEmpty = true,
}) => {
  const { width, contentPadding, maxContentWidth, isTablet, isDesktop } =
    useResponsive();
  const { tokens, isDark } = useTheme();

  const cardWidth = useMemo(() => {
    const shell = Math.min(width, maxContentWidth);
    return Math.max(260, shell - contentPadding * 2);
  }, [width, maxContentWidth, contentPadding]);

  const resolvedHeight =
    height ?? (isDesktop ? 230 : isTablet ? 210 : 186);

  const [banners, setBanners] = useState<MobileBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  const listRef = useRef<FlatList<MobileBanner>>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);
  const reqSeqRef = useRef(0);
  const hasBannersRef = useRef(false);

  useEffect(() => {
    hasBannersRef.current = banners.length > 0;
  }, [banners.length]);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then(reduced => {
        if (active) setReduceMotion(Boolean(reduced));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const loadBanners = useCallback(async () => {
    const seq = ++reqSeqRef.current;
    setError(null);

    // Hydrate immediately from offline cache when available
    if (!categoryId) {
      const cached = await getCachedMobileBanners();
      if (mountedRef.current && seq === reqSeqRef.current && cached.length > 0) {
        hasBannersRef.current = true;
        setBanners(cached);
        setLoading(false);
      }
    }

    try {
      const fresh = await fetchMobileBanners(categoryId);
      if (!mountedRef.current || seq !== reqSeqRef.current) return;
      hasBannersRef.current = fresh.length > 0;
      setBanners(fresh);
      setActiveIndex(0);
      setLoading(false);
      if (fresh[0]?.id) {
        trackBannerImpression(fresh[0].id);
      }
    } catch {
      if (!mountedRef.current || seq !== reqSeqRef.current) return;
      setLoading(false);
      if (!hasBannersRef.current) {
        setError('Unable to load banners.');
      }
    }
  }, [categoryId]);

  useEffect(() => {
    mountedRef.current = true;
    loadBanners();
    return () => {
      mountedRef.current = false;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [loadBanners]);

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!autoPlay || reduceMotion || banners.length <= 1) return;

    timerRef.current = setInterval(() => {
      setActiveIndex(prev => {
        const nextIdx = (prev + 1) % banners.length;
        try {
          listRef.current?.scrollToIndex({ index: nextIdx, animated: true });
        } catch {
          // Safe fallback if list layout is mid-measurement during rotation
        }
        if (banners[nextIdx]?.id) {
          trackBannerImpression(banners[nextIdx].id);
        }
        return nextIdx;
      });
    }, Math.max(2500, intervalMs));

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [autoPlay, reduceMotion, banners, intervalMs]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const idx = Math.round(offsetX / Math.max(1, cardWidth));
    if (idx >= 0 && idx < banners.length) {
      setActiveIndex(idx);
      if (banners[idx]?.id) {
        trackBannerImpression(banners[idx].id);
      }
    }
  };

  const handlePress = useCallback(
    (banner: MobileBanner) => {
      if (banner.id) {
        trackBannerClick(banner.id);
      }

      if (onBannerPress) {
        onBannerPress(banner);
        return;
      }

      if (!navigation) return;

      switch (banner.redirect_type) {
        case 'category':
          navigation.navigate('Categories', {
            categoryId:
              banner.redirect_target_id ??
              banner.primary_category_id ??
              undefined,
            categoryName: banner.category_name ?? undefined,
          });
          break;

        case 'subcategory':
          navigation.navigate('Categories', {
            categoryId: banner.primary_category_id ?? undefined,
            subcategoryId: banner.redirect_target_id ?? undefined,
            categoryName:
              banner.subcategory_name ?? banner.category_name ?? undefined,
          });
          break;

        case 'product':
          navigation.navigate('Search', {
            productId: banner.redirect_target_id ?? undefined,
            query: banner.destination_label ?? banner.title ?? undefined,
          });
          break;

        case 'external_url':
          if (isSafeExternalUrl(banner.redirect_url)) {
            Linking.openURL(banner.redirect_url!.trim()).catch(() => {});
          }
          break;

        case 'internal_page':
        default: {
          const route = String(banner.redirect_url || '').toLowerCase();
          if (route.includes('coupon')) navigation.navigate('Coupons');
          else if (route.includes('cart')) navigation.navigate('Cart');
          else if (route.includes('order')) navigation.navigate('MyOrders');
          else if (route.includes('wish')) navigation.navigate('WishList');
          else if (route.includes('categor')) navigation.navigate('Categories');
          else navigation.navigate('Search');
          break;
        }
      }
    },
    [navigation, onBannerPress],
  );

  if (loading && banners.length === 0) {
    return (
      <View
        style={[
          styles.skeletonContainer,
          { marginHorizontal: contentPadding, height: resolvedHeight },
        ]}
      >
        <SkeletonState width={cardWidth} height={resolvedHeight} radius="lg" />
      </View>
    );
  }

  if (error && banners.length === 0) {
    if (hideWhenEmpty) return null;
    return (
      <View
        style={[
          styles.errorContainer,
          {
            marginHorizontal: contentPadding,
            height: resolvedHeight,
            backgroundColor: isDark ? tokens.surface.card : BRAND_COLORS.lightTintIce,
            borderColor: tokens.border.default,
          },
        ]}
      >
        <Text style={[styles.errorText, { color: tokens.content.secondary }]}>
          {error}
        </Text>
        <TouchableOpacity
          onPress={loadBanners}
          accessibilityRole="button"
          accessibilityLabel="Retry loading banners"
          hitSlop={10}
          style={[styles.retryBtn, { backgroundColor: BRAND_COLORS.primary }]}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (banners.length === 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: cardWidth,
          alignSelf: 'center',
        },
      ]}
    >
      <FlatList
        ref={listRef}
        data={banners}
        keyExtractor={item => String(item.id)}
        horizontal
        pagingEnabled
        snapToInterval={cardWidth}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        onScrollToIndexFailed={() => {
          // Guard against transient layout measurements during orientation/size changes
        }}
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        renderItem={({ item }) => {
          const imageUrl = resolveBannerImageUrl(item);
          const catAccent = resolveCategoryAccent(
            item.category_name || item.campaign_name || item.title,
          );
          return (
            <Pressable
              onPress={() => handlePress(item)}
              accessibilityRole="button"
              accessibilityLabel={`Banner: ${item.title}`}
              style={({ pressed }) => [
                styles.slide,
                {
                  width: cardWidth,
                  height: resolvedHeight,
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                },
              ]}
            >
              {imageUrl ? (
                <Image
                  source={{ uri: imageUrl }}
                  style={styles.image}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient
                  colors={[BRAND_COLORS.primaryDeep, BRAND_COLORS.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.image}
                />
              )}
              <LinearGradient
                colors={['transparent', 'rgba(15, 23, 42, 0.86)']}
                style={styles.overlay}
              >
                {item.campaign_name || item.category_name ? (
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: catAccent.accent },
                    ]}
                  >
                    <Text style={styles.badgeText}>
                      {item.campaign_name || item.category_name}
                    </Text>
                  </View>
                ) : null}
                <Text style={styles.title} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.description ? (
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {item.description}
                  </Text>
                ) : null}
              </LinearGradient>
            </Pressable>
          );
        }}
      />

      {banners.length > 1 && (
        <View style={styles.dotsRow}>
          {banners.map((b, idx) => (
            <View
              key={b.id}
              style={[
                styles.dot,
                {
                  backgroundColor: isDark
                    ? 'rgba(148, 163, 184, 0.45)'
                    : '#CBD5E1',
                },
                idx === activeIndex && [
                  styles.dotActive,
                  { backgroundColor: BRAND_COLORS.primary },
                ],
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
  },
  skeletonContainer: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    minHeight: 40,
    justifyContent: 'center',
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  slide: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  image: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 6,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 22,
  },
  subtitle: {
    color: '#E2E8F0',
    fontSize: 12.5,
    fontWeight: '500',
    marginTop: 4,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 22,
  },
});

export default DynamicBanner;
