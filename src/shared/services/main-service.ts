import axios from 'axios';
import { authHeaderNew } from '../services/auth-header';
import Defaults from '../../config';
import { getAsyncData, setAsyncData } from '../utils/storage';
import {
  buildImageGallery,
  buildImageUrl,
  buildMediaUrl,
  collectRawImageInputs,
  collectRawVideoInputs,
  getFallbackImage,
  isFallbackImageUrl,
  isVideoMediaUrl,
} from '../utils/imageHelper';
import { Alert } from 'react-native';
import RootNavigation from '../../navigation/RootNavigation';
import authService from './auth.service';
import {
  extractAuthPayload,
  isStoredCustomerSession,
  persistCustomerSession,
} from './customerSession';
import { SecureStorageService } from '../../services/security/secureStorage';

const API_URL = Defaults.apis.baseUrl + Defaults.apis.public.base;
const HTTP_TIMEOUT_MS = 25000;

/* -------------------------------------------------------------------------- */
/*                            BASE HTTP HELPERS                               */
/* -------------------------------------------------------------------------- */

export const getData = async (url: string): Promise<any | null> => {
  try {
    const result: any = await axios({
      method: 'GET',
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      headers: { ...(await authHeaderNew()) },
    });
    return result;
  } catch {
    return null;
  }
};

export const getLiveData = async (url: string): Promise<any | null> => {
  return getData(url);
};

export const getOOSData = async (url: string): Promise<any | null> => {
  return getData(url);
};

export const localGetData = async (url: string): Promise<any | null> => {
  return getData(url);
};

export const getPublicData = async (url: string): Promise<any | null> => {
  try {
    const result: any = await axios({
      method: 'GET',
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      headers: {
        'Content-Type': 'application/json',
        ...(Defaults.apis.api_key
          ? { API_KEY: String(Defaults.apis.api_key) }
          : {}),
      },
    });
    return result;
  } catch {
    return null;
  }
};

export const postData = async (url: string, data: any): Promise<any | null> => {
  try {
    const result: any = await axios({
      method: 'POST',
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      data,
      headers: { ...(await authHeaderNew()) },
    });
    return result;
  } catch {
    return null;
  }
};

export const postFormData = async (
  url: string,
  data: any,
  onProgress?: (percent: number) => void,
): Promise<any> => {
  try {
    const fullUrl = `${API_URL}${url}`;
    const headers: Record<string, string> = {
      ...(Defaults.apis.api_key
        ? { API_KEY: String(Defaults.apis.api_key) }
        : {}),
      ...(await authHeaderNew()),
    };

    onProgress?.(30);
    const response = await fetch(fullUrl, {
      method: 'POST',
      body: data,
      headers,
    });

    onProgress?.(90);
    const text = await response.text();

    let resultData = null;
    try {
      resultData = JSON.parse(text);
    } catch {
      resultData = text;
    }

    return {
      status: response.status,
      data: resultData,
      ok: response.ok,
    };
  } catch (error) {
    if (__DEV__) {
      console.warn('postFormData failed');
    }
    throw error;
  }
};

export const putData = async (url: string, data: any): Promise<any | null> => {
  try {
    const result: any = await axios({
      method: 'PUT',
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      data,
      headers: {
        'Content-Type': 'application/json',
        ...(await authHeaderNew()),
      },
    });
    return result;
  } catch {
    return null;
  }
};

export const deleteData = async (url: string): Promise<any | null> => {
  try {
    const result: any = await axios({
      method: 'DELETE',
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      headers: { ...(await authHeaderNew()) },
    });
    return result;
  } catch {
    return null;
  }
};

export const patchData = async (
  url: string,
  data: any,
): Promise<any | null> => {
  try {
    const result: any = await axios({
      method: 'PATCH',
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      data,
      headers: {
        'Content-Type': 'application/json',
        ...(await authHeaderNew()),
      },
    });
    return result;
  } catch {
    return null;
  }
};

export const putFormData = async (url: string, data: any): Promise<any> => {
  try {
    const fullUrl = `${API_URL}${url}`;
    const headers: Record<string, string> = {
      ...(Defaults.apis.api_key
        ? { API_KEY: String(Defaults.apis.api_key) }
        : {}),
      ...(await authHeaderNew()),
    };
    const response = await fetch(fullUrl, {
      method: 'PUT',
      body: data,
      headers,
    });
    const text = await response.text();
    let resultData = null;
    try {
      resultData = JSON.parse(text);
    } catch {
      resultData = text;
    }
    return { status: response.status, data: resultData, ok: response.ok };
  } catch (error) {
    if (__DEV__) {
      console.warn('putFormData failed');
    }
    throw error;
  }
};

/* -------------------------------------------------------------------------- */
/*                          LIVE EVENT PUB/SUB & UTILS                        */
/* -------------------------------------------------------------------------- */

type CartListener = (items: any[]) => void;
type WishlistListener = (items: any[]) => void;

const cartListeners = new Set<CartListener>();
const wishlistListeners = new Set<WishlistListener>();

export const subscribeCartUpdates = (listener: CartListener): (() => void) => {
  cartListeners.add(listener);
  return () => {
    cartListeners.delete(listener);
  };
};

export const emitCartUpdate = (items: any[]) => {
  cartListeners.forEach(listener => {
    try {
      listener(items);
    } catch {
      // ignore listener callback failure
    }
  });
};

export const subscribeWishlistUpdates = (
  listener: WishlistListener,
): (() => void) => {
  wishlistListeners.add(listener);
  return () => {
    wishlistListeners.delete(listener);
  };
};

export const emitWishlistUpdate = (items: any[]) => {
  wishlistListeners.forEach(listener => {
    try {
      listener(items);
    } catch {
      // ignore listener callback failure
    }
  });
};

const collectPrimaryFlaggedInputs = (source: unknown): string[] => {
  if (!source) return [];
  if (typeof source === 'string') {
    const trimmed = source.trim();
    if (
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('{') && trimmed.endsWith('}'))
    ) {
      try {
        return collectPrimaryFlaggedInputs(JSON.parse(trimmed));
      } catch {
        return [];
      }
    }
    return [];
  }
  if (Array.isArray(source)) {
    const out: string[] = [];
    for (const entry of source) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as Record<string, unknown>;
        const flag =
          rec.is_primary ??
          rec.isPrimary ??
          rec.IsPrimary ??
          rec.primary ??
          rec.is_main ??
          rec.isMain ??
          rec.IsMain ??
          rec.is_cover ??
          rec.isCover ??
          rec.is_default ??
          rec.isDefault;
        const role = String(rec.type ?? rec.imageType ?? rec.role ?? '').toLowerCase();
        if (
          flag === true ||
          flag === 1 ||
          String(flag).toLowerCase() === 'true' ||
          String(flag) === '1' ||
          role === 'primary' ||
          role === 'main' ||
          role === 'cover'
        ) {
          out.push(...collectRawImageInputs(rec));
        }
      }
    }
    return out;
  }
  return [];
};

export const extractRawImageList = (item: any): string[] => {
  if (!item || typeof item !== 'object') return [];
  const explicitPrimarySources: unknown[] = [
    item.primary_image,
    item.primaryImage,
    item.PrimaryImage,
    item.main_image,
    item.mainImage,
    item.MainImage,
    item.featured_image,
    item.featuredImage,
    item.FeaturedImage,
    item.cover_image,
    item.coverImage,
    item.CoverImage,
    item.default_image,
    item.defaultImage,
  ];
  const galleryArraySources: unknown[] = [
    item.images,
    item.Images,
    item.ProductImages,
    item.productImages,
    item.product_images,
    item.gallery,
    item.gallery_images,
    item.galleryImages,
    item.GalleryImages,
    item.imageGallery,
    item.image_gallery,
    item.multi_images,
    item.other_images,
    item.additional_images,
    item.extra_images,
    item.media,
    item.photos,
  ];
  const primaryImageSources: unknown[] = [
    item.image,
    item.imageUrl,
    item.image_url,
    item.ImagePath,
    item.imagePath,
    item.image_path,
    item.Image,
    item.ImageName,
    item.imageName,
    item.product_image,
    item.productImage,
    item.ProductImage,
    item.category_image,
    item.categoryImage,
    item.thumbnail,
    item.thumb,
    item.photo,
    item.photoUrl,
    item.img,
    item.picture,
    item.icon,
    item.banner,
    item.cover,
  ];
  const rawSources: unknown[] = [
    ...explicitPrimarySources,
    ...primaryImageSources,
    ...galleryArraySources,
  ];
  const variantList = Array.isArray(item.variants)
    ? item.variants
    : Array.isArray(item.Variants)
    ? item.Variants
    : [];
  for (const variant of variantList) {
    if (variant && typeof variant === 'object') {
      rawSources.push(
        variant.primary_image,
        variant.primaryImage,
        variant.image,
        variant.imageUrl,
        variant.image_url,
        variant.ImagePath,
        variant.images,
        variant.gallery,
      );
    }
  }
  if (item.product) {
    rawSources.push(...extractRawImageList(item.product));
  }
  if (item.Product) {
    rawSources.push(...extractRawImageList(item.Product));
  }

  // Prioritize explicit primary-flagged items inside gallery arrays before generic fallback fields
  const explicitFlaggedPrimary: string[] = [];
  for (const source of galleryArraySources) {
    explicitFlaggedPrimary.push(...collectPrimaryFlaggedInputs(source));
  }
  const explicitNamedPrimary: string[] = [];
  for (const source of explicitPrimarySources) {
    explicitNamedPrimary.push(...collectRawImageInputs(source));
  }

  const collected: string[] = [
    ...explicitNamedPrimary,
    ...explicitFlaggedPrimary,
  ];
  for (const source of rawSources) {
    collected.push(...collectRawImageInputs(source));
  }

  const deduped = Array.from(new Set(collected));
  const nonFallback = deduped.filter(tok => !isFallbackImageUrl(tok));
  return nonFallback.length > 0 ? nonFallback : deduped;
};

export const extractImageGallery = (
  item: any,
  type: 'category' | 'product' = 'product',
): string[] => {
  const name =
    item?.name ?? item?.Name ?? item?.title ?? item?.product_name ?? 'Product';
  const category =
    item?.category ??
    item?.category_name ??
    item?.Category?.name ??
    item?.Category?.Name ??
    item?.categoryName ??
    '';
  const rawList = extractRawImageList(item);
  return buildImageGallery(rawList, name, type, category);
};

export const extractRawImage = (item: any): string => {
  const list = extractRawImageList(item);
  return list.length > 0 ? list[0] : '';
};

export const extractVideoList = (item: any): string[] => {
  if (!item || typeof item !== 'object') return [];
  const rawSources: unknown[] = [
    item.video,
    item.Video,
    item.videoUrl,
    item.video_url,
    item.VideoUrl,
    item.product_video,
    item.productVideo,
    item.ProductVideo,
    item.promo_video,
    item.promoVideo,
    item.videos,
    item.Videos,
    item.product_videos,
    item.productVideos,
    item.ProductVideos,
    item.media_videos,
  ];

  // Also scan generic media arrays / images arrays for video extensions or video MIME entries
  const mediaArrays = [item.media, item.Media, item.images, item.Images];
  for (const arr of mediaArrays) {
    if (Array.isArray(arr)) {
      for (const entry of arr) {
        if (typeof entry === 'string' && isVideoMediaUrl(entry)) {
          rawSources.push(entry);
        } else if (entry && typeof entry === 'object') {
          const rec = entry as Record<string, unknown>;
          const mime = String(
            rec.type ?? rec.mediaType ?? rec.mimeType ?? rec.mime_type ?? '',
          ).toLowerCase();
          if (
            mime.includes('video') ||
            isVideoMediaUrl(
              rec.url ?? rec.uri ?? rec.path ?? rec.video_url ?? rec.videoUrl,
            )
          ) {
            rawSources.push(entry);
          }
        }
      }
    }
  }

  if (item.product) {
    rawSources.push(...extractVideoList(item.product));
  }
  if (item.Product) {
    rawSources.push(...extractVideoList(item.Product));
  }

  const collected: string[] = [];
  for (const src of rawSources) {
    for (const rawTok of collectRawVideoInputs(src)) {
      const resolved = buildMediaUrl(rawTok);
      if (resolved) {
        collected.push(resolved);
      }
    }
  }
  return Array.from(new Set(collected));
};

const sleepMs = (ms: number) =>
  new Promise<void>(resolve => {
    if ((globalThis as any)?.process?.env?.NODE_ENV === 'test' || ms <= 0) {
      resolve();
    } else {
      setTimeout(resolve, ms);
    }
  });

const isValidCatalogResponse = (res: any): boolean => {
  if (!res) return false;
  const status = Number(res.status ?? 0);
  if (status < 200 || status >= 300) return false;
  if (typeof res.data === 'string' && /<html/i.test(res.data)) return false;
  return res.data !== undefined;
};

const fetchCatalogWithFallback = async (url: string): Promise<any | null> => {
  for (let attempt = 0; attempt < 2; attempt++) {
    let res = await getPublicData(url);
    if (isValidCatalogResponse(res)) return res;

    // Fallback to authenticated request on 401/403/5xx/network failure
    const status = Number(res?.status ?? 0);
    if (!res || status >= 400 || status === 0) {
      const authRes = await getData(url);
      if (isValidCatalogResponse(authRes)) return authRes;
      res = authRes || res;
    }

    const latestStatus = Number(res?.status ?? 0);
    const isTransient =
      !res ||
      latestStatus === 0 ||
      latestStatus === 408 ||
      latestStatus === 429 ||
      latestStatus >= 500;
    if (!isTransient || attempt === 1) break;
    await sleepMs(850 * (attempt + 1));
  }
  return null;
};

const normalizeCategoryItem = (c: any) => {
  const id = c?.id ?? c?.Id ?? c?._id ?? c?.category_id;
  const name =
    c?.name ?? c?.Name ?? c?.title ?? c?.category_name ?? 'Category';
  const rawImg = extractRawImage(c);
  return {
    ...c,
    id,
    name,
    image: rawImg
      ? buildImageUrl(rawImg, name, 'category')
      : getFallbackImage(name, 'category'),
  };
};

export const normalizeProductItem = (p: any) => {
  const id = p.id ?? p.Id ?? p._id ?? p.product_id ?? p.ProductId;
  const name = p.name ?? p.Name ?? p.title ?? p.product_name ?? 'Product';
  const categoryName =
    p.category ??
    p.category_name ??
    p.Category?.name ??
    p.Category?.Name ??
    p.categoryName ??
    '';
  const categoryIdVal =
    p.category_id ?? p.CategoryId ?? p.Category?.id ?? p.Category?.Id ?? null;
  const resolvedGallery = extractImageGallery(p, 'product');
  const resolvedVideos = extractVideoList(p);
  const resolvedImg =
    resolvedGallery[0] || getFallbackImage(name, 'product', categoryName);

  const rawPrice = parseFloat(p.price ?? p.Price ?? p.regular_price ?? 0) || 0;
  const variantList = Array.isArray(p.variants)
    ? p.variants
    : Array.isArray(p.Variants)
    ? p.Variants
    : [];
  let effectivePrice = rawPrice;
  if (effectivePrice <= 0 && variantList.length > 0) {
    const varPrices = variantList
      .map((v: any) => parseFloat(String(v?.Price ?? v?.price ?? '0')))
      .filter((v: number) => Number.isFinite(v) && v > 0);
    if (varPrices.length > 0) {
      effectivePrice = Math.min(...varPrices);
    }
  }

  return {
    ...p,
    id,
    name,
    category: categoryName,
    category_id: categoryIdVal,
    price: effectivePrice,
    compare_at_price:
      parseFloat(
        p.compare_at_price ??
          p.mrp ??
          p.Mrp ??
          p.originalPrice ??
          effectivePrice,
      ) || effectivePrice,
    image: resolvedImg,
    images: resolvedGallery.length > 0 ? resolvedGallery : [resolvedImg],
    video: resolvedVideos[0] ?? p.video ?? null,
    videos: resolvedVideos,
  };
};

const isProductItem = (item: any): boolean => {
  if (!item || typeof item !== 'object') return false;
  const hasId =
    item.id != null ||
    item.Id != null ||
    item._id != null ||
    item.product_id != null;
  const hasName =
    item.name != null ||
    item.Name != null ||
    item.title != null ||
    item.product_name != null;
  return hasId && hasName;
};

/* -------------------------------------------------------------------------- */
/*                               PROFILE APIS                                 */
export const fetchMyProfile = async (): Promise<any> => {
  try {
    const stored = await getAsyncData('user');
    const userObj = stored?.user || stored || {};
    const userId =
      userObj?.id || userObj?.Id || userObj?._id || userObj?.userId;

    if (userId) {
      const directRes: any = await getData(`/profile/${userId}`);
      const directData =
        directRes?.data?.data || directRes?.data?.user || directRes?.data;
      if (
        directData &&
        (directData.id || directData._id || directData.email || directData.name)
      ) {
        return directData;
      }
    }

    return null;
  } catch {
    if (__DEV__) {
      console.warn('fetchMyProfile error');
    }
    return null;
  }
};

export const updateMyProfile = async (
  formData: FormData,
): Promise<{ status: number; data: any } | null> => {
  try {
    const stored = await getAsyncData('user');
    const userId =
      stored?.user?.id || stored?.id || stored?.Id || stored?.userId;

    if (!userId) {
      return null;
    }
    const response = await putFormData(
      `/profile/${encodeURIComponent(String(userId))}`,
      formData,
    );
    return response;
  } catch {
    return null;
  }
};

/* -------------------------------------------------------------------------- */
/*                               WISHLIST APIS                                */
/* -------------------------------------------------------------------------- */

export const fetchWishlist = async (): Promise<any[]> => {
  try {
    const response: any = await getData('/wishlist');
    const status = Number(response?.status ?? 0);
    if (
      response &&
      ((status >= 200 && status < 300) || response.data?.success === true)
    ) {
      const raw = response.data?.data ?? response.data ?? [];
      if (Array.isArray(raw)) {
        const normalized = raw.map((w: any) => {
          const p = w.product ?? w.Product ?? w;
          const prodId = Number(p.id ?? w.product_id ?? w.ProductId ?? w.id);
          const nameStr = p.name ?? p.title ?? w.name ?? 'Product';
          const rawImg = extractRawImage(p) || extractRawImage(w);
          const catStr =
            p.category ?? p.category_name ?? w.category ?? '';
          const gallery = extractImageGallery(p, 'product');
          return {
            ...w,
            id: prodId,
            product_id: prodId,
            name: nameStr,
            title: nameStr,
            price: parseFloat(p.price ?? w.price ?? 0) || 0,
            image:
              gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr),
            images: gallery,
          };
        });
        await setAsyncData('wishlist', normalized);
        emitWishlistUpdate(normalized);
        return normalized;
      }
    }
  } catch {
    if (__DEV__) {
      console.warn('fetchWishlist error');
    }
  }
  const localWishlist = await getAsyncData('wishlist');
  return Array.isArray(localWishlist) ? localWishlist : [];
};

export const fetchMyWishlist = fetchWishlist;

export const addToWishlist = async (
  productId: number,
  productObj?: any,
): Promise<boolean> => {
  try {
    const rawWishlist = await getAsyncData('wishlist');
    const currentWishlist: any[] = Array.isArray(rawWishlist) ? rawWishlist : [];
    const targetId = Number(productId);
    const exists = currentWishlist.some(
      (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) === targetId,
    );
    if (!exists) {
      const nameStr = productObj?.name ?? productObj?.title ?? 'Product';
      const catStr = productObj?.category ?? productObj?.category_name ?? '';
      const gallery = productObj
        ? extractImageGallery(productObj, 'product')
        : [];
      const rawImg = extractRawImage(productObj);
      const primaryImg =
        gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr);
      const updated = [
        ...currentWishlist,
        {
          id: targetId,
          product_id: targetId,
          name: nameStr,
          title: nameStr,
          category: catStr,
          price: parseFloat(productObj?.price ?? 0) || 0,
          image: primaryImg,
          images: gallery.length > 0 ? gallery : [primaryImg],
        },
      ];
      await setAsyncData('wishlist', updated);
      emitWishlistUpdate(updated);
    }
  } catch {
    if (__DEV__) {
      console.warn('addToWishlist local sync error');
    }
  }

  try {
    const res = await postData(`/wishlist/${productId}`, {
      product_id: productId,
    });
    if (!res || Number(res.status ?? 0) >= 400) {
      await postData('/wishlist', { product_id: productId });
    }
  } catch {
    try {
      await postData('/wishlist', { product_id: productId });
    } catch {
      if (__DEV__) {
        console.warn('addToWishlist API error');
      }
    }
  }

  return true;
};

export const removeFromWishlist = async (
  productId: number,
): Promise<boolean> => {
  try {
    const rawWishlist = await getAsyncData('wishlist');
    const currentWishlist: any[] = Array.isArray(rawWishlist) ? rawWishlist : [];
    const targetId = Number(productId);
    const updated = currentWishlist.filter(
      (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) !== targetId,
    );
    await setAsyncData('wishlist', updated);
    emitWishlistUpdate(updated);
  } catch {
    if (__DEV__) {
      console.warn('removeFromWishlist local sync error');
    }
  }

  try {
    await deleteData(`/wishlist/${productId}`);
  } catch {
    if (__DEV__) {
      console.warn('removeFromWishlist error');
    }
  }

  return true;
};

export const checkWishlistStatus = async (
  productId: number,
): Promise<boolean> => {
  try {
    const response: any = await getData(`/wishlist/check/${productId}`);
    const status = Number(response?.status ?? 0);
    if (
      response &&
      ((status >= 200 && status < 300) || response.data?.success === true)
    ) {
      return Boolean(
        response.data?.inWishlist ?? response.data?.status ?? true,
      );
    }
  } catch {
    if (__DEV__) {
      console.warn('checkWishlistStatus error');
    }
  }

  const rawWishlist = await getAsyncData('wishlist');
  const localWishlist: any[] = Array.isArray(rawWishlist) ? rawWishlist : [];
  const targetId = Number(productId);
  return localWishlist.some(
    (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) === targetId,
  );
};

export const toggleWishlist = async (
  productId: number,
  isCurrentlyWished?: boolean,
  productObj?: any,
): Promise<boolean> => {
  const currentlyWished =
    isCurrentlyWished !== undefined
      ? isCurrentlyWished
      : await checkWishlistStatus(productId);

  if (currentlyWished) {
    await removeFromWishlist(productId);
    return false;
  } else {
    await addToWishlist(productId, productObj);
    return true;
  }
};

/* -------------------------------------------------------------------------- */
/*                                CART APIS                                   */
/* -------------------------------------------------------------------------- */

let hasUnsyncedLocalCart = false;

export const fetchApiCart = async (): Promise<any[]> => {
  try {
    const response: any = await getData('/cart');
    const status = Number(response?.status ?? 0);
    if (
      response &&
      ((status >= 200 && status < 300) || response.data?.success === true)
    ) {
      const raw = response.data?.data ?? response.data ?? [];
      if (Array.isArray(raw)) {
        const localBefore = await getAsyncData('cart');
        if (
          raw.length === 0 &&
          hasUnsyncedLocalCart &&
          Array.isArray(localBefore) &&
          localBefore.length > 0
        ) {
          return localBefore;
        }
        const normalized = raw.map((item: any) => {
          const product = item.product ?? item.Product ?? item;
          const prodId = Number(
            product.id ??
              product.Id ??
              item.product_id ??
              item.ProductId ??
              item.id,
          );
          const nameStr =
            product.name ??
            product.Name ??
            item.name ??
            item.title ??
            'Product';
          const rawImg = extractRawImage(product) || extractRawImage(item);
          const catStr =
            product.category ?? product.category_name ?? item.category ?? '';
          const gallery = extractImageGallery(product, 'product');
          return {
            ...item,
            cartItemId: item.id ?? item.Id,
            id: prodId,
            product_id: prodId,
            title: nameStr,
            name: nameStr,
            category: catStr,
            price: parseFloat(product.price ?? item.price ?? 0) || 0,
            quantity: Number(item.quantity ?? item.Quantity ?? 1),
            image:
              gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr),
            images: gallery,
          };
        });
        hasUnsyncedLocalCart = false;
        await setAsyncData('cart', normalized);
        emitCartUpdate(normalized);
        return normalized;
      }
    }
  } catch {
    if (__DEV__) {
      console.warn('fetchApiCart error');
    }
  }
  const localCart = await getAsyncData('cart');
  return Array.isArray(localCart) ? localCart : [];
};

export const addToApiCart = async (
  productId: number,
  quantity: number = 1,
  productObj?: any,
): Promise<boolean> => {
  try {
    const rawStored = await getAsyncData('cart');
    const currentCart: any[] = Array.isArray(rawStored) ? rawStored : [];
    const targetProdId = Number(productId);
    const index = currentCart.findIndex((item: any) => {
      const pId = Number(
        item.product_id ??
          item.ProductId ??
          item.product?.id ??
          item.Product?.id ??
          item.id,
      );
      return pId === targetProdId;
    });

    const updatedCart = [...currentCart];

    if (index > -1) {
      const newQty = (Number(updatedCart[index].quantity) || 1) + quantity;
      if (newQty <= 0) {
        updatedCart.splice(index, 1);
      } else {
        updatedCart[index] = {
          ...updatedCart[index],
          quantity: newQty,
        };
      }
    } else if (quantity > 0) {
      const nameStr = productObj?.name ?? productObj?.title ?? 'Product';
      const catStr = productObj?.category ?? productObj?.category_name ?? '';
      const gallery = productObj
        ? extractImageGallery(productObj, 'product')
        : [];
      const rawImg = extractRawImage(productObj);
      const primaryImg =
        gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr);
      updatedCart.push({
        id: targetProdId,
        product_id: targetProdId,
        quantity: quantity,
        price: parseFloat(productObj?.price ?? 0) || 0,
        title: nameStr,
        name: nameStr,
        category: catStr,
        image: primaryImg,
        images: gallery.length > 0 ? gallery : [primaryImg],
      });
    }
    await setAsyncData('cart', updatedCart);
    emitCartUpdate(updatedCart);
  } catch {
    if (__DEV__) {
      console.warn('addToApiCart local sync error');
    }
  }

  try {
    const res = await postData('/cart/add', { product_id: productId, quantity });
    const status = Number(res?.status ?? 0);
    if (res && status >= 200 && status < 300) {
      hasUnsyncedLocalCart = false;
    } else {
      hasUnsyncedLocalCart = true;
    }
  } catch {
    hasUnsyncedLocalCart = true;
    if (__DEV__) {
      console.warn('addToApiCart API error');
    }
  }

  return true;
};

export const removeFromApiCart = async (
  productIdOrCartItemId: number,
  productId?: number,
): Promise<boolean> => {
  try {
    const rawStored = await getAsyncData('cart');
    const currentCart: any[] = Array.isArray(rawStored) ? rawStored : [];
    const targetId = Number(productIdOrCartItemId);
    const targetProductId = productId != null ? Number(productId) : null;
    const updatedCart = currentCart.filter((item: any) => {
      const pId = Number(
        item.product_id ??
          item.ProductId ??
          item.product?.id ??
          item.Product?.id ??
          item.id,
      );
      if (targetProductId != null) {
        return pId !== targetProductId;
      }
      const cId = Number(item.cartItemId ?? item.id);
      return pId !== targetId && cId !== targetId;
    });
    await setAsyncData('cart', updatedCart);
    emitCartUpdate(updatedCart);
  } catch {
    if (__DEV__) {
      console.warn('removeFromApiCart local sync error');
    }
  }

  try {
    const res = await deleteData(`/cart/${productIdOrCartItemId}`);
    const status = Number(res?.status ?? 0);
    if (res && status >= 200 && status < 300) {
      hasUnsyncedLocalCart = false;
    } else {
      hasUnsyncedLocalCart = true;
    }
  } catch {
    hasUnsyncedLocalCart = true;
    if (__DEV__) {
      console.warn('removeFromApiCart error');
    }
  }

  return true;
};

/* -------------------------------------------------------------------------- */
/*                              CATALOG APIS                                  */
/* -------------------------------------------------------------------------- */

export const fetchCategories = async (): Promise<any[]> => {
  try {
    const response = await fetchCatalogWithFallback('/categories');
    if (response) {
      const body = response.data ?? {};
      const raw =
        (Array.isArray(body) && body) ||
        (Array.isArray(body?.data) && body.data) ||
        (Array.isArray(body?.categories) && body.categories) ||
        (Array.isArray(body?.data?.data) && body.data.data) ||
        [];
      if (Array.isArray(raw) && raw.length > 0) {
        const normalized = raw.map(normalizeCategoryItem);
        setAsyncData('cached_home_categories', normalized).catch(() => {});
        return normalized;
      }
      if (Array.isArray(raw)) {
        return raw;
      }
    }
  } catch {
    if (__DEV__) {
      console.warn('fetchCategories error');
    }
  }

  try {
    const cached = await getAsyncData('cached_home_categories');
    if (Array.isArray(cached) && cached.length > 0) {
      return cached.map(normalizeCategoryItem);
    }
  } catch {
    // ignore cache error
  }
  return [];
};

export const fetchAllProducts = async (
  currentPage: number = 1,
  pageSize: number = 50,
  categoryId?: number,
): Promise<{
  items: any[];
  totalPages: number;
  totalCount: number;
  currentPage: number;
  ok?: boolean;
  fromCache?: boolean;
}> => {
  try {
    let url = `/products?page=${currentPage}&limit=${pageSize}`;
    if (categoryId) url += `&category_id=${categoryId}`;
    const response = await fetchCatalogWithFallback(url);
    if (response) {
      const body = response.data ?? {};
      let rawItems: any[] = [];
      if (Array.isArray(body)) {
        rawItems = body;
      } else if (Array.isArray(body?.data)) {
        rawItems = body.data;
      } else if (Array.isArray(body?.items)) {
        rawItems = body.items;
      } else if (Array.isArray(body?.products)) {
        rawItems = body.products;
      } else if (Array.isArray(body?.results)) {
        rawItems = body.results;
      } else if (Array.isArray(body?.data?.data)) {
        rawItems = body.data.data;
      } else if (Array.isArray(body?.data?.items)) {
        rawItems = body.data.items;
      } else if (Array.isArray(body?.data?.products)) {
        rawItems = body.data.products;
      }

      const pagination = body?.pagination ?? body?.data?.pagination ?? {};
      const totalPages = pagination?.totalPages ?? 1;
      const items = rawItems.filter(isProductItem).map(normalizeProductItem);
      const totalCount = pagination?.totalRecords ?? items.length;
      if (!categoryId && currentPage === 1 && items.length > 0) {
        setAsyncData('cached_home_products', items).catch(() => {});
      }
      return {
        items,
        totalPages,
        totalCount,
        currentPage,
        ok: true,
        fromCache: false,
      };
    }
  } catch {
    if (__DEV__) {
      console.warn('fetchAllProducts error');
    }
  }

  // Fallback to locally cached catalog on cold-start/transient outage
  if (!categoryId && currentPage === 1) {
    try {
      const cached = await getAsyncData('cached_home_products');
      if (Array.isArray(cached) && cached.length > 0) {
        const normalized = cached.filter(isProductItem).map(normalizeProductItem);
        return {
          items: normalized,
          totalPages: 1,
          totalCount: normalized.length,
          currentPage,
          ok: false,
          fromCache: true,
        };
      }
    } catch {
      // ignore cache read failure
    }
  }

  return {
    items: [],
    totalPages: 1,
    totalCount: 0,
    currentPage,
    ok: false,
    fromCache: false,
  };
};

export const fetchAllProductsComplete = async (
  pageSize: number = 100,
): Promise<any[]> => {
  let page = 1;
  let totalPages = 1;
  const all: any[] = [];

  do {
    const result = await fetchAllProducts(page, pageSize);
    all.push(...result.items);
    totalPages = result.totalPages;
    page++;
  } while (page <= totalPages);

  return all;
};

export const fetchProductsByCategory = async (
  categoryId: number,
  categoryName: string,
  pageSize: number = 100,
): Promise<any[]> => {
  const nameLC = (categoryName || '').trim().toLowerCase();
  const matchesCategory = (p: any) => {
    const pCatId = Number(p.category_id ?? p.CategoryId ?? p.Category?.id ?? 0);
    const pCatName = String(
      p.category ?? p.category_name ?? p.Category?.name ?? '',
    )
      .trim()
      .toLowerCase();
    if (categoryId && pCatId === Number(categoryId)) return true;
    if (nameLC && pCatName === nameLC) return true;
    return false;
  };

  let page = 1;
  let totalPages = 1;
  const byId: any[] = [];

  do {
    const result = await fetchAllProducts(page, pageSize, categoryId);
    byId.push(...result.items.filter(isProductItem));
    totalPages = result.totalPages;
    page++;
  } while (page <= totalPages);

  if (byId.length > 0) {
    const matching = byId.filter(matchesCategory);
    if (matching.length > 0) {
      setAsyncData(`cached_cat_products_${categoryId}`, matching).catch(() => {});
      return matching;
    }
    const allBlankCat = byId.every(p => !p.category && !p.category_id);
    if (allBlankCat) {
      setAsyncData(`cached_cat_products_${categoryId}`, byId).catch(() => {});
      return byId;
    }
  }

  const all = await fetchAllProductsComplete(pageSize);
  const filtered = all.filter(isProductItem).filter(matchesCategory);
  if (filtered.length > 0) {
    setAsyncData(`cached_cat_products_${categoryId}`, filtered).catch(() => {});
    return filtered;
  }

  try {
    const cachedCat = await getAsyncData(`cached_cat_products_${categoryId}`);
    if (Array.isArray(cachedCat) && cachedCat.length > 0) {
      return cachedCat.filter(isProductItem).map(normalizeProductItem);
    }
    const cachedAll = await getAsyncData('cached_home_products');
    if (Array.isArray(cachedAll) && cachedAll.length > 0) {
      return cachedAll
        .filter(isProductItem)
        .map(normalizeProductItem)
        .filter(matchesCategory);
    }
  } catch {
    // ignore cache error
  }

  return [];
};

export const fetchProductDetail = async (id: number): Promise<any | null> => {
  try {
    const response = await fetchCatalogWithFallback(`/products/${id}`);
    if (response) {
      const rawPayload = response.data?.data ?? response.data ?? null;
      let data = Array.isArray(rawPayload) ? rawPayload[0] ?? null : rawPayload;
      if (data && data.product && typeof data.product === 'object') {
        data = {
          ...data,
          ...data.product,
          images: data.images ?? data.product.images,
          gallery: data.gallery ?? data.product.gallery,
          ProductImages: data.ProductImages ?? data.product.ProductImages,
        };
      }
      if (data && data.ProductId != null && data.name == null && data.Name == null) {
        return fetchProductDetail(data.ProductId);
      }
      return data && isProductItem(data) ? normalizeProductItem(data) : data;
    }
    return null;
  } catch {
    if (__DEV__) {
      console.warn('fetchProductDetail error');
    }
    return null;
  }
};

/* -------------------------------------------------------------------------- */
/*                               COUPON APIS                                  */
/* -------------------------------------------------------------------------- */

export const fetchAllCoupons = async (): Promise<any[]> => {
  try {
    let res = await getPublicData('/coupons');
    if (!res || !res.status) res = await getData('/coupons');
    if (res && (res.status === 200 || res.data)) {
      const data = res.data?.data ?? res.data ?? [];
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch {
    if (__DEV__) {
      console.warn('fetchAllCoupons error');
    }
  }
  return [
    {
      id: 1,
      code: 'SVK20',
      title: '20% OFF Mega Sale',
      discountPercent: 20,
      minSpend: 200,
      description: 'Get 20% off on all orders above ₹200',
    },
    {
      id: 2,
      code: 'FREESHIP',
      title: 'Free Express Shipping',
      discountAmount: 15,
      freeShipping: true,
      description: 'Waive shipping fees on your current order',
    },
    {
      id: 3,
      code: 'SAVE50',
      title: 'Flat ₹50 Instant Discount',
      discountAmount: 50,
      minSpend: 300,
      description: 'Flat ₹50 discount on orders over ₹300',
    },
    {
      id: 4,
      code: 'WELCOME10',
      title: '10% New Customer Special',
      discountPercent: 10,
      minSpend: 100,
      description: 'Welcome offer for instant 10% discount',
    },
  ];
};

export const validateCouponCode = async (code: string): Promise<any> => {
  try {
    const res = await postData('/coupons/validate', { code });
    if (res && (res.status === 200 || res.data?.valid)) {
      return res.data;
    }
  } catch {
    if (__DEV__) {
      console.warn('validateCouponCode fallback');
    }
  }
  const clean = code.trim().toUpperCase();
  const coupons = await fetchAllCoupons();
  const found = coupons.find((c: any) => c.code === clean);
  if (found) {
    return { valid: true, coupon: found };
  }
  return { valid: false, message: 'Invalid promo code. Try SVK20 or SAVE50' };
};

export const calculateCouponDiscount = async (
  code: string,
  subtotal: number,
): Promise<number> => {
  try {
    const res = await postData('/coupons/calculate', { code, subtotal });
    if (res && res.data?.discountAmount != null) {
      return Number(res.data.discountAmount);
    }
  } catch {
    if (__DEV__) {
      console.warn('calculateCouponDiscount fallback');
    }
  }
  const val = await validateCouponCode(code);
  if (val?.valid && val?.coupon) {
    const c = val.coupon;
    if (c.discountPercent) return (subtotal * c.discountPercent) / 100;
    if (c.discountAmount) return c.discountAmount;
  }
  return 0;
};

/* -------------------------------------------------------------------------- */
/*                         AXIOS RESPONSE INTERCEPTOR                         */
/* -------------------------------------------------------------------------- */

let isHandlingNonCustomerSessionExpiry = false;

const tryRefreshCustomerSession = async (): Promise<string | null> => {
  try {
    const refreshToken = await SecureStorageService.getRefreshToken();
    if (!refreshToken) return null;
    const refreshRes = await authService.refreshCustomerToken(refreshToken);
    const extracted = extractAuthPayload(refreshRes);
    if (extracted.accessToken) {
      await persistCustomerSession({
        user: extracted.user,
        accessToken: extracted.accessToken,
        refreshToken: extracted.refreshToken || refreshToken,
      });
      return extracted.accessToken;
    }
  } catch {
    // non-fatal silent refresh note
  }
  return null;
};

axios.interceptors.response.use(
  async function (response) {
    try {
      const url = response?.config?.url || '';
      const isPublicEndpoint =
        url.includes('/products') || url.includes('/categories');
      const isAuthEndpoint = url.includes('/Auth/') || url.includes('/auth/');
      const msg = response?.data?.message;
      if (
        !isPublicEndpoint &&
        !isAuthEndpoint &&
        msg &&
        typeof msg === 'string' &&
        msg.toLowerCase().includes('token')
      ) {
        // Customer sessions ONLY expire via explicit manual logout
        const isCustomer = await isStoredCustomerSession();
        if (isCustomer) {
          return response;
        }
        await authService.logout('auto');
        if (!isHandlingNonCustomerSessionExpiry) {
          isHandlingNonCustomerSessionExpiry = true;
          Alert.alert(
            'Session expired',
            'Your session has expired. Please login again.',
            [
              {
                text: 'OK',
                onPress: () => {
                  isHandlingNonCustomerSessionExpiry = false;
                  RootNavigation.reset('Login');
                },
              },
            ],
          );
        }
        return Promise.reject(response);
      }
    } catch {
      // ignore interceptor guard error
    }

    return response;
  },
  async function (error) {
    const originalConfig: any = error?.config || {};
    const url = originalConfig?.url || '';
    const isPublicEndpoint =
      url.includes('/products') || url.includes('/categories');
    const isAuthEndpoint = url.includes('/Auth/') || url.includes('/auth/');
    if (
      !isPublicEndpoint &&
      !isAuthEndpoint &&
      error &&
      error.response &&
      error.response.status === 401
    ) {
      const isCustomer = await isStoredCustomerSession();
      if (isCustomer) {
        // Attempt silent token refresh if refreshToken exists, but NEVER auto-logout Customer
        if (!originalConfig._customerRetried) {
          originalConfig._customerRetried = true;
          const freshToken = await tryRefreshCustomerSession();
          if (freshToken) {
            originalConfig.headers = {
              ...(originalConfig.headers || {}),
              Authorization: freshToken.startsWith('Bearer ')
                ? freshToken
                : `Bearer ${freshToken}`,
            };
            return axios(originalConfig);
          }
        }
        return Promise.reject(error);
      }

      try {
        await authService.logout('auto');
      } catch {
        // ignore logout error on 401
      }
      if (!isHandlingNonCustomerSessionExpiry) {
        isHandlingNonCustomerSessionExpiry = true;
        Alert.alert(
          'Session expired',
          'Your session has expired. Please login again.',
          [
            {
              text: 'OK',
              onPress: () => {
                isHandlingNonCustomerSessionExpiry = false;
                RootNavigation.reset('Login');
              },
            },
          ],
        );
      }
      return Promise.reject(error);
    }
    return Promise.reject(error);
  },
);
