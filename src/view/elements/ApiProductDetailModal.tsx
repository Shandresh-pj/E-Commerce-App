import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  checkWishlistStatus,
  extractImageGallery,
  extractVideoList,
  isProductInWishlistCache,
  subscribeWishlistUpdates,
  toggleWishlist,
} from '../../shared/services/main-service';
import { authorizeClientFlow } from '../../shared/utils/permissionHelper';
import Toast from 'react-native-root-toast';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../shared/utils/imageHelper';
import {
  formatProductDate,
  getExpiryInfo,
  resolveProductPricing,
  resolveProductRating,
  resolveProductStock,
} from '../../shared/utils/productUtils';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import {
  DietaryBadge,
  resolveDietaryType,
} from '../../design-system/components/DietaryBadge';
import { BlurhashImage } from '../../design-system/components/BlurhashImage';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { AnimatedCarousel } from '../../design-system/components/AnimatedCarousel';
import { SvkLoader } from '../../design-system/components/SvkLoader';

const stripHtml = (html: string): string =>
  (html ?? '')
    .replace(/<\/?[^>]+(>|$)/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

type DetailVariant = {
  Id: number;
  CompanyId: number;
  ProductId: number;
  Barcode: string;
  Price: string;
  Stock: number;
  ProductAttributeId: number;
  ProductAttributeValueId: number;
  ProductAttribute?: { Id: number; Name: string; AttributeNameCode: string };
  ProductAttributeValue?: {
    Id: number;
    Name: string;
    AttributeValueCode: string;
  };
  [key: string]: any;
};

type ProductAttribute = { Id: number; Name: string; AttributeNameCode: string };
type ProductAttributeValue = {
  Id: number;
  ProductAttributeId: number;
  Name: string;
  AttributeValueCode: string;
};

type AttributeDetail = {
  Id: number;
  ProductId: number;
  ProductAttributeId: number;
  ProductAttributeValueId: number;
  AttributeName: string;
  AttributeValue: string;
};

type CreatorDetail = {
  id: number;
  name: string;
  email: string;
  mobilenumber?: string;
  userType?: string;
  status?: string;
  [key: string]: any;
};

export type ApiProductDetail = {
  id: number;
  name: string;
  description: string;
  price: string;
  barcode: string;
  image: string;
  images: string[] | null;
  video?: string | null;
  category: string;
  product_type: 'simple' | 'variant' | 'single';
  stock_in_hand: number;
  status: 'active' | 'inactive';
  variants: DetailVariant[];
  ProductAttributes?: ProductAttribute[];
  ProductAttributeValues?: ProductAttributeValue[];
  Attributes?: AttributeDetail[];
  creator?: CreatorDetail;
  manufacture_date?: string;
  expiry_date?: string;
  approval_status?: string;
  low_stock_threshold?: number;
  critical_stock_threshold?: number;
  stock?: number;
  [key: string]: any;
};

interface ApiProductDetailModalProps {
  visible: boolean;
  onClose: () => void;
  productDetail: ApiProductDetail | null;
  loading: boolean;
  qty: number;
  cartItems?: any[];
  onAdd: (id: number, variant?: DetailVariant | null) => void;
  onIncrease: (id: number, variant?: DetailVariant | null) => void;
  onDecrease: (id: number, variant?: DetailVariant | null) => void;
  onViewCart?: () => void;
  onBuyNow?: (id: number, variant?: DetailVariant | null) => void;
  related?: any[];
  onSelectRelated?: (id: number) => void;
}

const num = (v: any) => {
  const n = parseFloat(String(v ?? ''));
  return isNaN(n) ? 0 : n;
};

const ApiProductDetailModal = ({
  visible,
  onClose,
  productDetail,
  loading,
  qty,
  cartItems,
  onAdd,
  onIncrease,
  onDecrease,
  onViewCart,
  onBuyNow,
  related = [],
  onSelectRelated,
}: ApiProductDetailModalProps) => {
  const insets = useSafeAreaInsets();
  const { width: windowW } = useWindowDimensions();
  const { isTablet } = useResponsive();
  const { tokens, isDark } = useTheme();
  const W = isTablet ? Math.min(windowW, 640) : windowW;
  const carouselW = Math.max(200, W - 2);

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    null,
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoLoading, setVideoLoading] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [wished, setWished] = useState(false);
  const [wishLoading, setWishLoading] = useState(false);
  const wishScale = useSharedValue(1);
  const wishIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: wishScale.value }],
  }));
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const lastProductIdRef = useRef<number | null>(null);
  const firstVariantId = (() => {
    if (
      productDetail?.product_type !== 'variant' ||
      !Array.isArray(productDetail?.variants) ||
      productDetail.variants.length === 0
    ) {
      return null;
    }
    const available = productDetail.variants.find(v => Number(v?.Stock ?? 0) > 0);
    return (available || productDetail.variants[0]).Id;
  })();

  const images: string[] = useMemo(
    () => (productDetail ? extractImageGallery(productDetail, 'product') : []),
    [productDetail],
  );
  const videos: string[] = useMemo(
    () => (productDetail ? extractVideoList(productDetail) : []),
    [productDetail],
  );
  const mediaItems: { type: 'image' | 'video'; uri: string }[] = useMemo(
    () => [
      ...images.map(uri => ({ type: 'image' as const, uri })),
      ...videos.map(uri => ({ type: 'video' as const, uri })),
    ],
    [images, videos],
  );
  const mediaSignature = mediaItems.map(m => `${m.type}:${m.uri}`).join('|');
  const safeActiveIndex =
    mediaItems.length > 0
      ? Math.min(activeImageIndex, mediaItems.length - 1)
      : 0;
  const lastMediaSigRef = useRef<string>('');

  const handleShare = async () => {
    if (!productDetail) return;
    try {
      await Share.share({
        message: `Check out ${productDetail.name} for ₹${price.toFixed(
          2,
        )} on SVK MART!`,
        title: productDetail.name,
      });
    } catch {
      // Share cancelled or unavailable
    }
  };

  useEffect(() => {
    if (!visible) {
      lastProductIdRef.current = null;
      lastMediaSigRef.current = '';
      setVideoPlaying(false);
      setVideoLoading(true);
      setVideoError(false);
      return;
    }
    if (productDetail && lastProductIdRef.current !== productDetail.id) {
      lastProductIdRef.current = productDetail.id;
      setSelectedVariantId(firstVariantId);
      setActiveImageIndex(0);
      setVideoPlaying(false);
      setVideoLoading(true);
      setVideoError(false);
      const cachedWish = isProductInWishlistCache(Number(productDetail.id));
      setWished(Boolean(cachedWish));
      setFailedImages({});
      setFullscreenImage(null);
      if (productDetail.id) {
        let active = true;
        const targetId = Number(productDetail.id);
        checkWishlistStatus(targetId)
          .then(inWish => {
            if (active && lastProductIdRef.current === productDetail.id) {
              setWished(inWish);
            }
          })
          .catch(() => {});
        const unsubWish = subscribeWishlistUpdates(items => {
          if (!active || lastProductIdRef.current !== productDetail.id) return;
          const found = Array.isArray(items)
            ? items.some(w => Number(w.product_id ?? w.ProductId ?? w.id) === targetId)
            : false;
          setWished(found);
        });
        return () => {
          active = false;
          unsubWish();
        };
      }
    }
  }, [visible, productDetail, firstVariantId]);

  useEffect(() => {
    if (visible && firstVariantId != null && selectedVariantId == null) {
      setSelectedVariantId(firstVariantId);
    }
  }, [visible, firstVariantId, selectedVariantId]);

  useEffect(() => {
    if (lastMediaSigRef.current !== mediaSignature) {
      lastMediaSigRef.current = mediaSignature;
      setFailedImages({});
      setVideoError(false);
      if (mediaItems.length > 0 && activeImageIndex >= mediaItems.length) {
        setActiveImageIndex(0);
      }
    }
  }, [mediaSignature, mediaItems.length, activeImageIndex]);

  useEffect(() => {
    if (mediaItems[safeActiveIndex]?.type !== 'video' && videoPlaying) {
      setVideoPlaying(false);
    }
  }, [mediaItems, safeActiveIndex, videoPlaying]);

  if (!visible) return null;

  const fallbackImgUri = getFallbackImage(
    productDetail?.name,
    'product',
    productDetail?.category,
  );
  const videoPosterUri =
    images.find((_, imgIdx) => !failedImages[imgIdx]) || fallbackImgUri;

  const isVariantType = productDetail?.product_type === 'variant';
  const variantsList = Array.isArray(productDetail?.variants)
    ? productDetail!.variants
    : [];
  const selectedVariant =
    variantsList.find(v => v.Id === selectedVariantId) ?? null;
  const description = stripHtml(productDetail?.description ?? '');

  const stockInfo = resolveProductStock(productDetail, selectedVariant);
  const stock = stockInfo.quantity;

  const pricing = resolveProductPricing(productDetail, selectedVariant);
  const price = pricing.sellingPrice;
  const mrp = pricing.originalPrice ?? 0;
  const discount = pricing.discountPercent;

  const activeQty = (() => {
    if (isVariantType && selectedVariant && Array.isArray(cartItems)) {
      const matched = cartItems.find(ci => {
        const pId = Number(ci?.product_id ?? ci?.id);
        if (pId !== Number(productDetail?.id)) return false;
        const vId = ci?.variantId ?? ci?.variant_id ?? ci?.VariantId ?? null;
        return vId != null
          ? Number(vId) === Number(selectedVariant.Id)
          : true;
      });
      if (matched) return Number(matched.quantity ?? 0);
    }
    return qty;
  })();
  const total = activeQty > 0 ? price * activeQty : price;

  const unit = stockInfo.unit;
  const ratingInfo = resolveProductRating(productDetail);
  const manufactureDateFormatted = formatProductDate(
    productDetail?.manufacture_date,
  );
  const expiryInfo = getExpiryInfo(productDetail?.expiry_date);
  const activeBarcode = String(
    selectedVariant?.Barcode || productDetail?.barcode || '',
  ).trim();
  const productTypeLabel =
    productDetail?.product_type === 'variant'
      ? 'Variant'
      : productDetail?.product_type === 'single'
      ? 'Single'
      : productDetail?.product_type
      ? String(productDetail.product_type)
      : '';
  const attributesList = Array.isArray(productDetail?.Attributes)
    ? productDetail!.Attributes.filter(
        a => a && (a.AttributeName || a.AttributeValue),
      )
    : [];

  const highlights: string[] = (() => {
    if (
      Array.isArray(productDetail?.Attributes) &&
      productDetail!.Attributes.length > 0
    ) {
      const attrLines = productDetail!.Attributes.map(
        (a: any) => a?.AttributeValue || a?.AttributeName,
      ).filter(Boolean);
      if (attrLines.length > 0) return attrLines;
    }
    if (description) {
      const parts = description
        .split(/[.\n•|]/)
        .map(p => p.trim())
        .filter(
          p =>
            p.length > 3 &&
            /[a-zA-Z]{3,}/.test(p) &&
            !/[{}[\]"<>]|::|ProductAttribute|AttributeValue/i.test(p),
        );
      if (parts.length) return parts.slice(0, 5);
    }
    return [];
  })();

  const relatedList = (related || [])
    .filter(r => r && r.id !== productDetail?.id)
    .slice(0, 8);
  const letter = productDetail?.name
    ? productDetail.name[0].toUpperCase()
    : 'S';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={s.overlay}>
        <Pressable style={s.backdrop} onPress={onClose} />

        <View
          style={[
            s.sheet,
            {
              backgroundColor: isDark ? '#0B132B' : '#FFFFFF',
              width: W,
              alignSelf: 'center',
            },
          ]}
        >
          {loading ? (
            <View style={s.loaderBox}>
              <SvkLoader
                variant="section"
                size="lg"
                label="Loading product details…"
              />
            </View>
          ) : !productDetail ? (
            <View style={s.loaderBox}>
              <SvkIcon
                name="alertCircle"
                size={38}
                color={tokens.content.tertiary}
              />
              <Text
                style={[
                  s.loaderText,
                  { color: tokens.content.secondary, marginTop: 8 },
                ]}
              >
                Failed to load product.
              </Text>
            </View>
          ) : (
            <React.Fragment>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={s.scrollContent}
              >
                {/* Hero Media Container */}
                <View
                  style={[
                    s.imageSection,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  {/* Floating Action Buttons */}
                  <View style={[s.topActions, { top: insets.top + 10 }]}>
                    <Pressable
                      style={({ pressed }) => [
                        s.roundBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(15, 23, 42, 0.75)'
                            : 'rgba(255, 255, 255, 0.9)',
                        },
                        pressed && { transform: [{ scale: 0.9 }] },
                      ]}
                      onPress={onClose}
                    >
                      <SvkIcon
                        name="back"
                        size={18}
                        color={tokens.content.primary}
                      />
                    </Pressable>

                    <View style={s.topActionsRight}>
                      <Pressable
                        style={({ pressed }) => [
                          s.roundBtn,
                          {
                            backgroundColor: isDark
                              ? 'rgba(15, 23, 42, 0.75)'
                              : 'rgba(255, 255, 255, 0.9)',
                          },
                          pressed && { transform: [{ scale: 0.9 }] },
                        ]}
                        onPress={async () => {
                          if (!productDetail || wishLoading) return;
                          const prevWished = wished;
                          const nextTarget = !prevWished;
                          const access = await authorizeClientFlow(
                            'Wishlist',
                            nextTarget ? 'CREATE' : 'DELETE',
                            { requireAuth: true },
                          );
                          if (!access.allowed) {
                            Toast.show(
                              access.reason ||
                                'Please sign in to save items to Wishlist.',
                              { duration: Toast.durations.SHORT },
                            );
                            return;
                          }
                          setWishLoading(true);
                          wishScale.value = withSequence(
                            withTiming(0.86, {
                              duration: 85,
                              easing: Easing.out(Easing.quad),
                            }),
                            withTiming(1.12, {
                              duration: 165,
                              easing: Easing.out(Easing.cubic),
                            }),
                            withTiming(1, {
                              duration: 150,
                              easing: Easing.inOut(Easing.quad),
                            }),
                          );
                          try {
                            const finalState = await toggleWishlist(
                              Number(productDetail.id),
                              prevWished,
                              productDetail,
                            );
                            setWished(finalState);
                            if (finalState === nextTarget) {
                              Toast.show(
                                finalState
                                  ? 'Saved to Wishlist'
                                  : 'Removed from Wishlist',
                                { duration: Toast.durations.SHORT },
                              );
                            } else {
                              Toast.show('Could not update Wishlist.', {
                                duration: Toast.durations.SHORT,
                              });
                            }
                          } finally {
                            setWishLoading(false);
                          }
                        }}
                      >
                        {wishLoading ? (
                          <SvkLoader
                            variant="inline"
                            size="sm"
                            color="#EF4444"
                          />
                        ) : (
                          <Animated.View style={wishIconStyle}>
                            <SvkIcon
                              name={wished ? 'heartFilled' : 'heart'}
                              size={18}
                              color={
                                wished ? tokens.brand.rose : tokens.content.primary
                              }
                            />
                          </Animated.View>
                        )}
                      </Pressable>

                      <Pressable
                        style={({ pressed }) => [
                          s.roundBtn,
                          {
                            backgroundColor: isDark
                              ? 'rgba(15, 23, 42, 0.75)'
                              : 'rgba(255, 255, 255, 0.9)',
                          },
                          pressed && { transform: [{ scale: 0.9 }] },
                        ]}
                        onPress={handleShare}
                      >
                        <SvkIcon
                          name="share"
                          size={18}
                          color={tokens.content.primary}
                        />
                      </Pressable>
                    </View>
                  </View>

                  {/* Main Media Carousel */}
                  {mediaItems.length > 0 ? (
                    <View style={{ width: carouselW, position: 'relative' }}>
                      <AnimatedCarousel
                        data={mediaItems}
                        itemWidth={carouselW}
                        itemGap={0}
                        enable3D={false}
                        activeIndex={safeActiveIndex}
                        showIndicators={mediaItems.length > 1}
                        indicatorColor={tokens.brand.accent}
                        style={{ width: carouselW }}
                        keyExtractor={(item, idx) =>
                          `${productDetail?.id ?? 'p'}-${item.type}-${item.uri}-${idx}`
                        }
                        onIndexChange={idx => {
                          setActiveImageIndex(idx);
                          if (mediaItems[idx]?.type !== 'video') {
                            setVideoPlaying(false);
                          }
                        }}
                        renderItem={({ item: mediaItem, index: idx }) =>
                          mediaItem.type === 'image' ? (
                            <TouchableOpacity
                              activeOpacity={0.92}
                              onPress={() =>
                                setFullscreenImage(
                                  failedImages[idx]
                                    ? fallbackImgUri
                                    : mediaItem.uri,
                                )
                              }
                              style={{
                                width: carouselW,
                                height: 250,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                            >
                              <BlurhashImage
                                category={
                                  productDetail?.category || productDetail?.name
                                }
                                fallbackUri={fallbackImgUri}
                                source={{
                                  uri: failedImages[idx]
                                    ? fallbackImgUri
                                    : mediaItem.uri,
                                }}
                                style={{
                                  width: carouselW * 0.84,
                                  height: 232,
                                  borderRadius: 16,
                                }}
                                resizeMode="contain"
                                onError={() =>
                                  setFailedImages(prev => ({
                                    ...prev,
                                    [idx]: true,
                                  }))
                                }
                              />
                            </TouchableOpacity>
                          ) : videoPlaying && safeActiveIndex === idx ? (
                            <View
                              style={{
                                width: carouselW,
                                height: 250,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                            >
                              <View
                                style={[
                                  s.videoPlayerBox,
                                  { width: carouselW * 0.9, height: 232 },
                                ]}
                              >
                                <Video
                                  source={{ uri: mediaItem.uri }}
                                  style={s.videoPlayer}
                                  controls
                                  resizeMode="contain"
                                  paused={
                                    !visible ||
                                    !videoPlaying ||
                                    safeActiveIndex !== idx
                                  }
                                  onLoadStart={() => setVideoLoading(true)}
                                  onLoad={() => setVideoLoading(false)}
                                  onReadyForDisplay={() => setVideoLoading(false)}
                                  onEnd={() => setVideoPlaying(false)}
                                  onError={() => {
                                    setVideoLoading(false);
                                    setVideoError(true);
                                    setVideoPlaying(false);
                                    Toast.show('Unable to play product video.', {
                                      duration: Toast.durations.SHORT,
                                    });
                                  }}
                                />
                                {videoLoading && (
                                  <View style={s.videoLoaderOverlay}>
                                    <SvkLoader
                                      variant="inline"
                                      size="md"
                                      color="#FFFFFF"
                                    />
                                  </View>
                                )}
                              </View>
                            </View>
                          ) : (
                            <TouchableOpacity
                              activeOpacity={0.9}
                              onPress={() => {
                                setVideoError(false);
                                setVideoLoading(true);
                                setVideoPlaying(true);
                              }}
                              accessibilityRole="button"
                              accessibilityLabel="Play product video"
                              style={{
                                width: carouselW,
                                height: 250,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                            >
                              <View
                                style={[
                                  s.videoPosterBox,
                                  { width: carouselW * 0.88, height: 232 },
                                ]}
                              >
                                <BlurhashImage
                                  category={
                                    productDetail?.category || productDetail?.name
                                  }
                                  fallbackUri={fallbackImgUri}
                                  source={{ uri: videoPosterUri }}
                                  style={s.videoPosterImg}
                                  resizeMode="cover"
                                />
                                <View style={s.videoPosterScrim} />
                                <View style={s.videoPlayCircle}>
                                  <Text style={s.videoPlayTriangle}>▶</Text>
                                </View>
                                <View style={s.videoBadgePill}>
                                  <Text style={s.videoBadgeText}>
                                    {videoError
                                      ? 'Video unavailable · Tap to retry'
                                      : 'Tap to Watch Video'}
                                  </Text>
                                </View>
                              </View>
                            </TouchableOpacity>
                          )
                        }
                      />

                      {mediaItems.length > 1 && (
                        <>
                          <View style={s.galleryCounterPill}>
                            <Text style={s.galleryCounterText}>
                              {safeActiveIndex + 1} / {mediaItems.length}
                            </Text>
                          </View>
                          {safeActiveIndex > 0 && (
                            <TouchableOpacity
                              style={[s.galleryArrowBtn, s.galleryArrowLeft]}
                              onPress={() =>
                                setActiveImageIndex(prev =>
                                  Math.max(0, Math.min(prev, mediaItems.length - 1) - 1),
                                )
                              }
                              activeOpacity={0.8}
                              accessibilityRole="button"
                              accessibilityLabel="Previous product photo"
                            >
                              <SvkIcon
                                name="back"
                                size={16}
                                color="#FFFFFF"
                              />
                            </TouchableOpacity>
                          )}
                          {safeActiveIndex < mediaItems.length - 1 && (
                            <TouchableOpacity
                              style={[s.galleryArrowBtn, s.galleryArrowRight]}
                              onPress={() =>
                                setActiveImageIndex(prev =>
                                  Math.min(mediaItems.length - 1, prev + 1),
                                )
                              }
                              activeOpacity={0.8}
                              accessibilityRole="button"
                              accessibilityLabel="Next product photo"
                            >
                              <SvkIcon
                                name="chevronRight"
                                size={16}
                                color="#FFFFFF"
                              />
                            </TouchableOpacity>
                          )}
                        </>
                      )}
                    </View>
                  ) : (
                    <View style={s.noImageBox}>
                      <Text style={s.bigLetter}>{letter}</Text>
                    </View>
                  )}
                </View>

                {/* Thumbnail Strip (below hero section to prevent overlap) */}
                {mediaItems.length > 1 && (
                  <View style={s.thumbBarWrapper}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.thumbScroll}
                    >
                      {mediaItems.map((item, idx) => (
                        <TouchableOpacity
                          key={`${item.type}-${item.uri}-${idx}`}
                          activeOpacity={0.85}
                          onPress={() => {
                            setActiveImageIndex(idx);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={
                            item.type === 'video'
                              ? `Product video thumbnail ${idx + 1}`
                              : `Product image thumbnail ${idx + 1}`
                          }
                          style={[
                            s.thumbBox,
                            {
                              borderColor:
                                idx === safeActiveIndex
                                  ? tokens.brand.accent
                                  : 'transparent',
                            },
                          ]}
                        >
                          {item.type === 'video' ? (
                            <View style={s.thumbVideoWrap}>
                              <BlurhashImage
                                category={
                                  productDetail?.category || productDetail?.name
                                }
                                fallbackUri={fallbackImgUri}
                                source={{ uri: videoPosterUri }}
                                style={s.thumbImg}
                                resizeMode="cover"
                              />
                              <View style={s.thumbVideoScrim}>
                                <View style={s.thumbVideoPlayDot}>
                                  <Text style={s.thumbVideoPlayIcon}>▶</Text>
                                </View>
                                <Text style={s.thumbVideoTag}>VIDEO</Text>
                              </View>
                            </View>
                          ) : (
                            <BlurhashImage
                              category={
                                productDetail?.category || productDetail?.name
                              }
                              fallbackUri={fallbackImgUri}
                              source={{
                                uri: failedImages[idx]
                                  ? fallbackImgUri
                                  : item.uri,
                              }}
                              style={s.thumbImg}
                              resizeMode="cover"
                              onError={() =>
                                setFailedImages(prev => ({
                                  ...prev,
                                  [idx]: true,
                                }))
                              }
                            />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Details Section */}
                <View style={s.infoSection}>
                  {/* Category Pill & Express Delivery Tag */}
                  <View style={s.tagRow}>
                    <View
                      style={[
                        s.catPill,
                        { backgroundColor: tokens.brand.primarySoft },
                      ]}
                    >
                      <Text
                        style={[s.catPillText, { color: tokens.brand.primary }]}
                      >
                        {productDetail.category || 'Standard'}
                      </Text>
                    </View>
                    {unit ? (
                      <View
                        style={[
                          s.catPill,
                          { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                        ]}
                      >
                        <Text
                          style={[
                            s.catPillText,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          {unit}
                        </Text>
                      </View>
                    ) : null}
                    <View
                      style={[
                        s.deliveryPill,
                        { flexDirection: 'row', alignItems: 'center', gap: 4 },
                      ]}
                    >
                      <SvkIcon
                        name="navigationRider"
                        size={12}
                        color={tokens.semantic.success}
                      />
                      <Text style={s.deliveryPillText}>
                        Express 10-Min Delivery
                      </Text>
                    </View>
                  </View>

                  {/* Title & Actual Rating (only when supplied by backend) */}
                  <View style={s.titleRow}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        flexShrink: 1,
                      }}
                    >
                      {resolveDietaryType(productDetail) ? (
                        <DietaryBadge
                          type={resolveDietaryType(productDetail)!}
                          size={18}
                        />
                      ) : null}
                      <Text
                        style={[
                          s.productTitle,
                          { color: tokens.content.primary, flexShrink: 1 },
                        ]}
                      >
                        {productDetail.name}
                      </Text>
                    </View>
                    {ratingInfo ? (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginTop: 4,
                        }}
                      >
                        <SvkIcon name="star" size={14} color="#F59E0B" />
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '700',
                            color: '#D97706',
                            marginLeft: 4,
                          }}
                        >
                          {ratingInfo.formatted}
                        </Text>
                        {ratingInfo.reviewCount != null ? (
                          <Text
                            style={{
                              fontSize: 12,
                              color: tokens.content.tertiary,
                              marginLeft: 4,
                            }}
                          >
                            ({ratingInfo.reviewCount})
                          </Text>
                        ) : null}
                      </View>
                    ) : null}
                  </View>

                  {/* Pricing Header Block */}
                  <View
                    style={[
                      s.priceBlock,
                      {
                        backgroundColor: isDark
                          ? 'rgba(30, 41, 59, 0.6)'
                          : '#F8FAFC',
                      },
                    ]}
                  >
                    <View
                      style={{ flexDirection: 'row', alignItems: 'baseline' }}
                    >
                      <Text style={[s.price, { color: tokens.brand.primary }]}>
                        ₹{price.toFixed(2)}
                      </Text>
                      {mrp > price && (
                        <Text
                          style={[s.mrp, { color: tokens.content.tertiary }]}
                        >
                          ₹{mrp.toFixed(2)}
                        </Text>
                      )}
                    </View>
                    {discount > 0 && (
                      <View style={s.discountBadge}>
                        <Text style={s.discountText}>{discount}% OFF</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[s.taxNote, { color: tokens.content.tertiary }]}>
                    Inclusive of all taxes & free shipping options
                  </Text>

                  {/* Live Stock Availability Pill */}
                  <View
                    style={[
                      s.stockBanner,
                      {
                        backgroundColor:
                          stockInfo.status === 'out_of_stock'
                            ? 'rgba(239, 68, 68, 0.12)'
                            : stockInfo.status === 'critical_stock'
                            ? 'rgba(249, 115, 22, 0.14)'
                            : stockInfo.status === 'low_stock'
                            ? 'rgba(245, 158, 11, 0.14)'
                            : 'rgba(16, 185, 129, 0.12)',
                        borderColor:
                          stockInfo.status === 'out_of_stock'
                            ? 'rgba(239, 68, 68, 0.32)'
                            : stockInfo.status === 'critical_stock'
                            ? 'rgba(249, 115, 22, 0.35)'
                            : stockInfo.status === 'low_stock'
                            ? 'rgba(245, 158, 11, 0.35)'
                            : 'rgba(16, 185, 129, 0.32)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        s.stockDot,
                        {
                          backgroundColor:
                            stockInfo.status === 'out_of_stock'
                              ? '#EF4444'
                              : stockInfo.status === 'critical_stock'
                              ? '#F97316'
                              : stockInfo.status === 'low_stock'
                              ? '#F59E0B'
                              : '#10B981',
                        },
                      ]}
                    />
                    <Text
                      style={[
                        s.stockBannerText,
                        {
                          color:
                            stockInfo.status === 'out_of_stock'
                              ? '#DC2626'
                              : stockInfo.status === 'critical_stock'
                              ? '#EA580C'
                              : stockInfo.status === 'low_stock'
                              ? '#D97706'
                              : '#059669',
                        },
                      ]}
                    >
                      {stockInfo.status === 'out_of_stock'
                        ? 'Out of Stock'
                        : `${stockInfo.label} · ${stockInfo.formattedQty} available`}
                    </Text>
                  </View>

                  {/* Product Variants */}
                  {isVariantType && variantsList.length > 0 && (
                    <View style={s.section}>
                      <Text
                        style={[s.blockTitle, { color: tokens.content.primary }]}
                      >
                        Select Option
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                      >
                        <View style={s.variantRow}>
                          {variantsList.map(variant => {
                            const isSelected = variant.Id === selectedVariantId;
                            const variantStock = Math.max(
                              0,
                              Number(variant.Stock ?? 0),
                            );
                            const isOutOfStock = variantStock <= 0;
                            const attrName = variant.ProductAttribute?.Name;
                            const attrValue =
                              variant.ProductAttributeValue?.Name;
                            const label =
                              attrName && attrValue
                                ? `${attrName}: ${attrValue}`
                                : attrValue || variant.Barcode || `Option ${variant.Id}`;
                            const varPrice = resolveProductPricing(
                              productDetail,
                              variant,
                            ).sellingPrice;

                            return (
                              <TouchableOpacity
                                key={variant.Id}
                                disabled={isOutOfStock}
                                activeOpacity={0.85}
                                onPress={() =>
                                  !isOutOfStock &&
                                  setSelectedVariantId(variant.Id)
                                }
                                accessibilityRole="button"
                                accessibilityState={{
                                  selected: isSelected,
                                  disabled: isOutOfStock,
                                }}
                                accessibilityLabel={`Variant ${label}`}
                                style={[
                                  s.variantChip,
                                  {
                                    backgroundColor: isSelected
                                      ? tokens.brand.primarySoft
                                      : isDark
                                      ? '#1E293B'
                                      : '#F8FAFC',
                                    borderColor: isSelected
                                      ? tokens.brand.primary
                                      : isDark
                                      ? 'rgba(255,255,255,0.12)'
                                      : '#CBD5E1',
                                    opacity: isOutOfStock ? 0.5 : 1,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    s.variantChipTitle,
                                    {
                                      color: isSelected
                                        ? tokens.brand.primary
                                        : tokens.content.primary,
                                    },
                                  ]}
                                >
                                  {label}
                                </Text>
                                <Text
                                  style={[
                                    s.variantChipPrice,
                                    { color: tokens.content.secondary },
                                  ]}
                                >
                                  ₹{varPrice.toFixed(2)}
                                </Text>
                                <Text
                                  style={[
                                    s.variantChipStock,
                                    {
                                      color: isOutOfStock
                                        ? '#DC2626'
                                        : '#059669',
                                    },
                                  ]}
                                >
                                  {isOutOfStock
                                    ? 'Out of Stock'
                                    : `${variantStock}${unit ? ` ${unit}` : ''} left`}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      </ScrollView>
                    </View>
                  )}

                  {/* Feature Cards Grid */}
                  <View style={s.featureRow}>
                    {[
                      { icon: 'truck', label: '10-Min\nExpress' },
                      { icon: 'shieldCheck', label: 'Verified\nQuality' },
                      { icon: 'coins', label: 'Best\nValue' },
                    ].map(f => (
                      <View
                        key={f.label}
                        style={[
                          s.featureCard,
                          {
                            backgroundColor: isDark
                              ? 'rgba(30, 41, 59, 0.7)'
                              : '#F8FAFC',
                            borderColor: isDark
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'rgba(226, 232, 240, 0.8)',
                          },
                        ]}
                      >
                        <SvkIcon
                          name={f.icon as any}
                          size={20}
                          color={tokens.brand.primary}
                        />
                        <Text
                          style={[
                            s.featureLabel,
                            { color: tokens.content.primary },
                          ]}
                        >
                          {f.label}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Highlights */}
                  <Text
                    style={[s.blockTitle, { color: tokens.content.primary }]}
                  >
                    Product Highlights
                  </Text>
                  <View
                    style={[
                      s.highlightCard,
                      {
                        backgroundColor: isDark
                          ? 'rgba(30, 41, 59, 0.5)'
                          : '#F8FAFC',
                        borderColor: isDark
                          ? 'rgba(255, 255, 255, 0.08)'
                          : 'rgba(226, 232, 240, 0.8)',
                      },
                    ]}
                  >
                    {highlights.map((h, i) => (
                      <View key={i} style={s.highlightRow}>
                        <View style={s.checkCircle}>
                          <SvkIcon
                            name="checkCircle"
                            size={14}
                            color="#10B981"
                          />
                        </View>
                        <Text
                          style={[
                            s.highlightText,
                            { color: tokens.content.primary },
                          ]}
                        >
                          {h}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Description */}
                  {!!description && (
                    <View style={s.section}>
                      <Text
                        style={[
                          s.blockTitle,
                          { color: tokens.content.primary },
                        ]}
                      >
                        Description
                      </Text>
                      <View
                        style={[
                          s.descriptionCard,
                          {
                            backgroundColor: isDark
                              ? 'rgba(30, 41, 59, 0.5)'
                              : '#F8FAFC',
                            borderColor: isDark
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'rgba(226, 232, 240, 0.8)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            s.descriptionText,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          {description}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Product Specifications, Dates & Attributes */}
                  {(manufactureDateFormatted ||
                    expiryInfo.formatted ||
                    activeBarcode ||
                    productTypeLabel ||
                    unit ||
                    attributesList.length > 0) && (
                    <View style={s.section}>
                      <Text
                        style={[
                          s.blockTitle,
                          { color: tokens.content.primary },
                        ]}
                      >
                        Product Specifications
                      </Text>
                      <View
                        style={[
                          s.specsCard,
                          {
                            backgroundColor: isDark
                              ? 'rgba(30, 41, 59, 0.5)'
                              : '#F8FAFC',
                            borderColor: isDark
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'rgba(226, 232, 240, 0.8)',
                          },
                        ]}
                      >
                        {unit ? (
                          <View style={s.specRow}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              Unit
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {unit}
                            </Text>
                          </View>
                        ) : null}
                        {productTypeLabel ? (
                          <View style={s.specRow}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              Product Type
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {productTypeLabel}
                            </Text>
                          </View>
                        ) : null}
                        {activeBarcode ? (
                          <View style={s.specRow}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              Barcode
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {activeBarcode}
                            </Text>
                          </View>
                        ) : null}
                        {manufactureDateFormatted ? (
                          <View style={s.specRow}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              Manufacture Date
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {manufactureDateFormatted}
                            </Text>
                          </View>
                        ) : null}
                        {expiryInfo.formatted ? (
                          <View style={s.specRow}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              Expiry Date
                            </Text>
                            <View style={s.specExpiryWrap}>
                              <Text
                                style={[
                                  s.specValue,
                                  {
                                    color:
                                      expiryInfo.status === 'expired'
                                        ? '#DC2626'
                                        : expiryInfo.status === 'expiring_soon'
                                        ? '#D97706'
                                        : tokens.content.primary,
                                  },
                                ]}
                              >
                                {expiryInfo.formatted}
                              </Text>
                              {expiryInfo.badgeLabel ? (
                                <View
                                  style={[
                                    s.expiryPill,
                                    {
                                      backgroundColor:
                                        expiryInfo.status === 'expired'
                                          ? 'rgba(239, 68, 68, 0.14)'
                                          : 'rgba(245, 158, 11, 0.16)',
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      s.expiryPillText,
                                      {
                                        color:
                                          expiryInfo.status === 'expired'
                                            ? '#DC2626'
                                            : '#D97706',
                                      },
                                    ]}
                                  >
                                    {expiryInfo.badgeLabel}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          </View>
                        ) : null}
                        {attributesList.map((attr, idx) => (
                          <View
                            key={`${attr.Id ?? idx}-${attr.AttributeName}`}
                            style={s.specRow}
                          >
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              {attr.AttributeName || 'Attribute'}
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {attr.AttributeValue}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  {/* Related Items Strip */}
                  {relatedList.length > 0 && (
                    <View style={{ marginTop: 20 }}>
                      <Text
                        style={[
                          s.blockTitle,
                          { color: tokens.content.primary },
                        ]}
                      >
                        You Might Also Like
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={{ marginTop: 8 }}
                      >
                        {relatedList.map((rel, idx) => (
                          <TouchableOpacity
                            key={rel.id || idx}
                            style={[
                              s.relatedCard,
                              {
                                backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
                                borderColor: tokens.border.default,
                              },
                            ]}
                            onPress={() => onSelectRelated?.(rel.id)}
                          >
                            <BlurhashImage
                              category={rel.category || rel.name}
                              fallbackUri={getFallbackImage(
                                rel.name,
                                'product',
                                rel.category,
                              )}
                              source={{
                                uri: buildImageUrl(
                                  rel.image,
                                  rel.name,
                                  'product',
                                  rel.category,
                                ),
                              }}
                              style={s.relatedImg}
                              resizeMode="cover"
                            />
                            <Text
                              style={[
                                s.relatedName,
                                { color: tokens.content.primary },
                              ]}
                              numberOfLines={1}
                            >
                              {rel.name}
                            </Text>
                            <Text
                              style={[
                                s.relatedPrice,
                                { color: tokens.brand.primary },
                              ]}
                            >
                              ₹{num(rel.price).toFixed(2)}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    </View>
                  )}
                </View>
              </ScrollView>

              {/* Sticky Action Footer Bar */}
              <View
                style={[
                  s.actionBar,
                  {
                    backgroundColor: isDark
                      ? 'rgba(15, 23, 42, 0.95)'
                      : 'rgba(255, 255, 255, 0.95)',
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.1)'
                      : 'rgba(226, 232, 240, 0.8)',
                    paddingBottom: 14 + insets.bottom,
                  },
                ]}
              >
                <View style={s.totalBox}>
                  <Text
                    style={[s.totalLabel, { color: tokens.content.tertiary }]}
                  >
                    Total Amount
                  </Text>
                  <Text
                    style={[s.totalValue, { color: tokens.content.primary }]}
                  >
                    ₹{total.toFixed(2)}
                  </Text>
                </View>

                {stock > 0 ? (
                  activeQty === 0 ? (
                    <View style={s.dualActionRow}>
                      <TouchableOpacity
                        style={[
                          s.mainAddBtn,
                          {
                            flex: 1,
                            backgroundColor: tokens.brand.primary,
                            paddingHorizontal: 14,
                          },
                        ]}
                        onPress={() => onAdd(productDetail.id, selectedVariant)}
                        activeOpacity={0.88}
                        accessibilityRole="button"
                        accessibilityLabel="Add to Cart"
                      >
                        <SvkIcon name="bag" size={16} color="#FFFFFF" />
                        <Text style={[s.mainAddBtnText, { fontSize: 13.5 }]}>
                          Add to Cart
                        </Text>
                      </TouchableOpacity>
                      {onBuyNow && (
                        <TouchableOpacity
                          style={[
                            s.mainAddBtn,
                            {
                              flex: 1,
                              backgroundColor: '#F5C451',
                              paddingHorizontal: 14,
                            },
                          ]}
                          onPress={() => {
                            onBuyNow(productDetail.id, selectedVariant);
                          }}
                          activeOpacity={0.88}
                          accessibilityRole="button"
                          accessibilityLabel="Buy Now"
                        >
                          <Text
                            style={[
                              s.mainAddBtnText,
                              { fontSize: 13.5, color: '#0B1220' },
                            ]}
                          >
                            Buy Now
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ) : (
                    <View style={s.stepperActionRow}>
                      {/* Quantity Stepper */}
                      <View
                        style={[
                          s.stepperBox,
                          { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                        ]}
                      >
                        <TouchableOpacity
                          style={s.stepBtn}
                          onPress={() =>
                            onDecrease(productDetail.id, selectedVariant)
                          }
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel="Decrease quantity"
                        >
                          <SvkIcon
                            name="minus"
                            size={14}
                            color={tokens.content.primary}
                          />
                        </TouchableOpacity>
                        <Text
                          style={[
                            s.stepQtyText,
                            { color: tokens.content.primary },
                          ]}
                        >
                          {activeQty}
                        </Text>
                        <TouchableOpacity
                          style={[
                            s.stepBtn,
                            activeQty >= stock && { opacity: 0.4 },
                          ]}
                          onPress={() => {
                            if (activeQty >= stock) {
                              Toast.show(
                                `Only ${stockInfo.formattedQty} available in stock.`,
                                { duration: Toast.durations.SHORT },
                              );
                              return;
                            }
                            onIncrease(productDetail.id, selectedVariant);
                          }}
                          hitSlop={6}
                          accessibilityRole="button"
                          accessibilityLabel="Increase quantity"
                        >
                          <SvkIcon
                            name="plus"
                            size={14}
                            color={tokens.content.primary}
                          />
                        </TouchableOpacity>
                      </View>

                      {/* Go To Cart Button */}
                      <TouchableOpacity
                        style={[s.viewCartBtn, { backgroundColor: '#10B981' }]}
                        onPress={() => {
                          onClose();
                          onViewCart?.();
                        }}
                        activeOpacity={0.88}
                      >
                        <Text style={s.viewCartText}>View Cart</Text>
                        <SvkIcon
                          name="chevronRight"
                          size={16}
                          color="#FFFFFF"
                        />
                      </TouchableOpacity>
                    </View>
                  )
                ) : (
                  <View style={[s.mainAddBtn, { backgroundColor: '#94A3B8' }]}>
                    <Text style={s.mainAddBtnText}>Out of Stock</Text>
                  </View>
                )}
              </View>
            </React.Fragment>
          )}
        </View>
      </View>

      {/* Fullscreen Image Zoom Modal */}
      {!!fullscreenImage && (
        <Modal
          visible={!!fullscreenImage}
          transparent
          animationType="fade"
          onRequestClose={() => setFullscreenImage(null)}
        >
          <View style={s.fullscreenOverlay}>
            <TouchableOpacity
              style={s.fullscreenCloseBtn}
              onPress={() => setFullscreenImage(null)}
            >
              <Text style={s.fullscreenCloseText}>✕ Close</Text>
            </TouchableOpacity>
            <BlurhashImage
              category={productDetail?.category || productDetail?.name}
              fallbackUri={getFallbackImage(
                productDetail?.name,
                'product',
                productDetail?.category,
              )}
              source={{ uri: fullscreenImage }}
              style={{ width: windowW, height: windowW * 1.15 }}
              resizeMode="contain"
            />
          </View>
        </Modal>
      )}
    </Modal>
  );
};

export default ApiProductDetailModal;

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(5, 8, 22, 0.65)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    maxHeight: '94%',
    minHeight: '60%',
    overflow: 'hidden',
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 24,
  },
  loaderBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '700',
  },
  loaderEmoji: {
    fontSize: 36,
  },
  scrollContent: {
    paddingBottom: 110,
  },
  imageSection: {
    position: 'relative',
    width: '100%',
    minHeight: 280,
    paddingTop: 10,
    paddingBottom: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  galleryCounterPill: {
    position: 'absolute',
    right: 16,
    bottom: 24,
    backgroundColor: 'rgba(4, 8, 20, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  galleryCounterText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  galleryArrowBtn: {
    position: 'absolute',
    top: '44%',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(4, 8, 20, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  galleryArrowLeft: { left: 10 },
  galleryArrowRight: { right: 10 },
  topActions: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  topActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  noImageBox: {
    width: '100%',
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigLetter: {
    fontSize: 48,
    fontWeight: '800',
    color: '#94A3B8',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginHorizontal: 3,
  },
  thumbBarWrapper: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  thumbScroll: {
    alignItems: 'center',
  },
  thumbBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    borderWidth: 2,
    overflow: 'hidden',
    marginRight: 8,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbVideoWrap: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  thumbVideoScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 22, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbVideoPlayDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbVideoPlayIcon: {
    fontSize: 9,
    color: '#0F172A',
    marginLeft: 1.5,
    fontWeight: '900',
  },
  thumbVideoTag: {
    position: 'absolute',
    bottom: 2,
    fontSize: 7.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  videoPlayerBox: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  videoLoaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 22, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPosterBox: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0B132B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPosterImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  videoPosterScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 22, 0.46)',
  },
  videoPlayCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  videoPlayTriangle: {
    fontSize: 20,
    color: '#1E3A8A',
    marginLeft: 3,
    fontWeight: '900',
  },
  videoBadgePill: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: 'rgba(4, 8, 20, 0.78)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  videoBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  infoSection: {
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    marginRight: 8,
  },
  catPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  deliveryPill: {
    backgroundColor: 'rgba(246, 196, 83, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(246, 196, 83, 0.35)',
  },
  deliveryPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#F59E0B',
  },
  titleRow: {
    marginBottom: 10,
  },
  productTitle: {
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 28,
    letterSpacing: 0.2,
  },
  priceBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  price: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  mrp: {
    fontSize: 14,
    textDecorationLine: 'line-through',
    marginLeft: 8,
  },
  discountBadge: {
    backgroundColor: '#F6C453',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    shadowColor: '#F6C453',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  discountText: {
    color: '#050816',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  taxNote: {
    fontSize: 11,
    marginBottom: 12,
  },
  stockBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 16,
    gap: 7,
  },
  stockDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  stockBannerText: {
    fontSize: 12,
    fontWeight: '800',
  },
  variantRow: {
    flexDirection: 'row',
    gap: 10,
    paddingRight: 8,
  },
  variantChip: {
    borderWidth: 1.4,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: 120,
    gap: 3,
  },
  variantChipTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  variantChipPrice: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  variantChipStock: {
    fontSize: 11,
    fontWeight: '700',
  },
  specsCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  specLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  specValue: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
  },
  specExpiryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  expiryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  expiryPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  featureCard: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginHorizontal: 3,
  },
  featureLabel: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
    letterSpacing: 0.2,
  },
  highlightCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 18,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  checkCircle: {
    marginRight: 10,
  },
  highlightText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
    fontWeight: '500',
  },
  section: {
    marginBottom: 18,
  },
  descriptionCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  descriptionText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  relatedCard: {
    width: 130,
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 12,
  },
  relatedImg: {
    width: '100%',
    height: 94,
    borderRadius: 12,
    marginBottom: 8,
  },
  relatedName: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  relatedPrice: {
    fontSize: 13,
    fontWeight: '800',
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 24,
    borderTopWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 16,
  },
  totalBox: {
    justifyContent: 'center',
  },
  totalLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  mainAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 26,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  mainAddBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 8,
    letterSpacing: 0.3,
  },
  stepperActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dualActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  stepperBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 22,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepQtyText: {
    fontSize: 16,
    fontWeight: '900',
    marginHorizontal: 12,
  },
  viewCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 22,
  },
  viewCartText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    marginRight: 6,
  },
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenCloseBtn: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  fullscreenCloseText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
