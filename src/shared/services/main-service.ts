import axios from 'axios';
import { authHeaderNew } from '../services/auth-header';
import Defaults from '../../config';
import { getAsyncData, setAsyncData } from '../utils/storage';
import {
  buildImageGallery,
  buildImageUrl,
  buildVideoGallery,
  collectRawImageInputs,
  collectRawVideoInputs,
  getFallbackImage,
  getUniqueProductImages,
  isVideoUrl,
} from '../utils/imageHelper';
import {
  resolveDefaultVariant,
  resolveProductPricing,
  resolveProductStock,
} from '../utils/productUtils';
import { Alert } from 'react-native';
import RootNavigation from '../../navigation/RootNavigation';
import authService from './auth.service';
import {
  extractAuthPayload,
  getStoredAuthToken,
  isStoredCustomerSession,
  persistCustomerSession,
} from './customerSession';
import { SecureStorageService } from '../../services/security/secureStorage';

const API_URL = Defaults.apis.baseUrl + Defaults.apis.public.base;
const HTTP_TIMEOUT_MS = 12000;

/* -------------------------------------------------------------------------- */
/*                     FAST L1 MEMORY SWR & DEDUP STORE                       */
/* -------------------------------------------------------------------------- */

const memorySwr = {
  categories: null as any[] | null,
  products: new Map<string, any>(),
  cart: null as any[] | null,
  wishlist: null as any[] | null,
  addresses: null as any[] | null,
  coupons: null as any[] | null,
  payments: null as any[] | null,
  profile: null as any | null,
};

const inflightRequests = new Map<string, Promise<any>>();

const deduped = <T>(key: string, fn: () => Promise<T>): Promise<T> => {
  const existing = inflightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }
  const p = fn().finally(() => {
    inflightRequests.delete(key);
  });
  inflightRequests.set(key, p);
  return p;
};

export const getCachedCategories = (): any[] => memorySwr.categories || [];
export const getCachedProducts = (cacheKey = '1:50:all'): any[] =>
  memorySwr.products.get(cacheKey)?.items || [];
export const getCachedCart = (): any[] => memorySwr.cart || [];
export const getCachedWishlist = (): any[] => memorySwr.wishlist || [];
export const getCachedAddresses = (): any[] => memorySwr.addresses || [];
export const getCachedCoupons = (): any[] => memorySwr.coupons || [];
export const getCachedPayments = (): any[] => memorySwr.payments || [];
export const getCachedProfile = (): any | null => memorySwr.profile;

export const isProductInWishlistCache = (productId: number): boolean | undefined => {
  if (!memorySwr.wishlist) return undefined;
  const targetId = Number(productId);
  return memorySwr.wishlist.some(
    (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) === targetId,
  );
};

const getSafeArrayCache = async (
  memList: any[] | null,
  storageKey: string,
): Promise<any[]> => {
  if (Array.isArray(memList)) return memList;
  const stored = await getAsyncData(storageKey);
  return Array.isArray(stored) ? stored : [];
};

export const clearRuntimeCaches = () => {
  memorySwr.categories = null;
  memorySwr.products.clear();
  memorySwr.cart = null;
  memorySwr.wishlist = null;
  memorySwr.addresses = null;
  memorySwr.coupons = null;
  memorySwr.payments = null;
  memorySwr.profile = null;
  inflightRequests.clear();
};

/* -------------------------------------------------------------------------- */
/*                            BASE HTTP HELPERS                               */
/* -------------------------------------------------------------------------- */

const isInvalidTokenResponse = (res: any): boolean => {
  if (!res) return false;
  const msg = String(res?.data?.message ?? res?.data?.msg ?? '').toLowerCase();
  return (
    res.status === 401 ||
    (res.status === 403 &&
      (msg.includes('token') || msg.includes('jwt') || msg.includes('unauthorized'))) ||
    msg.includes('invalid token') ||
    msg.includes('jwt expired')
  );
};

const refreshAuthTokenIfNeeded = (): Promise<boolean> =>
  deduped('auth:refresh', async () => {
    try {
      const storedRefresh =
        (await SecureStorageService.getRefreshToken().catch(() => null)) ||
        (await getAsyncData('refreshToken').catch(() => null));
      if (!storedRefresh || typeof storedRefresh !== 'string') return false;
      const refreshRes: any = await authService
        .refreshCustomerToken(storedRefresh.trim())
        .catch(() => null);
      if (!refreshRes) return false;
      const body = refreshRes.data ?? refreshRes;
      const extracted = extractAuthPayload({
        status: refreshRes.status ?? 200,
        data: body,
      });
      if (!extracted.accessToken) return false;
      await SecureStorageService.saveAuthToken(extracted.accessToken);
      await setAsyncData('authToken', extracted.accessToken).catch(() => {});
      if (extracted.refreshToken) {
        await SecureStorageService.saveRefreshToken(extracted.refreshToken);
      }
      return true;
    } catch {
      return false;
    }
  });

const requestWithAuthRetry = async (
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  data?: any,
  extraHeaders?: Record<string, string>,
): Promise<any | null> => {
  const exec = async () => {
    const authHdr = await authHeaderNew();
    const cleanHeaders: Record<string, string> = {
      ...(extraHeaders || {}),
      ...authHdr,
    };
    if (!cleanHeaders.Authorization) {
      delete cleanHeaders.Authorization;
    }
    return axios({
      method,
      url: `${API_URL}${url}`,
      timeout: HTTP_TIMEOUT_MS,
      validateStatus: status => status < 600,
      ...(data !== undefined ? { data } : {}),
      headers: cleanHeaders,
    });
  };
  try {
    let result: any = await exec();
    if (isInvalidTokenResponse(result)) {
      const refreshed = await refreshAuthTokenIfNeeded();
      if (refreshed) {
        result = await exec();
      }
    }
    return result;
  } catch {
    return null;
  }
};

export const getData = async (url: string): Promise<any | null> =>
  requestWithAuthRetry('GET', url);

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

export const postData = async (url: string, data: any): Promise<any | null> =>
  requestWithAuthRetry('POST', url, data);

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

export const putData = async (url: string, data: any): Promise<any | null> =>
  requestWithAuthRetry('PUT', url, data, {
    'Content-Type': 'application/json',
  });

export const deleteData = async (url: string): Promise<any | null> =>
  requestWithAuthRetry('DELETE', url);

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
type AddressListener = (items: any[]) => void;
type ProfileListener = (profile: any) => void;

const cartListeners = new Set<CartListener>();
const wishlistListeners = new Set<WishlistListener>();
const addressListeners = new Set<AddressListener>();
const profileListeners = new Set<ProfileListener>();

export const subscribeCartUpdates = (listener: CartListener): (() => void) => {
  cartListeners.add(listener);
  return () => {
    cartListeners.delete(listener);
  };
};

export const emitCartUpdate = (items: any[]) => {
  memorySwr.cart = Array.isArray(items) ? items : [];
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
  memorySwr.wishlist = Array.isArray(items) ? items : [];
  wishlistListeners.forEach(listener => {
    try {
      listener(items);
    } catch {
      // ignore listener callback failure
    }
  });
};

export const subscribeAddressUpdates = (
  listener: AddressListener,
): (() => void) => {
  addressListeners.add(listener);
  return () => {
    addressListeners.delete(listener);
  };
};

export const emitAddressUpdate = (items: any[]) => {
  memorySwr.addresses = Array.isArray(items) ? items : [];
  addressListeners.forEach(listener => {
    try {
      listener(items);
    } catch {
      // ignore listener callback failure
    }
  });
};

export const subscribeProfileUpdates = (
  listener: ProfileListener,
): (() => void) => {
  profileListeners.add(listener);
  return () => {
    profileListeners.delete(listener);
  };
};

export const emitProfileUpdate = (profile: any) => {
  memorySwr.profile = profile;
  profileListeners.forEach(listener => {
    try {
      listener(profile);
    } catch {
      // ignore listener callback failure
    }
  });
};

export const extractRawImageList = (item: any): string[] => {
  if (!item || typeof item !== 'object') return [];
const isPrimaryMediaFlag = (entry: any): boolean => {
  if (!entry || typeof entry !== 'object') return false;
  return Boolean(
    entry.IsPrimary === true ||
      entry.isPrimary === true ||
      entry.is_primary === true ||
      entry.primary === true ||
      entry.IsPrimary === 1 ||
      entry.is_primary === 1,
  );
};

const prioritizePrimaryEntries = (source: unknown): unknown => {
  if (!Array.isArray(source)) return source;
  const primary = source.filter(isPrimaryMediaFlag);
  if (primary.length === 0) return source;
  const rest = source.filter(e => !isPrimaryMediaFlag(e));
  return [...primary, ...rest];
};

const rawSources: unknown[] = [
    item.primary_image,
    item.primaryImage,
    item.PrimaryImage,
    item.main_image,
    item.mainImage,
    item.image,
    item.imageUrl,
    item.image_url,
    item.ImagePath,
    item.Image,
    item.ImageName,
    item.product_image,
    item.productImage,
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
    item.ProductImage,
    prioritizePrimaryEntries(item.images),
    prioritizePrimaryEntries(item.ProductImages),
    prioritizePrimaryEntries(item.productImages),
    prioritizePrimaryEntries(item.imageGallery),
    prioritizePrimaryEntries(item.gallery_images),
    prioritizePrimaryEntries(item.galleryImages),
    prioritizePrimaryEntries(item.additional_images),
    prioritizePrimaryEntries(item.additionalImages),
    prioritizePrimaryEntries(item.multi_images),
    prioritizePrimaryEntries(item.gallery),
    prioritizePrimaryEntries(item.media),
    prioritizePrimaryEntries(item.product_images),
    prioritizePrimaryEntries(item.photos),
  ];
  const variantList = Array.isArray(item.variants)
    ? item.variants
    : Array.isArray(item.Variants)
    ? item.Variants
    : [];
  for (const variant of variantList) {
    if (variant && typeof variant === 'object') {
      rawSources.push(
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

  const collected: string[] = [];
  for (const source of rawSources) {
    collected.push(
      ...collectRawImageInputs(source).filter(raw => !isVideoUrl(raw)),
    );
  }
  return Array.from(new Set(collected));
};

const extractMediaVideoInputs = (source: unknown): string[] => {
  if (!source) return [];
  if (typeof source === 'string') {
    return collectRawVideoInputs(source).filter(isVideoUrl);
  }
  if (Array.isArray(source)) {
    const out: string[] = [];
    for (const entry of source) {
      out.push(...extractMediaVideoInputs(entry));
    }
    return out;
  }
  if (typeof source === 'object') {
    const obj = source as Record<string, unknown>;
    const kind = String(
      obj.type ?? obj.kind ?? obj.mediaType ?? obj.media_type ?? '',
    )
      .trim()
      .toLowerCase();
    const mime = String(obj.mimeType ?? obj.mimetype ?? obj.contentType ?? '')
      .trim()
      .toLowerCase();
    const rawCandidates = collectRawVideoInputs(obj);
    if (kind === 'video' || mime.startsWith('video/')) {
      return rawCandidates;
    }
    return rawCandidates.filter(isVideoUrl);
  }
  return [];
};

export const extractRawVideoList = (item: any): string[] => {
  if (!item || typeof item !== 'object') return [];
  const directVideoSources: unknown[] = [
    item.video,
    item.Video,
    item.videoUrl,
    item.video_url,
    item.VideoPath,
    item.videoPath,
    item.product_video,
    item.productVideo,
    item.videos,
    item.product_videos,
    item.productVideos,
  ];
  const mixedMediaSources: unknown[] = [
    item.media,
    item.images,
    item.ProductImages,
    item.productImages,
    item.imageGallery,
    item.multi_images,
    item.gallery,
    item.product_images,
  ];

  const collected: string[] = [];
  for (const source of directVideoSources) {
    collected.push(...collectRawVideoInputs(source));
  }
  for (const source of mixedMediaSources) {
    collected.push(...extractMediaVideoInputs(source));
  }

  const variantList = Array.isArray(item.variants)
    ? item.variants
    : Array.isArray(item.Variants)
    ? item.Variants
    : [];
  for (const variant of variantList) {
    if (variant && typeof variant === 'object') {
      collected.push(
        ...collectRawVideoInputs(
          variant.video ?? variant.videoUrl ?? variant.video_url ?? variant.VideoPath,
        ),
      );
    }
  }
  if (item.product) {
    collected.push(...extractRawVideoList(item.product));
  }
  if (item.Product) {
    collected.push(...extractRawVideoList(item.Product));
  }

  return Array.from(new Set(collected));
};

export const extractVideoList = (item: any): string[] =>
  buildVideoGallery(extractRawVideoList(item));

export const extractPrimaryVideo = (item: any): string | null => {
  const videos = extractVideoList(item);
  return videos.length > 0 ? videos[0] : null;
};

export const extractUniqueProductImages = (item: any): string[] =>
  getUniqueProductImages(item);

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

const fetchCatalogWithFallback = async (
  url: string,
): Promise<{ response: any | null; error?: string; status?: number }> => {
  let lastStatus = 0;
  let lastError = 'Unable to connect to store server.';

  for (let attempt = 0; attempt < 2; attempt++) {
    let res = await getPublicData(url);
    if (isValidCatalogResponse(res)) {
      if (res?.data && res.data.success === false) {
        return {
          response: null,
          status: Number(res.status ?? 400),
          error: res.data?.message || 'Catalog request was rejected.',
        };
      }
      return { response: res };
    }

    // Fallback to authenticated request on 401/403 or network/server error
    const status = Number(res?.status ?? 0);
    if (!res || status === 401 || status === 403 || status >= 500 || status === 0) {
      const authRes = await getData(url);
      if (isValidCatalogResponse(authRes)) {
        if (authRes?.data && authRes.data.success === false) {
          return {
            response: null,
            status: Number(authRes.status ?? 400),
            error: authRes.data?.message || 'Catalog request was rejected.',
          };
        }
        return { response: authRes };
      }
      res = authRes || res;
    }

    lastStatus = Number(res?.status ?? 0);
    if (lastStatus === 401 || lastStatus === 403) {
      lastError = 'Authentication required to view products.';
    } else if (lastStatus >= 500) {
      lastError = 'Server is temporarily unavailable. Please try again.';
    } else if (lastStatus === 408 || lastStatus === 0) {
      lastError = 'Network timeout or offline. Check your connection.';
    } else if (res?.data?.message) {
      lastError = String(res.data.message);
    }

    const isTransient =
      !res ||
      lastStatus === 0 ||
      lastStatus === 408 ||
      lastStatus === 429 ||
      lastStatus >= 500;
    if (!isTransient || attempt === 1) break;
    await sleepMs(250 * (attempt + 1));
  }
  return { response: null, status: lastStatus, error: lastError };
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

const normalizeProductItem = (p: any) => {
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
  const resolvedImg =
    resolvedGallery[0] || getFallbackImage(name, 'product', categoryName);
  const resolvedVideos = extractVideoList(p);
  const resolvedVideo = resolvedVideos[0] ?? null;
  const pricing = resolveProductPricing(p);

  return {
    ...p,
    id,
    name,
    category: categoryName,
    category_id: categoryIdVal,
    price: pricing.sellingPrice,
    compare_at_price: pricing.originalPrice ?? 0,
    image: resolvedImg,
    images: resolvedGallery.length > 0 ? resolvedGallery : [resolvedImg],
    video: resolvedVideo,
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
/* -------------------------------------------------------------------------- */

const extractSessionUserId = (stored: any): number | null => {
  const userObj = stored?.user || stored || {};
  const id = Number(
    userObj?.id ?? userObj?.Id ?? userObj?._id ?? userObj?.userId ?? 0,
  );
  return Number.isFinite(id) && id > 0 ? id : null;
};

const syncStoredProfileUser = async (profileData: any) => {
  if (!profileData || typeof profileData !== 'object') return;
  try {
    const existing = await getAsyncData('user');
    let merged: any;
    if (existing && existing.user && typeof existing.user === 'object') {
      merged = {
        ...existing,
        user: {
          ...existing.user,
          ...profileData,
        },
      };
    } else if (existing && typeof existing === 'object') {
      merged = {
        ...existing,
        ...profileData,
      };
    } else {
      merged = profileData;
    }
    await setAsyncData('user', merged);
    emitProfileUpdate(profileData);
  } catch {
    // non-fatal local sync
  }
};

export const createProfile = async (
  payload: FormData | Record<string, any>,
): Promise<{ status: number; data: any; ok?: boolean } | null> => {
  try {
    if (typeof FormData !== 'undefined' && payload instanceof FormData) {
      const response = await postFormData('/profile/add', payload);
      const created = response?.data?.data || response?.data?.user || response?.data;
      if (response?.ok && created) {
        emitProfileUpdate(created);
      }
      return response;
    }
    const res = await postData('/profile/add', payload);
    if (!res) return null;
    const ok = res.status >= 200 && res.status < 300;
    if (ok && (res.data?.data || res.data?.user)) {
      emitProfileUpdate(res.data?.data || res.data?.user);
    }
    return { status: res.status, data: res.data, ok };
  } catch {
    return null;
  }
};

export const fetchMyProfile = async (explicitId?: number | string): Promise<any> => {
  return deduped(`profile:${explicitId || 'me'}`, async () => {
    try {
      const stored = await getAsyncData('user');
      const userId = explicitId ? Number(explicitId) : extractSessionUserId(stored);

      if (userId) {
        const directRes: any = await getData(`/profile/${userId}`);
        const directData =
          directRes?.data?.data || directRes?.data?.user || directRes?.data;
        if (
          directRes?.status >= 200 &&
          directRes?.status < 300 &&
          directData &&
          (directData.id || directData._id || directData.email || directData.name)
        ) {
          await syncStoredProfileUser(directData);
          return directData;
        }
      }

      if (memorySwr.profile) return memorySwr.profile;
      const fallbackUser = stored?.user || stored || null;
      return fallbackUser && (fallbackUser.id || fallbackUser.email || fallbackUser.name)
        ? fallbackUser
        : null;
    } catch {
      if (__DEV__) {
        console.warn('fetchMyProfile error');
      }
      return memorySwr.profile || null;
    }
  });
};

export const updateMyProfile = async (
  payload: FormData | Record<string, any>,
  explicitId?: number | string,
): Promise<{ status: number; data: any; ok?: boolean } | null> => {
  try {
    const stored = await getAsyncData('user');
    const userId = explicitId ? Number(explicitId) : extractSessionUserId(stored);

    if (!userId) {
      return null;
    }
    const url = `/profile/${encodeURIComponent(String(userId))}`;
    let response: any;
    if (typeof FormData !== 'undefined' && payload instanceof FormData) {
      response = await putFormData(url, payload);
    } else {
      const res = await putData(url, payload);
      response = res
        ? { status: res.status, data: res.data, ok: res.status >= 200 && res.status < 300 }
        : null;
    }

    if (response && response.status >= 200 && response.status < 300) {
      const updatedUser =
        response.data?.data || response.data?.user || null;
      if (updatedUser) {
        await syncStoredProfileUser(updatedUser);
      }
    }
    return response;
  } catch {
    return null;
  }
};

export const deleteProfile = async (
  explicitId?: number | string,
): Promise<{ success: boolean; status: number; message?: string }> => {
  try {
    const stored = await getAsyncData('user');
    const userId = explicitId ? Number(explicitId) : extractSessionUserId(stored);
    if (!userId) {
      return { success: false, status: 400, message: 'User profile ID not found' };
    }
    const res = await deleteData(`/profile/${encodeURIComponent(String(userId))}`);
    if (res && res.status >= 200 && res.status < 300) {
      clearRuntimeCaches();
      return {
        success: true,
        status: res.status,
        message: res.data?.message || 'Profile deleted successfully',
      };
    }
    return {
      success: false,
      status: res?.status || 500,
      message: res?.data?.message || 'Failed to delete profile',
    };
  } catch {
    return { success: false, status: 500, message: 'Failed to delete profile' };
  }
};

/* -------------------------------------------------------------------------- */
/*                               WISHLIST APIS                                */
/* -------------------------------------------------------------------------- */

const normalizeWishlistEntry = (w: any) => {
  const p = w.product ?? w.Product ?? w;
  const prodId = Number(p.id ?? w.product_id ?? w.ProductId ?? w.id);
  const nameStr = p.name ?? p.title ?? w.name ?? 'Product';
  const rawImg = extractRawImage(p) || extractRawImage(w);
  const catStr = p.category ?? p.category_name ?? w.category ?? '';
  const gallery = extractImageGallery(p, 'product');
  return {
    ...w,
    wishlistItemId: w.product_id ? w.id : w.wishlistItemId,
    id: prodId,
    product_id: prodId,
    name: nameStr,
    title: nameStr,
    price:
      parseFloat(p.retail_price ?? p.price ?? p.selling_price ?? w.price ?? 0) ||
      0,
    image: gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr),
    images: gallery,
  };
};

export const fetchWishlist = async (): Promise<any[]> => {
  return deduped('wishlist', async () => {
    try {
      const response: any = await getData('/wishlist');
      if (
        response &&
        response.status >= 200 &&
        response.status < 300
      ) {
        const raw = response.data?.data ?? response.data ?? [];
        if (Array.isArray(raw)) {
          const normalized = raw.map(normalizeWishlistEntry);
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
    if (memorySwr.wishlist) return memorySwr.wishlist;
    const localWishlist = await getAsyncData('wishlist');
    const resolved = Array.isArray(localWishlist) ? localWishlist : [];
    memorySwr.wishlist = resolved;
    return resolved;
  });
};

export const fetchMyWishlist = fetchWishlist;

export const addToWishlist = async (
  productId: number,
  productObj?: any,
): Promise<boolean> => {
  const targetId = Number(productId);
  const prevWishlist = await getSafeArrayCache(memorySwr.wishlist, 'wishlist');
  const alreadyExists = prevWishlist.some(
    (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) === targetId,
  );

  // Optimistic local state update for zero-latency UI response
  if (!alreadyExists) {
    const nameStr = productObj?.name ?? productObj?.title ?? 'Product';
    const rawImg = extractRawImage(productObj);
    const optimisticList = [
      {
        id: targetId,
        product_id: targetId,
        name: nameStr,
        title: nameStr,
        price:
          parseFloat(
            productObj?.retail_price ?? productObj?.price ?? 0,
          ) || 0,
        image: buildImageUrl(rawImg, nameStr, 'product'),
      },
      ...prevWishlist,
    ];
    await setAsyncData('wishlist', optimisticList);
    emitWishlistUpdate(optimisticList);
  }

  let res = await postData(`/wishlist/${targetId}`, { product_id: targetId });
  if (res && res.status === 404) {
    res = await postData('/wishlist', { product_id: targetId });
  }

  if (!res || res.status >= 400 || res.data?.success === false) {
    // Rollback optimistic change on server rejection or network error
    await setAsyncData('wishlist', prevWishlist);
    emitWishlistUpdate(prevWishlist);
    return false;
  }

  if (res && res.data?.data) {
    const current = memorySwr.wishlist ?? prevWishlist;
    const normalizedItem = normalizeWishlistEntry(res.data.data);
    const reconciled = current.map((w: any) =>
      Number(w.product_id ?? w.id) === targetId ? normalizedItem : w,
    );
    await setAsyncData('wishlist', reconciled);
    emitWishlistUpdate(reconciled);
  }

  return true;
};

export const removeFromWishlist = async (
  productId: number,
): Promise<boolean> => {
  const targetId = Number(productId);
  const prevWishlist = await getSafeArrayCache(memorySwr.wishlist, 'wishlist');
  const updated = prevWishlist.filter(
    (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) !== targetId,
  );

  // Optimistic local state update
  await setAsyncData('wishlist', updated);
  emitWishlistUpdate(updated);

  const res = await deleteData(`/wishlist/${targetId}`);
  if (!res || (res.status >= 400 && res.status !== 404)) {
    await setAsyncData('wishlist', prevWishlist);
    emitWishlistUpdate(prevWishlist);
    return false;
  }

  return true;
};

export const checkWishlistStatus = async (
  productId: number,
): Promise<boolean> => {
  const targetId = Number(productId);
  try {
    const response: any = await getData(`/wishlist/check/${targetId}`);
    if (response && response.status >= 200 && response.status < 300) {
      const flag =
        response.data?.data?.inWishlist ??
        response.data?.inWishlist ??
        response.data?.status;
      if (typeof flag === 'boolean') {
        return flag;
      }
    }
  } catch {
    if (__DEV__) {
      console.warn('checkWishlistStatus error');
    }
  }

  const localWishlist = await getSafeArrayCache(memorySwr.wishlist, 'wishlist');
  return localWishlist.some(
    (w: any) => Number(w.product_id ?? w.ProductId ?? w.id) === targetId,
  );
};

export const toggleWishlist = async (
  productId: number,
  isCurrentlyWished?: boolean,
  productObj?: any,
): Promise<boolean> => {
  const cachedFlag = isProductInWishlistCache(productId);
  const currentlyWished =
    isCurrentlyWished !== undefined
      ? isCurrentlyWished
      : cachedFlag !== undefined
      ? cachedFlag
      : await checkWishlistStatus(productId);

  if (currentlyWished) {
    const removed = await removeFromWishlist(productId);
    return removed ? false : true;
  } else {
    const added = await addToWishlist(productId, productObj);
    return added ? true : false;
  }
};

/* -------------------------------------------------------------------------- */
/*                                CART APIS                                   */
/* -------------------------------------------------------------------------- */

const resolveNestedProduct = (item: any) =>
  item?.product && typeof item.product === 'object'
    ? item.product
    : item?.Product && typeof item.Product === 'object'
    ? item.Product
    : null;

const normalizeCartEntry = (item: any) => {
  const nestedProduct = resolveNestedProduct(item);
  const prodId = Number(
    item.product_id ??
      item.ProductId ??
      nestedProduct?.id ??
      nestedProduct?.Id ??
      item.id,
  );
  const product = nestedProduct || {};
  const nameStr =
    product.name ?? product.Name ?? item.name ?? item.title ?? 'Product';
  const rawImg = extractRawImage(product) || extractRawImage(item);
  const catStr =
    product.category ?? product.category_name ?? item.category ?? '';
  const gallery = extractImageGallery(
    nestedProduct ? product : item,
    'product',
  );
  const variant = item.variant ?? item.Variant ?? null;
  const pricing = resolveProductPricing(
    nestedProduct ? product : item,
    variant,
  );
  const resolvedPrice =
    pricing.sellingPrice > 0
      ? pricing.sellingPrice
      : parseFloat(String(item.price ?? '0')) || 0;
  const variantId =
    item.variant_id ?? item.VariantId ?? variant?.Id ?? variant?.id ?? null;
  const variantAttr = variant?.ProductAttribute?.Name;
  const variantVal = variant?.ProductAttributeValue?.Name;
  const variantLabel =
    item.variantLabel ??
    (variantAttr && variantVal
      ? `${variantAttr}: ${variantVal}`
      : variantVal || variant?.Barcode || undefined);

  return {
    ...item,
    cartItemId: item.cartItemId ?? item.id ?? item.Id,
    id: prodId,
    product_id: prodId,
    variant_id: variantId,
    variantId,
    variantLabel,
    title: nameStr,
    name: nameStr,
    price: resolvedPrice,
    quantity: Number(item.quantity ?? item.Quantity ?? 1),
    image: gallery[0] || buildImageUrl(rawImg, nameStr, 'product', catStr),
    images: gallery,
  };
};

export const fetchApiCart = async (): Promise<any[]> => {
  return deduped('cart', async () => {
    const isTestEnv = (globalThis as any)?.process?.env?.NODE_ENV === 'test';
    const token = await getStoredAuthToken().catch(() => null);
    if (!isTestEnv && !token) {
      memorySwr.cart = [];
      await setAsyncData('cart', []).catch(() => {});
      emitCartUpdate([]);
      return [];
    }
    try {
      const response: any = await getData('/cart');
      if (response && response.status >= 200 && response.status < 300) {
        const body = response.data ?? {};
        const raw =
          (Array.isArray(body?.data) && body.data) ||
          (Array.isArray(body?.items) && body.items) ||
          (Array.isArray(body?.cart) && body.cart) ||
          (Array.isArray(body?.data?.items) && body.data.items) ||
          (Array.isArray(body?.data?.cart) && body.data.cart) ||
          (Array.isArray(body) && body) ||
          null;
        if (Array.isArray(raw)) {
          const normalized = raw.map(normalizeCartEntry);
          await setAsyncData('cart', normalized);
          emitCartUpdate(normalized);
          return normalized;
        }
      } else if (!isTestEnv && response && response.status === 401) {
        memorySwr.cart = [];
        await setAsyncData('cart', []).catch(() => {});
        emitCartUpdate([]);
        return [];
      }
    } catch {
      if (__DEV__) {
        console.warn('fetchApiCart error');
      }
    }
    if (memorySwr.cart) return memorySwr.cart;
    const localCart = await getAsyncData('cart');
    const resolved = Array.isArray(localCart) ? localCart : [];
    memorySwr.cart = resolved;
    return resolved;
  });
};

let lastCartError: { status?: number; message: string } | null = null;

export const getLastCartError = () => lastCartError;

export const addToApiCart = async (
  productId: number,
  quantity: number = 1,
  productObj?: any,
  variantObj?: any,
): Promise<boolean> => {
  lastCartError = null;
  const targetProdId = Number(productId);
  if (!Number.isFinite(targetProdId) || targetProdId <= 0) {
    lastCartError = {
      status: 400,
      message: 'Invalid product selected for Cart.',
    };
    return false;
  }
  const effectiveVariantObj =
    variantObj ?? resolveDefaultVariant(productObj);
  const resolvedVariantId =
    effectiveVariantObj?.Id ??
    effectiveVariantObj?.id ??
    productObj?.variant_id ??
    productObj?.variantId ??
    null;
  const prevCart = await getSafeArrayCache(memorySwr.cart, 'cart');
  const index = prevCart.findIndex((item: any) => {
    const pId = Number(
      item.product_id ??
        item.ProductId ??
        item.product?.id ??
        item.Product?.id ??
        item.id,
    );
    if (pId !== targetProdId) return false;
    if (resolvedVariantId != null) {
      const itemVarId = item.variant_id ?? item.variantId ?? item.VariantId ?? null;
      return itemVarId == null || Number(itemVarId) === Number(resolvedVariantId);
    }
    return true;
  });

  const hasExplicitStock =
    (effectiveVariantObj &&
      (effectiveVariantObj.Stock != null || effectiveVariantObj.stock != null)) ||
    (productObj &&
      (productObj.stock_in_hand != null || productObj.stock != null));

  if (quantity > 0 && hasExplicitStock) {
    const stockInfo = resolveProductStock(productObj, effectiveVariantObj);
    const currentQty = index > -1 ? Number(prevCart[index]?.quantity || 0) : 0;
    if (!stockInfo.canPurchase) {
      lastCartError = {
        status: 400,
        message: 'This product is currently out of stock.',
      };
      return false;
    }
    if (currentQty + quantity > stockInfo.quantity) {
      lastCartError = {
        status: 400,
        message: `Only ${stockInfo.formattedQty} available in stock.`,
      };
      return false;
    }
  }

  const unitPrice = productObj
    ? resolveProductPricing(productObj, effectiveVariantObj).sellingPrice
    : parseFloat(String(effectiveVariantObj?.Price ?? 0)) || 0;
  const variantAttr = effectiveVariantObj?.ProductAttribute?.Name;
  const variantVal = effectiveVariantObj?.ProductAttributeValue?.Name;
  const variantLabel =
    variantAttr && variantVal
      ? `${variantAttr}: ${variantVal}`
      : variantVal || effectiveVariantObj?.Barcode || undefined;

  const updatedCart = [...prevCart];
  if (index > -1) {
    const newQty = (updatedCart[index].quantity || 1) + quantity;
    if (newQty <= 0) {
      updatedCart.splice(index, 1);
    } else {
      updatedCart[index] = {
        ...updatedCart[index],
        quantity: newQty,
        ...(unitPrice > 0 ? { price: unitPrice } : {}),
        ...(resolvedVariantId != null
          ? { variant_id: Number(resolvedVariantId), variantId: Number(resolvedVariantId) }
          : {}),
        ...(variantLabel ? { variantLabel } : {}),
      };
    }
  } else if (quantity > 0) {
    const nameStr = productObj?.name ?? productObj?.title ?? 'Product';
    const rawImg = extractRawImage(productObj);
    updatedCart.push({
      id: targetProdId,
      product_id: targetProdId,
      ...(resolvedVariantId != null
        ? { variant_id: Number(resolvedVariantId), variantId: Number(resolvedVariantId) }
        : {}),
      ...(variantLabel ? { variantLabel } : {}),
      quantity,
      price:
        unitPrice ||
        parseFloat(productObj?.retail_price ?? productObj?.price ?? 0) ||
        0,
      title: nameStr,
      name: nameStr,
      image: buildImageUrl(rawImg, nameStr, 'product'),
    });
  }

  // Optimistic local state + pub/sub emission for instantaneous feedback
  await setAsyncData('cart', updatedCart);
  emitCartUpdate(updatedCart);

  const res = await postData('/cart/add', {
    product_id: targetProdId,
    quantity,
    ...(resolvedVariantId != null ? { variant_id: Number(resolvedVariantId) } : {}),
  });
  if (!res || res.status >= 400 || res.data?.success === false) {
    lastCartError = {
      status: res?.status ?? 0,
      message:
        res?.status === 401
          ? 'Please sign in to save items to your Cart.'
          : res?.data?.message || 'Could not update cart right now.',
    };
    await setAsyncData('cart', prevCart);
    emitCartUpdate(prevCart);
    return false;
  }

  if (res && res.data && !res.data?.removed) {
    const serverRow =
      res.data?.data?.cartItem ??
      res.data?.data ??
      res.data?.cartItem ??
      res.data;
    if (serverRow && typeof serverRow === 'object') {
      const serverCartItemId =
        serverRow.id ?? serverRow.cartItemId ?? serverRow.CartItemId;
      const serverQty = serverRow.quantity ?? serverRow.Quantity;
      const syncedCart = updatedCart.map((item: any) =>
        Number(item.product_id ?? item.id) === targetProdId
          ? {
              ...item,
              ...(serverCartItemId != null
                ? { cartItemId: serverCartItemId }
                : {}),
              ...(serverQty != null ? { quantity: Number(serverQty) } : {}),
            }
          : item,
      );
      await setAsyncData('cart', syncedCart);
      emitCartUpdate(syncedCart);
    }
  }

  return true;
};

export const removeFromApiCart = async (
  productIdOrCartItemId: number,
): Promise<boolean> => {
  const targetId = Number(productIdOrCartItemId);
  const prevCart = await getSafeArrayCache(memorySwr.cart, 'cart');

  const matchedByProd = prevCart.find((item: any) => {
    const pId = Number(
      item.product_id ??
        item.ProductId ??
        item.product?.id ??
        item.Product?.id ??
        item.id,
    );
    return pId === targetId;
  });
  const matchedItem =
    matchedByProd ||
    prevCart.find((item: any) => Number(item.cartItemId ?? item.id) === targetId);

  const deletePathId = Number(matchedItem?.cartItemId ?? targetId);

  const updatedCart = prevCart.filter((item: any) => {
    if (matchedItem && item === matchedItem) return false;
    const pId = Number(
      item.product_id ??
        item.ProductId ??
        item.product?.id ??
        item.Product?.id ??
        item.id,
    );
    if (matchedByProd) return pId !== targetId;
    const cId = Number(item.cartItemId ?? item.id);
    return cId !== targetId;
  });

  await setAsyncData('cart', updatedCart);
  emitCartUpdate(updatedCart);

  let res = await deleteData(`/cart/${deletePathId}`);
  const altProductId = Number(
    matchedItem?.product_id ?? matchedItem?.ProductId ?? 0,
  );
  // If deleting by cartItemId returned 404 (or vice versa), retry with alternate product_id
  if (
    res &&
    res.status === 404 &&
    altProductId > 0 &&
    altProductId !== deletePathId
  ) {
    res = await deleteData(`/cart/${altProductId}`);
  }
  if ((!res || res.status === 404 || res.status >= 400) && altProductId > 0) {
    const qtyToRemove = Math.max(1, Number(matchedItem?.quantity ?? 1));
    const decRes = await postData('/cart/add', {
      product_id: altProductId,
      quantity: -qtyToRemove,
      ...(matchedItem?.variant_id != null
        ? { variant_id: Number(matchedItem.variant_id) }
        : {}),
    }).catch(() => null);
    if (decRes && decRes.status >= 200 && decRes.status < 300) {
      res = decRes;
    }
  }
  if (!res || (res.status >= 400 && res.status !== 404)) {
    lastCartError = {
      status: res?.status ?? 0,
      message:
        res?.status === 401
          ? 'Please sign in to update your Cart.'
          : res?.data?.message || 'Could not remove cart item.',
    };
    await setAsyncData('cart', prevCart);
    emitCartUpdate(prevCart);
    return false;
  }

  return true;
};

export const clearApiCart = async (): Promise<boolean> => {
  const prevCart = await getSafeArrayCache(memorySwr.cart, 'cart');
  memorySwr.cart = [];
  await Promise.all([
    setAsyncData('cart', []),
    setAsyncData('cart_items', []),
    setAsyncData('applied_coupon', ''),
  ]);
  emitCartUpdate([]);

  const itemsToDelete: Array<{
    cId: number;
    pId: number;
    qty: number;
    vId: number | null;
  }> = [];
  for (const item of prevCart) {
    itemsToDelete.push({
      cId: Number(item?.cartItemId ?? 0),
      pId: Number(item?.product_id ?? item?.ProductId ?? item?.id ?? 0),
      qty: Math.max(1, Number(item?.quantity ?? 1)),
      vId: item?.variant_id != null ? Number(item.variant_id) : null,
    });
  }

  try {
    const liveRes: any = await getData('/cart').catch(() => null);
    const liveBody = liveRes?.data ?? {};
    const liveRaw =
      (Array.isArray(liveBody?.data) && liveBody.data) ||
      (Array.isArray(liveBody?.items) && liveBody.items) ||
      (Array.isArray(liveBody?.cart) && liveBody.cart) ||
      (Array.isArray(liveBody?.data?.items) && liveBody.data.items) ||
      (Array.isArray(liveBody) && liveBody) ||
      [];
    for (const row of liveRaw) {
      itemsToDelete.push({
        cId: Number(row?.id ?? row?.cartItemId ?? 0),
        pId: Number(row?.product_id ?? row?.ProductId ?? 0),
        qty: Math.max(1, Number(row?.quantity ?? 1)),
        vId: row?.variant_id != null ? Number(row.variant_id) : null,
      });
    }
  } catch {
    // ignore live inspection error
  }

  const seenIds = new Set<number>();
  await Promise.allSettled(
    itemsToDelete.flatMap(entry => {
      const ops: Promise<any>[] = [];
      if (entry.cId > 0 && !seenIds.has(entry.cId)) {
        seenIds.add(entry.cId);
        ops.push(deleteData(`/cart/${entry.cId}`));
      }
      if (entry.pId > 0) {
        ops.push(
          postData('/cart/add', {
            product_id: entry.pId,
            quantity: -entry.qty,
            ...(entry.vId != null ? { variant_id: entry.vId } : {}),
          }),
        );
      }
      return ops;
    }),
  );
  await deleteData('/cart/clear').catch(() => null);
  return true;
};

/* -------------------------------------------------------------------------- */
/*                              CATALOG APIS                                  */
/* -------------------------------------------------------------------------- */

export const fetchCategories = async (): Promise<any[]> => {
  return deduped('categories', async () => {
    try {
      const { response } = await fetchCatalogWithFallback('/categories');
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
          memorySwr.categories = normalized;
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

    if (memorySwr.categories && memorySwr.categories.length > 0) {
      return memorySwr.categories;
    }

    try {
      const cached = await getAsyncData('cached_home_categories');
      if (Array.isArray(cached) && cached.length > 0) {
        const normalized = cached.map(normalizeCategoryItem);
        memorySwr.categories = normalized;
        return normalized;
      }
    } catch {
      // ignore cache error
    }
    return [];
  });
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
  error?: string;
}> => {
  const swrKey = `${currentPage}:${pageSize}:${categoryId || 'all'}`;
  return deduped(`products:${swrKey}`, async () => {
    let fetchError: string | undefined;
    try {
      let url = `/products?page=${currentPage}&limit=${pageSize}`;
      if (categoryId) url += `&category_id=${categoryId}`;
      const { response, error } = await fetchCatalogWithFallback(url);
      fetchError = error;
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
        const resultPayload = {
          items,
          totalPages,
          totalCount,
          currentPage,
          ok: true,
          fromCache: false,
        };
        if (items.length > 0) {
          memorySwr.products.set(swrKey, resultPayload);
        }
        if (!categoryId && currentPage === 1 && items.length > 0) {
          setAsyncData('cached_home_products', items).catch(() => {});
        }
        return resultPayload;
      }
    } catch {
      fetchError = 'Unable to load products right now.';
      if (__DEV__) {
        console.warn('fetchAllProducts error');
      }
    }

    const memCached = memorySwr.products.get(swrKey);
    if (memCached && memCached.items?.length > 0) {
      return {
        ...memCached,
        ok: false,
        fromCache: true,
        error: fetchError,
      };
    }

    // Fallback to locally cached catalog on cold-start/transient outage
    if (!categoryId && currentPage === 1) {
      try {
        const cached = await getAsyncData('cached_home_products');
        if (Array.isArray(cached) && cached.length > 0) {
          const normalized = cached.filter(isProductItem).map(normalizeProductItem);
          const payload = {
            items: normalized,
            totalPages: 1,
            totalCount: normalized.length,
            currentPage,
            ok: false,
            fromCache: true,
            error: fetchError,
          };
          memorySwr.products.set(swrKey, payload);
          return payload;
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
      error: fetchError || 'Failed to load products.',
    };
  });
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
    const { response } = await fetchCatalogWithFallback(`/products/${id}`);
    if (response) {
      const data = response.data?.data ?? response.data ?? null;
      if (data && data.ProductId != null && data.name == null) {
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

const normalizeCouponItem = (c: any) => {
  const code = String(c?.code || '').trim().toUpperCase();
  const type = String(c?.type || '').toLowerCase();
  const value = Number(c?.value ?? c?.discountPercent ?? c?.discountAmount ?? 0);
  const discountPercent =
    type === 'percent' ? value : Number(c?.discountPercent ?? 0) || undefined;
  const discountAmount =
    type === 'flat' ? value : Number(c?.discountAmount ?? 0) || undefined;
  const freeShipping = type === 'free_shipping' || Boolean(c?.freeShipping);

  let title = c?.title;
  if (!title) {
    if (freeShipping) title = 'Free Express Shipping';
    else if (discountPercent) title = `${discountPercent}% OFF Instant Savings`;
    else if (type === 'bogo') title = `Buy ${c?.buy_x || 1} Get ${c?.get_y || 1} Free`;
    else if (discountAmount) title = `Flat ₹${discountAmount} Instant Discount`;
    else title = code || 'Exclusive Offer';
  }

  let description = c?.description;
  if (!description) {
    if (freeShipping) description = 'Waives delivery charges on eligible orders';
    else if (discountPercent) description = `Save ${discountPercent}% automatically at checkout`;
    else if (type === 'bogo') description = `Complimentary item on multi-item orders`;
    else if (discountAmount) description = `Flat ₹${discountAmount} off your order total`;
    else description = `Apply promo code ${code} at checkout`;
  }

  return {
    ...c,
    id: c?.id ?? code,
    code,
    type: type || (discountPercent ? 'percent' : freeShipping ? 'free_shipping' : 'flat'),
    value: value || discountPercent || discountAmount || 0,
    discountPercent,
    discountAmount,
    freeShipping,
    minSpend: Number(c?.min_spend ?? c?.minSpend ?? 0),
    title,
    description,
    is_active: c?.is_active !== false,
    expiry: c?.expiry_date
      ? `Valid till ${new Date(c.expiry_date).toLocaleDateString()}`
      : c?.expiry || 'Limited time offer',
  };
};

export const fetchAllCoupons = async (): Promise<any[]> => {
  return deduped('coupons', async () => {
    try {
      let res = await getData('/coupons');
      if (!res || res.status === 401 || res.status === 403 || !res.status) {
        const pubRes = await getPublicData('/coupons');
        if (pubRes && pubRes.status >= 200 && pubRes.status < 300) {
          res = pubRes;
        }
      }
      if (res && res.status >= 200 && res.status < 300) {
        const data = res.data?.data ?? res.data ?? [];
        if (Array.isArray(data)) {
          const normalized = data.map(normalizeCouponItem);
          memorySwr.coupons = normalized;
          setAsyncData('cached_coupons', normalized).catch(() => {});
          return normalized;
        }
      }
    } catch {
      if (__DEV__) {
        console.warn('fetchAllCoupons error');
      }
    }
    if (memorySwr.coupons && memorySwr.coupons.length > 0) {
      return memorySwr.coupons;
    }
    try {
      const cached = await getAsyncData('cached_coupons');
      if (Array.isArray(cached) && cached.length > 0) {
        const normalized = cached.map(normalizeCouponItem);
        memorySwr.coupons = normalized;
        return normalized;
      }
    } catch {
      // ignore storage failure
    }
    return [
      {
        id: 1,
        code: 'SVK20',
        type: 'percent',
        value: 20,
        title: '20% OFF Mega Sale',
        discountPercent: 20,
        minSpend: 200,
        description: 'Get 20% off on all orders above ₹200',
        expiry: 'Limited time offer',
      },
      {
        id: 2,
        code: 'FREESHIP',
        type: 'free_shipping',
        value: 0,
        title: 'Free Express Shipping',
        discountAmount: 15,
        freeShipping: true,
        description: 'Waive shipping fees on your current order',
        expiry: 'Always active',
      },
      {
        id: 3,
        code: 'SAVE50',
        type: 'flat',
        value: 50,
        title: 'Flat ₹50 Instant Discount',
        discountAmount: 50,
        minSpend: 300,
        description: 'Flat ₹50 discount on orders over ₹300',
        expiry: 'Valid on cart',
      },
      {
        id: 4,
        code: 'WELCOME10',
        type: 'percent',
        value: 10,
        title: '10% New Customer Special',
        discountPercent: 10,
        minSpend: 100,
        description: 'Welcome offer for instant 10% discount',
        expiry: 'New customer reward',
      },
    ];
  });
};

export const validateCouponCode = async (code: string): Promise<any> => {
  const clean = (code || '').trim().toUpperCase();
  if (!clean) {
    return { valid: false, message: 'Please enter a coupon code' };
  }
  try {
    const res = await postData('/coupons/validate', { code: clean });
    if (res && res.status >= 200 && res.status < 300 && res.data?.success !== false) {
      const rawCoupon = res.data?.data ?? res.data?.coupon ?? res.data;
      return {
        valid: true,
        coupon: normalizeCouponItem(rawCoupon),
        message: res.data?.message || 'Coupon is valid',
      };
    }
    if (res && res.status >= 400 && res.status < 500 && res.data?.message) {
      return { valid: false, message: res.data.message };
    }
  } catch {
    if (__DEV__) {
      console.warn('validateCouponCode fallback');
    }
  }
  const coupons = await fetchAllCoupons();
  const found = coupons.find((c: any) => String(c.code || '').toUpperCase() === clean);
  if (found) {
    return { valid: true, coupon: found };
  }
  return { valid: false, message: 'Invalid promo code. Please check available coupons.' };
};

export const calculateCouponDiscount = async (
  code: string,
  subtotal: number,
  items?: any[],
): Promise<number> => {
  const clean = (code || '').trim().toUpperCase();
  if (!clean || subtotal <= 0) return 0;
  try {
    const res = await postData('/coupons/calculate', {
      code: clean,
      subtotal,
      cart_total: subtotal,
      ...(Array.isArray(items) && items.length > 0 ? { items } : {}),
    });
    if (res && res.status >= 200 && res.status < 300) {
      const amount =
        res.data?.discountAmount ??
        res.data?.discount_amount ??
        res.data?.data?.discountAmount ??
        res.data?.data?.discount;
      if (amount != null && !Number.isNaN(Number(amount))) {
        return Number(amount);
      }
    }
  } catch {
    if (__DEV__) {
      console.warn('calculateCouponDiscount fallback');
    }
  }
  const val = await validateCouponCode(clean);
  if (val?.valid && val?.coupon) {
    const c = val.coupon;
    if (c.discountPercent) return Math.round(((subtotal * c.discountPercent) / 100) * 100) / 100;
    if (c.discountAmount) return Math.min(subtotal, Number(c.discountAmount));
  }
  return 0;
};

/* -------------------------------------------------------------------------- */
/*                               ADDRESS APIS                                 */
/* -------------------------------------------------------------------------- */

export const fetchAddresses = async (): Promise<any[]> => {
  return deduped('addresses', async () => {
    try {
      const res: any = await getData('/address');
      if (res && res.status >= 200 && res.status < 300) {
        const raw = res.data?.data ?? res.data ?? [];
        if (Array.isArray(raw)) {
          const normalized = raw.map((a: any) => ({
            ...a,
            id: String(a.id),
            isDefault: Boolean(a.isDefault ?? a.is_default),
          }));
          setAsyncData('saved_addresses', normalized).catch(() => {});
          emitAddressUpdate(normalized);
          return normalized;
        }
      }
    } catch {
      if (__DEV__) {
        console.warn('fetchAddresses error');
      }
    }
    if (memorySwr.addresses) return memorySwr.addresses;
    const cached = await getAsyncData('saved_addresses');
    const resolved = Array.isArray(cached) ? cached : [];
    memorySwr.addresses = resolved;
    return resolved;
  });
};

export const createAddress = async (payload: Record<string, any>) => {
  const res: any = await postData('/address', payload);
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    await fetchAddresses();
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    message: res?.data?.message || (ok ? 'Address added successfully' : 'Failed to save address'),
  };
};

export const updateAddressById = async (
  id: number | string,
  payload: Record<string, any>,
) => {
  const res: any = await putData(`/address/${encodeURIComponent(String(id))}`, payload);
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    await fetchAddresses();
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    message: res?.data?.message || (ok ? 'Address updated successfully' : 'Failed to update address'),
  };
};

export const setDefaultAddress = async (id: number | string) => {
  const targetId = String(id);
  const prev = await getSafeArrayCache(memorySwr.addresses, 'saved_addresses');
  if (Array.isArray(prev) && prev.length > 0) {
    const optimistic = prev.map((a: any) => ({
      ...a,
      isDefault: String(a.id) === targetId,
    }));
    emitAddressUpdate(optimistic);
    setAsyncData('saved_addresses', optimistic).catch(() => {});
  }

  const res: any = await patchData(`/address/${encodeURIComponent(targetId)}/default`, {});
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (!ok && Array.isArray(prev)) {
    emitAddressUpdate(prev);
    setAsyncData('saved_addresses', prev).catch(() => {});
  } else if (ok) {
    fetchAddresses().catch(() => {});
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? null,
    message: res?.data?.message || (ok ? 'Default address updated successfully' : 'Failed to set default address'),
  };
};

export const deleteAddressById = async (id: number | string) => {
  const targetId = String(id);
  const res: any = await deleteData(`/address/${encodeURIComponent(targetId)}`);
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    const prev = await getSafeArrayCache(memorySwr.addresses, 'saved_addresses');
    const filtered = prev.filter((a: any) => String(a.id) !== targetId);
    emitAddressUpdate(filtered);
    setAsyncData('saved_addresses', filtered).catch(() => {});
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    message: res?.data?.message || (ok ? 'Address deleted successfully' : 'Failed to delete address'),
  };
};

/* -------------------------------------------------------------------------- */
/*                           ORDER & PAYMENT APIS                             */
/* -------------------------------------------------------------------------- */

export const createOrderApi = async (payload: {
  company_id?: number;
  items: { product_id: number; price: number; quantity: number }[];
  coupon_code?: string;
  payment?: { method: string; status: string; transaction_id?: string; gateway?: string };
  receiver_name?: string;
  receiver_phone?: string;
  receiver_type?: string;
  delivery_address?: string;
  pincode?: string;
}) => {
  const res: any = await postData('/orders/create', payload);
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    order: res?.data?.data?.order ?? res?.data?.order ?? null,
    breakdown: res?.data?.data?.breakdown ?? null,
    message: res?.data?.message || (ok ? 'Order created successfully' : 'Failed to create order'),
  };
};

export const createManualPayment = async (payload: {
  order_id: number;
  user_id?: number;
  method?: string;
  payment_method?: string;
  amount: number;
  status?: string;
  transaction_id?: string;
  gateway?: string;
  notes?: string;
}) => {
  const stored = await getAsyncData('user');
  const userId = payload.user_id ?? extractSessionUserId(stored) ?? undefined;
  const method = (payload.method || payload.payment_method || 'CASH').toUpperCase();
  const res: any = await postData('/payments/create', {
    ...payload,
    user_id: userId,
    method,
    payment_method: method,
  });
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    memorySwr.payments = null;
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    message: res?.data?.message || (ok ? 'Payment recorded successfully' : 'Failed to record payment'),
  };
};

export const fetchPayments = async (params?: {
  page?: number;
  limit?: number;
  order_id?: number;
  status?: string;
  payment_method?: string;
}): Promise<any[]> => {
  const queryParts: string[] = [];
  if (params?.page) queryParts.push(`page=${params.page}`);
  if (params?.limit) queryParts.push(`limit=${params.limit}`);
  if (params?.order_id) queryParts.push(`order_id=${params.order_id}`);
  if (params?.status) queryParts.push(`status=${encodeURIComponent(params.status)}`);
  if (params?.payment_method) {
    queryParts.push(`payment_method=${encodeURIComponent(params.payment_method)}`);
  }
  const qs = queryParts.length > 0 ? `?${queryParts.join('&')}` : '';
  const key = `payments:${qs || 'all'}`;

  return deduped(key, async () => {
    try {
      const res: any = await getData(`/payments${qs}`);
      if (res && res.status >= 200 && res.status < 300) {
        const list = res.data?.data ?? res.data ?? [];
        if (Array.isArray(list)) {
          if (!qs) {
            memorySwr.payments = list;
            setAsyncData('cached_payments', list).catch(() => {});
          }
          return list;
        }
      }
    } catch {
      if (__DEV__) {
        console.warn('fetchPayments error');
      }
    }
    if (!qs && memorySwr.payments) return memorySwr.payments;
    try {
      const cached = await getAsyncData('cached_payments');
      if (Array.isArray(cached)) return cached;
    } catch {
      // ignore
    }
    return [];
  });
};

export const createRazorpayOrderApi = async (payload: {
  order_id: number;
  amount?: number;
  currency?: string;
  receipt?: string;
}) => {
  const res: any = await postData('/payments/razorpay/create-order', payload);
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data ?? null,
    razorpay_order_id: res?.data?.razorpay_order_id,
    razorpay_key_id: res?.data?.razorpay_key_id,
    amount: res?.data?.amount,
    currency: res?.data?.currency || 'INR',
    simulated: Boolean(res?.data?.simulated),
    message: res?.data?.message || (ok ? 'Razorpay order initialized' : 'Failed to initialize Razorpay'),
  };
};

export const verifyRazorpayPaymentApi = async (payload: {
  order_id: number;
  user_id?: number;
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}) => {
  const stored = await getAsyncData('user');
  const userId = payload.user_id ?? extractSessionUserId(stored) ?? undefined;
  const res: any = await postData('/payments/razorpay/verify', {
    ...payload,
    user_id: userId,
  });
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    memorySwr.payments = null;
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    message: res?.data?.message || (ok ? 'Payment verified' : 'Payment verification failed'),
  };
};

export const verifyPaymentById = async (
  paymentId: number | string,
  payload: Record<string, any> = {},
) => {
  const res: any = await postData(
    `/payments/${encodeURIComponent(String(paymentId))}/verify`,
    payload,
  );
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    memorySwr.payments = null;
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    message: res?.data?.message || (ok ? 'Payment verified' : 'Failed to verify payment'),
  };
};

export const refundPaymentById = async (
  paymentId: number | string,
  payload: { refund_amount?: number; reason?: string } = {},
) => {
  const res: any = await postData(
    `/payments/${encodeURIComponent(String(paymentId))}/refund`,
    payload,
  );
  const ok = Boolean(res && res.status >= 200 && res.status < 300 && res.data?.success !== false);
  if (ok) {
    memorySwr.payments = null;
  }
  return {
    success: ok,
    status: res?.status ?? 500,
    data: res?.data?.data ?? res?.data ?? null,
    message: res?.data?.message || (ok ? 'Refund processed successfully' : 'Failed to refund payment'),
  };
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
