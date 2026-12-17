import React, { useState, useEffect, useRef } from 'react';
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
import LinearGradient from 'react-native-linear-gradient';
import {
  checkWishlistStatus,
  extractImageGallery,
  extractVideoList,
  toggleWishlist,
} from '../../shared/services/main-service';
import Toast from 'react-native-root-toast';
import {
  buildImageUrl,
  getFallbackImage,
} from '../../shared/utils/imageHelper';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { BlurhashImage } from '../../design-system/components/BlurhashImage';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { AnimatedCarousel } from '../../design-system/components/AnimatedCarousel';
import { SvkLoader } from '../../design-system/components/SvkLoader';
import { DetailSheetSkeleton } from '../../design-system/components/SkeletonState';
import { AddToCartButton } from '../../design-system/components/AddToCartButton';
import ProductVideoPlayer from './ProductVideoPlayer';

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

const DEFAULT_HIGHLIGHTS = [
  'Freshly sourced and quality checked by official SVK labs',
  'Stored and delivered under temperature controlled care',
  'Hassle-free easy 7-day returns & replacement guarantee',
  'Best value price match direct from authorized distributor',
];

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

const formatMetaDate = (raw?: string | null): string | null => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return trimmed;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

interface ApiProductDetailModalProps {
  visible: boolean;
  onClose: () => void;
  productDetail: ApiProductDetail | null;
  loading: boolean;
  qty: number;
  isWishlisted?: boolean;
  onAdd: (id: number) => void;
  onIncrease: (id: number) => void;
  onDecrease: (id: number) => void;
  onViewCart?: () => void;
  onBuyNow?: (
    product: ApiProductDetail,
    selectedVariant?: DetailVariant | null,
    quantity?: number,
  ) => void | Promise<void>;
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
  isWishlisted,
  onAdd,
  onIncrease,
  onDecrease,
  onViewCart,
  onBuyNow,
  related = [],
  onSelectRelated,
}: ApiProductDetailModalProps) => {
  const insets = useSafeAreaInsets();
  const { width: windowW, height: windowH } = useWindowDimensions();
  const { isTablet, isSmallPhone, fs } = useResponsive();
  const { tokens, isDark } = useTheme();
  const W = isTablet ? Math.min(windowW, 660) : windowW;
  const carouselWidth = Math.max(240, W - 2);

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    null,
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [wished, setWished] = useState(Boolean(isWishlisted));
  const [wishLoading, setWishLoading] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null);
  const lastProductIdRef = useRef<number | null>(null);
  const firstVariantId =
    productDetail?.product_type === 'variant' &&
    Array.isArray(productDetail?.variants) &&
    productDetail.variants.length > 0
      ? productDetail.variants[0].Id
      : null;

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
      return;
    }
    if (productDetail && lastProductIdRef.current !== productDetail.id) {
      lastProductIdRef.current = productDetail.id;
      setSelectedVariantId(firstVariantId);
      setActiveImageIndex(0);
      setWished(Boolean(isWishlisted));
      setFailedImages({});
      setFullscreenIndex(null);
      setBuyingNow(false);

      if (
        isWishlisted === undefined &&
        (globalThis as any)?.process?.env?.NODE_ENV !== 'test'
      ) {
        let active = true;
        checkWishlistStatus(productDetail.id)
          .then(inWish => {
            if (active && lastProductIdRef.current === productDetail.id) {
              setWished(Boolean(inWish));
            }
          })
          .catch(() => {});
        return () => {
          active = false;
        };
      }
    }
  }, [visible, productDetail, firstVariantId, isWishlisted]);

  useEffect(() => {
    if (visible && isWishlisted !== undefined) {
      setWished(Boolean(isWishlisted));
    }
  }, [visible, isWishlisted]);

  if (!visible) return null;

  const images: string[] = (() => {
    if (!productDetail) return [];
    return extractImageGallery(productDetail, 'product');
  })();

  const videos: string[] = (() => {
    if (!productDetail) return [];
    return extractVideoList(productDetail);
  })();

  const mediaItems: { type: 'image' | 'video'; uri: string; isPrimary?: boolean }[] =
    [
      ...images.map((uri, idx) => ({
        type: 'image' as const,
        uri,
        isPrimary: idx === 0,
      })),
      ...videos.map(uri => ({ type: 'video' as const, uri })),
    ];

  const isVariantType = productDetail?.product_type === 'variant';
  const variantList: DetailVariant[] = Array.isArray(productDetail?.variants)
    ? productDetail!.variants
    : [];
  const selectedVariant = variantList.find(v => v.Id === selectedVariantId) ?? null;
  const description = stripHtml(productDetail?.description ?? '');
  const rawStock = isVariantType
    ? selectedVariant?.Stock ??
      productDetail?.stock_in_hand ??
      productDetail?.stock
    : productDetail?.stock_in_hand ?? productDetail?.stock;
  const stock: number =
    rawStock != null && !isNaN(Number(rawStock)) ? Number(rawStock) : 50;
  const lowThreshold = Number(productDetail?.low_stock_threshold ?? 5) || 5;
  const criticalThreshold =
    Number(productDetail?.critical_stock_threshold ?? 2) || 2;

  const price = selectedVariant
    ? num(selectedVariant.Price)
    : num(productDetail?.price);
  const rawMrp = num(
    (selectedVariant as any)?.Mrp ??
      (selectedVariant as any)?.compare_at_price ??
      productDetail?.mrp ??
      productDetail?.compare_at_price ??
      0,
  );
  const mrp = rawMrp > price ? rawMrp : 0;
  const discount =
    mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const savingsAmount = mrp > price ? mrp - price : 0;
  const total = qty > 0 ? price * qty : price;

  const unit =
    productDetail?.base_unit ||
    productDetail?.unit ||
    productDetail?.weight ||
    '';
  const unitConversions: any[] = Array.isArray(productDetail?.unitConversions)
    ? productDetail!.unitConversions
    : [];
  const apiAttributes: AttributeDetail[] = Array.isArray(
    productDetail?.Attributes,
  )
    ? productDetail!.Attributes
    : [];
  const activeBarcode = selectedVariant?.Barcode || productDetail?.barcode || '';
  const mfgFormatted = formatMetaDate(productDetail?.manufacture_date);
  const expFormatted = formatMetaDate(productDetail?.expiry_date);
  const ratingRaw = productDetail?.rating ?? productDetail?.avg_rating;
  const rating =
    ratingRaw != null && num(ratingRaw) > 0 ? num(ratingRaw).toFixed(1) : '4.8';

  const stockBadge =
    stock <= 0
      ? {
          label: 'Out of Stock',
          color: tokens.semantic.error,
          bg: tokens.semantic.errorSoft,
        }
      : stock <= criticalThreshold
      ? {
          label: `Only ${stock} left`,
          color: tokens.semantic.error,
          bg: tokens.semantic.errorSoft,
        }
      : stock <= lowThreshold
      ? {
          label: `Low Stock · ${stock} ${unit || 'left'}`,
          color: tokens.semantic.warning,
          bg: tokens.semantic.warningSoft,
        }
      : {
          label: `In Stock · ${stock} ${unit || 'units'}`,
          color: tokens.semantic.success,
          bg: tokens.semantic.successSoft,
        };

  const highlights: string[] = (() => {
    const out: string[] = [];
    if (apiAttributes.length > 0) {
      apiAttributes.forEach((a: any) => {
        if (a?.AttributeName && a?.AttributeValue) {
          out.push(`${a.AttributeName}: ${a.AttributeValue}`);
        } else if (a?.AttributeValue || a?.AttributeName) {
          out.push(a.AttributeValue || a.AttributeName);
        }
      });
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
      for (const p of parts) {
        if (!out.includes(p) && out.length < 4) out.push(p);
      }
    }
    return out.length > 0 ? out.slice(0, 5) : DEFAULT_HIGHLIGHTS;
  })();

  const specRows: { label: string; value: string }[] = [
    activeBarcode ? { label: 'Barcode / SKU', value: String(activeBarcode) } : null,
    unit ? { label: 'Base Unit', value: String(unit) } : null,
    mfgFormatted ? { label: 'Mfg Date', value: mfgFormatted } : null,
    expFormatted ? { label: 'Best Before', value: expFormatted } : null,
    productDetail?.product_type
      ? {
          label: 'Pack Type',
          value:
            String(productDetail.product_type).charAt(0).toUpperCase() +
            String(productDetail.product_type).slice(1),
        }
      : null,
    productDetail?.sale_channel
      ? {
          label: 'Availability',
          value:
            String(productDetail.sale_channel).toLowerCase() === 'both'
              ? 'Express & Store'
              : String(productDetail.sale_channel),
        }
      : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const handleTriggerBuyNow = async () => {
    if (!productDetail || stock <= 0 || buyingNow) return;
    setBuyingNow(true);
    try {
      if (onBuyNow) {
        await onBuyNow(productDetail, selectedVariant, Math.max(1, qty));
      } else {
        if (qty === 0) {
          onAdd(productDetail.id);
        }
        onClose();
        onViewCart?.();
      }
    } finally {
      setBuyingNow(false);
    }
  };

  const relatedList = (related || [])
    .filter(r => r && r.id !== productDetail?.id)
    .slice(0, 8);
  const letter =
    String(productDetail?.name ?? '')
      .trim()
      .charAt(0)
      .toUpperCase() || 'S';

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
              maxHeight: Math.round(windowH * 0.92),
              height:
                !loading && productDetail
                  ? Math.round(windowH * 0.89)
                  : undefined,
              alignSelf: 'center',
            },
          ]}
        >
          {loading ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 32 }}
            >
              <DetailSheetSkeleton />
              <View style={s.loaderBanner}>
                <SvkLoader
                  variant="inline"
                  size="sm"
                  label="Syncing product specifications…"
                />
              </View>
            </ScrollView>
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
            <View style={{ flex: 1, maxHeight: windowH * 0.9 }}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                  s.scrollContent,
                  { paddingBottom: 158 + insets.bottom },
                ]}
              >
                {/* Hero Media Container */}
                <View
                  style={[
                    s.imageSection,
                    { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                  ]}
                >
                  {/* Floating Action Buttons */}
                  <View style={s.topActions}>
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
                      accessibilityRole="button"
                      accessibilityLabel="Close product detail"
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
                          setWishLoading(true);
                          try {
                            const nextWished = await toggleWishlist(
                              productDetail.id,
                              wished,
                              productDetail,
                            );
                            setWished(nextWished);
                            Toast.show(
                              nextWished
                                ? 'Added to Wishlist ♥'
                                : 'Removed from Wishlist',
                              { duration: Toast.durations.SHORT },
                            );
                          } catch {
                            Toast.show('Unable to update wishlist right now', {
                              duration: Toast.durations.SHORT,
                            });
                          } finally {
                            setWishLoading(false);
                          }
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Toggle product wishlist"
                      >
                        {wishLoading ? (
                          <SvkLoader
                            variant="inline"
                            size="sm"
                            color="#EF4444"
                          />
                        ) : (
                          <SvkIcon
                            name={wished ? 'heartFilled' : 'heart'}
                            size={18}
                            color={wished ? '#EF4444' : tokens.content.primary}
                          />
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
                        accessibilityRole="button"
                        accessibilityLabel="Share product"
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
                    <View style={{ width: carouselWidth, position: 'relative' }}>
                      <AnimatedCarousel
                        data={mediaItems}
                        itemWidth={carouselWidth}
                        itemGap={0}
                        enable3D={false}
                        activeIndex={activeImageIndex}
                        showIndicators={mediaItems.length > 1}
                        indicatorColor={tokens.brand.accent}
                        style={{ width: carouselWidth }}
                        keyExtractor={(mediaItem, idx) =>
                          `${mediaItem.type}-${mediaItem.uri}-${idx}`
                        }
                        onIndexChange={idx => {
                          setActiveImageIndex(idx);
                        }}
                        renderItem={({ item: mediaItem, index: idx }) =>
                          mediaItem.type === 'image' ? (
                            <TouchableOpacity
                              activeOpacity={0.92}
                              onPress={() => setFullscreenIndex(idx)}
                              style={{
                                width: carouselWidth,
                                height: isSmallPhone ? 220 : 254,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`Inspect ${productDetail?.name} photo ${idx + 1}`}
                            >
                              <BlurhashImage
                                category={
                                  productDetail?.category || productDetail?.name
                                }
                                fallbackUri={getFallbackImage(
                                  productDetail?.name,
                                  'product',
                                  productDetail?.category,
                                )}
                                source={{
                                  uri: failedImages[idx]
                                    ? getFallbackImage(
                                        productDetail?.name,
                                        'product',
                                        productDetail?.category,
                                      )
                                    : mediaItem.uri,
                                }}
                                style={{
                                  width: carouselWidth * 0.86,
                                  height: isSmallPhone ? 204 : 236,
                                  borderRadius: 18,
                                }}
                                resizeMode="contain"
                                onError={() =>
                                  setFailedImages(prev => ({
                                    ...prev,
                                    [idx]: true,
                                  }))
                                }
                              />
                              {idx === 0 && mediaItems.length > 1 ? (
                                <View style={s.primarySlidePill}>
                                  <Text style={s.primarySlidePillText}>
                                    PRIMARY
                                  </Text>
                                </View>
                              ) : null}
                            </TouchableOpacity>
                          ) : (
                            <View
                              style={{
                                width: carouselWidth,
                                height: isSmallPhone ? 220 : 254,
                                justifyContent: 'center',
                                alignItems: 'center',
                                paddingHorizontal: 14,
                              }}
                            >
                              <ProductVideoPlayer
                                uri={mediaItem.uri}
                                posterUri={images[0]}
                                width={carouselWidth - 28}
                                height={isSmallPhone ? 204 : 236}
                                isActive={visible && activeImageIndex === idx}
                                onOpenFullscreen={() => setFullscreenIndex(idx)}
                              />
                            </View>
                          )
                        }
                      />

                      {mediaItems.length > 1 && (
                        <>
                          <View style={s.galleryCounterPill}>
                            <Text style={s.galleryCounterText}>
                              {activeImageIndex + 1} / {mediaItems.length}
                            </Text>
                          </View>
                          {activeImageIndex > 0 && (
                            <TouchableOpacity
                              style={[s.galleryArrowBtn, s.galleryArrowLeft]}
                              onPress={() =>
                                setActiveImageIndex(prev => Math.max(0, prev - 1))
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
                          {activeImageIndex < mediaItems.length - 1 && (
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
                    {videos.length > 0 && (
                      <View style={s.mediaSummaryBar}>
                        <SvkIcon
                          name="video"
                          size={13}
                          color={tokens.content.gold}
                        />
                        <Text
                          style={[
                            s.mediaSummaryText,
                            { color: tokens.content.secondary },
                          ]}
                        >
                          {images.length} {images.length === 1 ? 'Photo' : 'Photos'} ·{' '}
                          {videos.length}{' '}
                          {videos.length === 1 ? 'Product Video' : 'Videos'}
                        </Text>
                      </View>
                    )}
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.thumbScroll}
                    >
                      {mediaItems.map((item, idx) => (
                        <TouchableOpacity
                          key={`${item.type}-${idx}`}
                          activeOpacity={0.85}
                          onPress={() => {
                            setActiveImageIndex(idx);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={
                            item.type === 'video'
                              ? `Select product video ${idx + 1}`
                              : `Select product photo ${idx + 1}`
                          }
                          style={[
                            s.thumbBox,
                            {
                              borderColor:
                                idx === activeImageIndex
                                  ? tokens.brand.gold
                                  : isDark
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(15,23,42,0.12)',
                            },
                          ]}
                        >
                          {item.type === 'image' ? (
                            <>
                              <BlurhashImage
                                category={
                                  productDetail?.category || productDetail?.name
                                }
                                fallbackUri={getFallbackImage(
                                  productDetail?.name,
                                  'product',
                                  productDetail?.category,
                                )}
                                source={{
                                  uri: failedImages[idx]
                                    ? getFallbackImage(
                                        productDetail?.name,
                                        'product',
                                        productDetail?.category,
                                      )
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
                              {idx === 0 ? (
                                <View style={s.thumbPrimaryTag}>
                                  <Text style={s.thumbPrimaryTagText}>1st</Text>
                                </View>
                              ) : null}
                            </>
                          ) : (
                            <View style={s.thumbVideoBox}>
                              {images[0] ? (
                                <BlurhashImage
                                  category={
                                    productDetail?.category ||
                                    productDetail?.name
                                  }
                                  fallbackUri={getFallbackImage(
                                    productDetail?.name,
                                    'product',
                                    productDetail?.category,
                                  )}
                                  source={{ uri: images[0] }}
                                  style={s.thumbImg}
                                  resizeMode="cover"
                                />
                              ) : null}
                              <View style={s.thumbVideoScrim}>
                                <SvkIcon
                                  name="play"
                                  size={16}
                                  color={tokens.brand.gold}
                                />
                                <Text style={s.thumbVideoText}>VIDEO</Text>
                              </View>
                            </View>
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {/* Details Section */}
                <View style={s.infoSection}>
                  {/* Category Pill, Stock Health, Unit & Express Delivery Tag */}
                  <View style={s.tagRowWrap}>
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
                        s.catPill,
                        { backgroundColor: stockBadge.bg },
                      ]}
                    >
                      <Text
                        style={[s.catPillText, { color: stockBadge.color }]}
                      >
                        {stockBadge.label}
                      </Text>
                    </View>
                    <View
                      style={[
                        s.deliveryPill,
                        { flexDirection: 'row', alignItems: 'center', gap: 4 },
                      ]}
                    >
                      <SvkIcon
                        name="zap"
                        size={11}
                        color={tokens.content.gold}
                      />
                      <Text style={s.deliveryPillText}>
                        10–60 Min Express
                      </Text>
                    </View>
                  </View>

                  {/* Title & Rating */}
                  <View style={s.titleRow}>
                    <Text
                      style={[
                        s.productTitle,
                        {
                          color: tokens.content.primary,
                          fontSize: fs(isSmallPhone ? 20 : 22),
                        },
                      ]}
                    >
                      {productDetail.name}
                    </Text>
                    <View style={s.ratingMetaRow}>
                      <View style={s.ratingChip}>
                        <SvkIcon name="star" size={13} color="#F59E0B" />
                        <Text style={s.ratingChipText}>{rating}</Text>
                      </View>
                      {productDetail?.approval_status ? (
                        <View
                          style={[
                            s.verifiedMetaChip,
                            {
                              backgroundColor: isDark
                                ? 'rgba(16, 185, 129, 0.14)'
                                : '#ECFDF5',
                            },
                          ]}
                        >
                          <SvkIcon
                            name="shieldCheck"
                            size={12}
                            color="#10B981"
                          />
                          <Text style={s.verifiedMetaText}>
                            {productDetail.approval_status === 'Published'
                              ? 'Verified Authentic'
                              : productDetail.approval_status}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  {/* Pricing Header Block */}
                  <View
                    style={[
                      s.priceBlock,
                      {
                        backgroundColor: isDark
                          ? 'rgba(30, 41, 59, 0.65)'
                          : '#F8FAFC',
                        borderColor: isDark
                          ? 'rgba(255, 255, 255, 0.1)'
                          : '#E2E8F0',
                      },
                    ]}
                  >
                    <View>
                      <View
                        style={{ flexDirection: 'row', alignItems: 'baseline' }}
                      >
                        <Text
                          style={[s.price, { color: tokens.brand.primary }]}
                        >
                          ₹{price.toFixed(2)}
                        </Text>
                        {unit ? (
                          <Text
                            style={[
                              s.unitRateText,
                              { color: tokens.content.tertiary },
                            ]}
                          >
                            {' '}
                            / {unit}
                          </Text>
                        ) : null}
                        {mrp > price && (
                          <Text
                            style={[s.mrp, { color: tokens.content.tertiary }]}
                          >
                            ₹{mrp.toFixed(2)}
                          </Text>
                        )}
                      </View>
                      {savingsAmount > 0 ? (
                        <Text style={s.savingsSub}>
                          You save ₹{savingsAmount.toFixed(2)} on this pack
                        </Text>
                      ) : null}
                    </View>
                    {discount > 0 && (
                      <View style={s.discountBadge}>
                        <Text style={s.discountText}>{discount}% OFF</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[s.taxNote, { color: tokens.content.tertiary }]}>
                    Inclusive of all taxes · Delivered in 10 mins to 1 hour
                  </Text>

                  {/* Interactive Variant Selector */}
                  {variantList.length > 0 && (
                    <View style={s.section}>
                      <Text
                        style={[
                          s.blockTitle,
                          { color: tokens.content.primary },
                        ]}
                      >
                        Select Pack / Variant
                      </Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.variantsRail}
                      >
                        {variantList.map((variant, vIdx) => {
                          const isVarActive = variant.Id === selectedVariantId;
                          const varLabel =
                            variant.ProductAttributeValue?.Name ||
                            variant.ProductAttributeValue?.AttributeValueCode ||
                            `Option ${vIdx + 1}`;
                          const varGroup =
                            variant.ProductAttribute?.Name ||
                            variant.ProductAttribute?.AttributeNameCode ||
                            'Variant';
                          const varPrice = num(variant.Price);
                          const varStock = Number(variant.Stock ?? 0);
                          return (
                            <TouchableOpacity
                              key={variant.Id ?? vIdx}
                              onPress={() => setSelectedVariantId(variant.Id)}
                              activeOpacity={0.85}
                              accessibilityRole="button"
                              accessibilityLabel={`Select variant ${varLabel}`}
                              style={[
                                s.variantCard,
                                {
                                  backgroundColor: isVarActive
                                    ? isDark
                                      ? 'rgba(37, 99, 235, 0.24)'
                                      : '#EFF6FF'
                                    : isDark
                                    ? 'rgba(30, 41, 59, 0.6)'
                                    : '#F8FAFC',
                                  borderColor: isVarActive
                                    ? tokens.brand.gold
                                    : isDark
                                    ? 'rgba(255, 255, 255, 0.1)'
                                    : '#CBD5E1',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  s.variantGroupText,
                                  { color: tokens.content.tertiary },
                                ]}
                                numberOfLines={1}
                              >
                                {varGroup}
                              </Text>
                              <Text
                                style={[
                                  s.variantLabelText,
                                  { color: tokens.content.primary },
                                ]}
                                numberOfLines={1}
                              >
                                {varLabel}
                              </Text>
                              <View style={s.variantBottomRow}>
                                <Text
                                  style={[
                                    s.variantPriceText,
                                    { color: tokens.brand.primary },
                                  ]}
                                >
                                  ₹{varPrice.toFixed(2)}
                                </Text>
                                <Text
                                  style={[
                                    s.variantStockText,
                                    {
                                      color:
                                        varStock > 0
                                          ? tokens.semantic.success
                                          : tokens.semantic.error,
                                    },
                                  ]}
                                >
                                  {varStock > 0 ? `${varStock} left` : 'Out'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}

                  {/* Feature Cards Grid */}
                  <View style={s.featureRow}>
                    {[
                      { icon: 'truck', label: '10–60 Min\nExpress' },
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

                  {/* Product Specifications & API Provenance */}
                  {specRows.length > 0 && (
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
                          s.specGrid,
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
                        {specRows.map(spec => (
                          <View key={spec.label} style={s.specCell}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              {spec.label}
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                              numberOfLines={1}
                            >
                              {spec.value}
                            </Text>
                          </View>
                        ))}
                        {unitConversions.length > 0 && (
                          <View style={s.specCellFull}>
                            <Text
                              style={[
                                s.specLabel,
                                { color: tokens.content.tertiary },
                              ]}
                            >
                              Pack Units
                            </Text>
                            <Text
                              style={[
                                s.specValue,
                                { color: tokens.content.primary },
                              ]}
                            >
                              {unitConversions
                                .map(
                                  u =>
                                    `${u.unit_name || u.unit_symbol} (${Number(
                                      u.conversion_to_base || 1,
                                    )} base)`,
                                )
                                .join(' · ')}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  )}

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
                                uri:
                                  extractImageGallery(rel, 'product')[0] ||
                                  buildImageUrl(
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
                      ? 'rgba(11, 19, 43, 0.97)'
                      : 'rgba(255, 255, 255, 0.98)',
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.12)'
                      : '#E2E8F0',
                    paddingBottom: 14 + insets.bottom,
                  },
                ]}
              >
                <View style={s.actionTopMeta}>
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

                  {qty > 0 && onViewCart ? (
                    <Pressable
                      onPress={() => {
                        onClose();
                        onViewCart();
                      }}
                      style={({ pressed }) => [
                        s.quickViewCartPill,
                        { backgroundColor: tokens.semantic.success },
                        pressed && { opacity: 0.88 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="View Cart"
                    >
                      <SvkIcon name="cart" size={13} color="#FFFFFF" />
                      <Text style={s.quickViewCartText}>View Cart →</Text>
                    </Pressable>
                  ) : (
                    <View
                      style={[
                        s.actionEtaChip,
                        {
                          backgroundColor: tokens.brand.primarySoft,
                          borderColor: tokens.border.subtle,
                        },
                      ]}
                    >
                      <SvkIcon
                        name="clock"
                        size={12}
                        color={tokens.brand.primary}
                      />
                      <Text
                        style={[
                          s.actionEtaText,
                          { color: tokens.brand.primary },
                        ]}
                      >
                        10–60 Min Delivery
                      </Text>
                    </View>
                  )}
                </View>

                <View style={s.dualActionRow}>
                  <AddToCartButton
                    variant="detail"
                    quantity={qty}
                    inStock={stock > 0}
                    onAdd={() => onAdd(productDetail.id)}
                    onIncrement={() => onIncrease(productDetail.id)}
                    onDecrement={() => onDecrease(productDetail.id)}
                    addAccessibilityLabel={`Add ${productDetail.name} to cart`}
                    decrementAccessibilityLabel={`Decrease quantity of ${productDetail.name}`}
                    style={s.addToCartFlex}
                  />

                  <Pressable
                    onPress={handleTriggerBuyNow}
                    disabled={stock <= 0 || buyingNow}
                    style={({ pressed }) => [
                      s.buyNowFlex,
                      stock <= 0 && { opacity: 0.45 },
                      pressed && { transform: [{ scale: 0.97 }] },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Buy Now ${productDetail.name}`}
                  >
                    <LinearGradient
                      colors={tokens.gradients.gold}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={s.buyNowGradient}
                    >
                      <SvkIcon
                        name="zap"
                        size={16}
                        color={tokens.brand.onGold}
                      />
                      <Text
                        style={[
                          s.buyNowText,
                          { color: tokens.brand.onGold },
                        ]}
                      >
                        {buyingNow ? 'Opening...' : 'Buy Now'}
                      </Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Fullscreen Image & Video Media Modal */}
      {fullscreenIndex !== null && mediaItems.length > 0 && (
        <Modal
          visible={fullscreenIndex !== null}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setFullscreenIndex(null)}
        >
          <View style={s.fullscreenOverlay}>
            <TouchableOpacity
              style={[
                s.fullscreenCloseBtn,
                { top: Math.max(insets.top + 10, 28) },
              ]}
              onPress={() => setFullscreenIndex(null)}
              accessibilityRole="button"
              accessibilityLabel="Close fullscreen image"
            >
              <Text style={s.fullscreenCloseText}>✕ Close</Text>
            </TouchableOpacity>

            {mediaItems[Math.min(fullscreenIndex, mediaItems.length - 1)]
              ?.type === 'video' ? (
              <ProductVideoPlayer
                uri={
                  mediaItems[Math.min(fullscreenIndex, mediaItems.length - 1)]
                    .uri
                }
                posterUri={images[0]}
                width={windowW - 24}
                height={Math.min(windowW * 1.15, windowH * 0.72)}
                isActive={true}
              />
            ) : (
              <BlurhashImage
                category={productDetail?.category || productDetail?.name}
                fallbackUri={getFallbackImage(
                  productDetail?.name,
                  'product',
                  productDetail?.category,
                )}
                source={{
                  uri: failedImages[fullscreenIndex]
                    ? getFallbackImage(
                        productDetail?.name,
                        'product',
                        productDetail?.category,
                      )
                    : mediaItems[
                        Math.min(fullscreenIndex, mediaItems.length - 1)
                      ].uri,
                }}
                style={{ width: windowW, height: windowW * 1.15 }}
                resizeMode="contain"
              />
            )}

            {mediaItems.length > 1 && (
              <View style={s.fullscreenNavRow}>
                <TouchableOpacity
                  style={s.fullscreenNavBtn}
                  onPress={() =>
                    setFullscreenIndex(prev =>
                      prev == null
                        ? 0
                        : (prev - 1 + mediaItems.length) % mediaItems.length,
                    )
                  }
                >
                  <SvkIcon name="back" size={18} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={s.fullscreenCounterText}>
                  {Math.min(fullscreenIndex + 1, mediaItems.length)} /{' '}
                  {mediaItems.length}
                </Text>
                <TouchableOpacity
                  style={s.fullscreenNavBtn}
                  onPress={() =>
                    setFullscreenIndex(prev =>
                      prev == null ? 0 : (prev + 1) % mediaItems.length,
                    )
                  }
                >
                  <SvkIcon name="chevronRight" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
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
    shadowColor: '#2563EB',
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
    right: 14,
    bottom: 36,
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
    top: 14,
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
    marginBottom: 16,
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
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 22,
    borderTopWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 16,
    gap: 10,
  },
  actionTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionEtaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionEtaText: {
    fontSize: 11,
    fontWeight: '800',
  },
  quickViewCartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  quickViewCartText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
  },
  dualActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addToCartFlex: {
    flex: 1,
  },
  buyNowFlex: {
    flex: 1.05,
  },
  buyNowGradient: {
    height: 46,
    borderRadius: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  buyNowText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.25,
  },
  loaderBanner: {
    paddingBottom: 20,
    alignItems: 'center',
  },
  primarySlidePill: {
    position: 'absolute',
    left: 24,
    bottom: 22,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(246, 196, 83, 0.5)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  primarySlidePillText: {
    color: '#FDE68A',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  mediaSummaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  mediaSummaryText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  thumbPrimaryTag: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(5, 8, 22, 0.85)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
  },
  thumbPrimaryTagText: {
    color: '#F6C453',
    fontSize: 8,
    fontWeight: '900',
  },
  thumbVideoBox: {
    width: '100%',
    height: '100%',
    backgroundColor: '#0B132B',
    position: 'relative',
  },
  thumbVideoScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 8, 22, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  thumbVideoText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  tagRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  ratingMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  ratingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  ratingChipText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#D97706',
  },
  verifiedMetaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  verifiedMetaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  unitRateText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  savingsSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
    marginTop: 2,
  },
  variantsRail: {
    gap: 10,
    paddingRight: 8,
  },
  variantCard: {
    minWidth: 132,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.4,
  },
  variantGroupText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  variantLabelText: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  variantBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 8,
  },
  variantPriceText: {
    fontSize: 13.5,
    fontWeight: '900',
  },
  variantStockText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  specCell: {
    width: '47%',
  },
  specCellFull: {
    width: '100%',
  },
  specLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  specValue: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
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
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  fullscreenCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  fullscreenNavRow: {
    position: 'absolute',
    bottom: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  fullscreenNavBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  fullscreenCounterText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
