import axios from 'axios';
import Defaults from '../../config';
import { getAsyncData, setAsyncData } from '../utils/storage';

const API_URL = `${Defaults.apis.baseUrl}${Defaults.apis.public.base}`;
const BANNERS_CACHE_KEY = 'svk_dynamic_banners_mobile_v1';
const BANNERS_SESSION_KEY = 'svk_banner_session_id_mobile';
const HTTP_TIMEOUT_MS = 10000;

export type BannerRedirectType =
  | 'category'
  | 'subcategory'
  | 'product'
  | 'internal_page'
  | 'external_url';

export interface MobileBanner {
  id: number;
  title: string;
  description?: string | null;
  image_url?: string | null;
  desktop_image_url?: string | null;
  mobile_image_url?: string | null;
  tablet_image_url?: string | null;
  banner_type?: string;
  redirect_type: BannerRedirectType;
  redirect_target_id?: number | null;
  redirect_url?: string | null;
  primary_category_id?: number | null;
  subcategory_id?: number | null;
  category_name?: string | null;
  subcategory_name?: string | null;
  destination_label?: string | null;
  display_platform: 'web' | 'mobile' | 'both';
  display_order: number;
  campaign_name?: string | null;
  is_active?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  updated_at?: string | null;
}

const DANGEROUS_PROTOCOLS = /^(javascript|data|vbscript|file|blob):/i;

export function isSafeExternalUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (DANGEROUS_PROTOCOLS.test(trimmed)) return false;
  return /^https?:\/\//i.test(trimmed);
}

export function resolveBannerImageUrl(banner: MobileBanner): string | null {
  if (!banner || typeof banner !== 'object') return null;
  const raw =
    banner.mobile_image_url ||
    banner.image_url ||
    banner.tablet_image_url ||
    banner.desktop_image_url;
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || DANGEROUS_PROTOCOLS.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const clean = trimmed.replace(/^\/+/, '');
  return `${Defaults.apis.baseUrl.replace(/\/+$/, '')}/${clean}`;
}

/**
 * Checks whether a banner is active, intended for mobile, and inside its schedule window.
 */
export function isBannerEligibleForMobile(
  banner: MobileBanner,
  nowMs: number = Date.now(),
): boolean {
  if (!banner || typeof banner !== 'object') return false;
  if (banner.is_active === false) return false;

  const platform = String(banner.display_platform || 'both')
    .trim()
    .toLowerCase();
  if (platform === 'web') return false;

  if (banner.start_date) {
    const startMs = Date.parse(banner.start_date);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (banner.end_date) {
    const endMs = Date.parse(banner.end_date);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }

  return true;
}

/**
 * Normalizes backend banner API payload shapes safely.
 */
function extractBannerArray(payload: any): MobileBanner[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.banners)) return payload.banners;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.data?.banners)) return payload.data.banners;
  if (Array.isArray(payload.data?.items)) return payload.data.items;
  return [];
}

let cachedSessionId: string | null = null;

async function getSessionId(): Promise<string> {
  if (cachedSessionId) return cachedSessionId;
  try {
    const stored = await getAsyncData(BANNERS_SESSION_KEY);
    if (typeof stored === 'string' && stored.length > 0) {
      cachedSessionId = stored;
      return stored;
    }
    const generated = `mob-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    cachedSessionId = generated;
    await setAsyncData(BANNERS_SESSION_KEY, generated);
    return generated;
  } catch {
    return `mob-anon-${Date.now()}`;
  }
}

export async function getCachedMobileBanners(): Promise<MobileBanner[]> {
  try {
    const cached = await getAsyncData(BANNERS_CACHE_KEY);
    if (Array.isArray(cached?.items)) {
      return (cached.items as MobileBanner[]).filter((b: MobileBanner) =>
        isBannerEligibleForMobile(b),
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

const inflightBannerRequests = new Map<string, Promise<MobileBanner[]>>();

export async function fetchMobileBanners(
  categoryId?: number,
): Promise<MobileBanner[]> {
  const dedupKey = categoryId ? `cat:${categoryId}` : 'global';
  const existing = inflightBannerRequests.get(dedupKey);
  if (existing) return existing;

  const promise = (async () => {
    const params: Record<string, string | number> = { platform: 'mobile' };
    if (categoryId) params.category_id = categoryId;

    const res = await axios.get(`${API_URL}/banners`, {
      params,
      timeout: HTTP_TIMEOUT_MS,
    });

    const rawItems = extractBannerArray(res?.data);
    const eligible = rawItems.filter(b => isBannerEligibleForMobile(b));
    const sorted = [...eligible].sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    );

    // Persist offline cache only for the main global feed
    if (!categoryId) {
      setAsyncData(BANNERS_CACHE_KEY, {
        version: res?.data?.version ?? Date.now(),
        updatedAt: Date.now(),
        items: sorted,
      }).catch(() => {});
    }

    return sorted;
  })().finally(() => {
    inflightBannerRequests.delete(dedupKey);
  });

  inflightBannerRequests.set(dedupKey, promise);
  return promise;
}

const recordedImpressions = new Set<number>();

export async function trackBannerImpression(bannerId: number): Promise<void> {
  if (!bannerId || recordedImpressions.has(bannerId)) return;
  recordedImpressions.add(bannerId);
  try {
    const session_id = await getSessionId();
    await axios.post(
      `${API_URL}/banners/${bannerId}/impression`,
      { platform: 'mobile', session_id },
      { timeout: HTTP_TIMEOUT_MS },
    );
  } catch {
    recordedImpressions.delete(bannerId);
  }
}

export async function trackBannerClick(bannerId: number): Promise<void> {
  if (!bannerId) return;
  try {
    const session_id = await getSessionId();
    await axios.post(
      `${API_URL}/banners/${bannerId}/click`,
      { platform: 'mobile', session_id },
      { timeout: HTTP_TIMEOUT_MS },
    );
  } catch {
    // Non-blocking analytics failure
  }
}
