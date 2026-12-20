import Defaults from '../../config';

// Zero static stock image fallbacks: missing backend media renders clean design-system placeholders
export const CATEGORY_FALLBACKS: Record<string, string> = {};

export const PRODUCT_FALLBACKS: Record<string, string> = {};

export const getFallbackImage = (
  _name: string = '',
  _type: 'category' | 'product' = 'product',
  _category: string = '',
): string => '';

const SAFE_DATA_IMAGE_RE =
  /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

const LOCAL_HOST_RE =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?(\/|$)/i;

const VIDEO_EXT_OR_PATH_RE =
  /(\.(mp4|mov|m4v|webm|avi|mkv|3gp|m3u8)(\?|#|$)|\/(uploads\/videos|videos)\/)/i;

const FALLBACK_URL_SET = new Set<string>([
  ...Object.values(CATEGORY_FALLBACKS),
  ...Object.values(PRODUCT_FALLBACKS),
]);

export const isFallbackImageUrl = (uri?: string | null): boolean =>
  Boolean(uri && FALLBACK_URL_SET.has(String(uri).trim()));

export const isVideoUrl = (raw?: unknown): boolean => {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || /^data:image/i.test(trimmed)) return false;
  return VIDEO_EXT_OR_PATH_RE.test(trimmed);
};

const isInvalidImageToken = (raw: string): boolean => {
  const clean = raw.replace(/^["']|["']$/g, '').trim();
  const lower = clean.toLowerCase();
  return (
    !clean ||
    lower === 'undefined' ||
    lower === 'null' ||
    lower === 'nan' ||
    lower === 'false' ||
    lower === 'none' ||
    clean === '[object Object]'
  );
};

const shouldSplitCommaList = (trimmed: string): boolean => {
  if (!trimmed.includes(',') || /^data:image/i.test(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) return true;
  return /,\s*(https?:\/\/|\/)/i.test(trimmed);
};

const isVideoObject = (obj: Record<string, unknown>): boolean => {
  const kind = String(
    obj.type ?? obj.kind ?? obj.mediaType ?? obj.media_type ?? '',
  )
    .trim()
    .toLowerCase();
  const mime = String(obj.mimeType ?? obj.mimetype ?? obj.contentType ?? '')
    .trim()
    .toLowerCase();
  return kind === 'video' || mime.startsWith('video/');
};

export const collectRawImageInputs = (img: unknown): string[] => {
  if (!img) return [];
  if (typeof img === 'string') {
    const trimmed = img.trim();
    if (!trimmed) return [];
    if (
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('{') && trimmed.endsWith('}'))
    ) {
      try {
        return collectRawImageInputs(JSON.parse(trimmed));
      } catch {
        return isInvalidImageToken(trimmed) ? [] : [trimmed];
      }
    }
    if (shouldSplitCommaList(trimmed)) {
      return trimmed
        .split(',')
        .map(part => part.trim())
        .filter(part => !isInvalidImageToken(part));
    }
    return isInvalidImageToken(trimmed) ? [] : [trimmed];
  }
  if (Array.isArray(img)) {
    const collected: string[] = [];
    for (const entry of img) {
      collected.push(...collectRawImageInputs(entry));
    }
    return collected;
  }
  if (typeof img === 'object') {
    const obj = img as Record<string, unknown>;
    if (isVideoObject(obj)) return [];
    const candidates = [
      obj.url,
      obj.uri,
      obj.secure_url,
      obj.imageUrl,
      obj.image_url,
      obj.ImagePath,
      obj.imagePath,
      obj.ImageName,
      obj.image,
      obj.Image,
      obj.ProductImage,
      obj.primary_image,
      obj.main_image,
      obj.Images,
      obj.images,
      obj.Original,
      obj.Medium,
      obj.path,
      obj.src,
      obj.location,
      obj.thumbnail,
      obj.photo,
      obj.file,
      obj.fileUrl,
      obj.file_url,
      obj.mediaUrl,
      obj.media_url,
    ];
    for (const candidate of candidates) {
      const found = collectRawImageInputs(candidate);
      if (found.length > 0) return found;
    }
    return [];
  }
  return [];
};

export const collectRawVideoInputs = (video: unknown): string[] => {
  if (!video) return [];
  if (typeof video === 'string') {
    const trimmed = video.trim();
    if (!trimmed) return [];
    if (
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('{') && trimmed.endsWith('}'))
    ) {
      try {
        return collectRawVideoInputs(JSON.parse(trimmed));
      } catch {
        return isInvalidImageToken(trimmed) ? [] : [trimmed];
      }
    }
    if (shouldSplitCommaList(trimmed)) {
      return trimmed
        .split(',')
        .map(part => part.trim())
        .filter(part => !isInvalidImageToken(part));
    }
    return isInvalidImageToken(trimmed) ? [] : [trimmed];
  }
  if (Array.isArray(video)) {
    const collected: string[] = [];
    for (const entry of video) {
      collected.push(...collectRawVideoInputs(entry));
    }
    return collected;
  }
  if (typeof video === 'object') {
    const obj = video as Record<string, unknown>;
    const candidates = [
      obj.video,
      obj.Video,
      obj.Videos,
      obj.videoUrl,
      obj.VideoUrl,
      obj.video_url,
      obj.VideoPath,
      obj.videoPath,
      obj.video_path,
      obj.VideoName,
      obj.url,
      obj.uri,
      obj.secure_url,
      obj.path,
      obj.src,
      obj.location,
      obj.file,
      obj.fileUrl,
      obj.file_url,
      obj.mediaUrl,
      obj.media_url,
    ];
    for (const candidate of candidates) {
      const found = collectRawVideoInputs(candidate);
      if (found.length > 0) return found;
    }
    return [];
  }
  return [];
};

export const buildVideoUrl = (videoInput?: unknown): string | null => {
  const items = collectRawVideoInputs(videoInput);
  const rawStr = (items[0] || '').replace(/^["']|["']$/g, '').trim();
  if (isInvalidImageToken(rawStr)) {
    return null;
  }

  let cleaned = rawStr.replace(/\\/g, '/').trim();
  if (/^(javascript|vbscript|file|data):/i.test(cleaned)) {
    return null;
  }
  cleaned = cleaned.replace(/ /g, '%20');
  if (cleaned.startsWith('//')) {
    return `https:${cleaned}`;
  }
  if (cleaned.startsWith('https://')) {
    return cleaned;
  }
  if (cleaned.startsWith('http://')) {
    return LOCAL_HOST_RE.test(cleaned)
      ? cleaned
      : cleaned.replace(/^http:\/\//i, 'https://');
  }

  cleaned = cleaned.replace(/^\/+/, '');
  const baseUrl = (Defaults?.apis?.baseUrl || '').replace(/\/+$/, '');
  return baseUrl ? `${baseUrl}/${cleaned}` : `/${cleaned}`;
};

const normalizeMediaDedupKey = (uri: string): string => {
  const trimmed = (uri || '').trim();
  if (!trimmed) return '';
  if (/^data:/i.test(trimmed)) return trimmed;
  const withoutHashQuery = trimmed.split('#')[0].split('?')[0].trim();
  return withoutHashQuery
    .replace(/^https?:\/\//i, '')
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
};

const dedupeMediaUrls = (urls: string[]): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const url of urls) {
    if (!url) continue;
    const key = normalizeMediaDedupKey(url);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(url);
  }
  return out;
};

export const buildVideoGallery = (sources: unknown[]): string[] => {
  const rawInputs: string[] = [];
  for (const src of sources) {
    rawInputs.push(...collectRawVideoInputs(src));
  }
  return dedupeMediaUrls(
    rawInputs
      .filter(raw => !isInvalidImageToken(raw))
      .map(raw => buildVideoUrl(raw))
      .filter((u): u is string => Boolean(u)),
  );
};

const extractRawImageInput = (img: unknown): string => {
  const items = collectRawImageInputs(img);
  return items.length > 0 ? items[0] : '';
};

export const buildImageUrl = (
  img?: unknown,
  name?: string,
  type: 'category' | 'product' = 'product',
  category?: string,
): string => {
  const rawStr = extractRawImageInput(img).replace(/^["']|["']$/g, '').trim();
  if (isInvalidImageToken(rawStr) || isVideoUrl(rawStr)) {
    return getFallbackImage(name, type, category);
  }

  let cleaned = rawStr.replace(/\\/g, '/').trim();
  if (/^data:image/i.test(cleaned)) {
    return SAFE_DATA_IMAGE_RE.test(cleaned)
      ? cleaned
      : getFallbackImage(name, type, category);
  }
  if (/^(javascript|vbscript|file|data):/i.test(cleaned)) {
    return getFallbackImage(name, type, category);
  }
  cleaned = cleaned.replace(/ /g, '%20');
  if (cleaned.startsWith('//')) {
    return `https:${cleaned}`;
  }
  if (cleaned.startsWith('https://')) {
    return cleaned;
  }
  if (cleaned.startsWith('http://')) {
    // Android network_security_config blocks remote cleartext even in dev; keep local emulator hosts only
    return LOCAL_HOST_RE.test(cleaned)
      ? cleaned
      : cleaned.replace(/^http:\/\//i, 'https://');
  }

  cleaned = cleaned.replace(/^\/+/, '');
  const baseUrl = (Defaults?.apis?.baseUrl || '').replace(/\/+$/, '');
  const imagePrefix = (Defaults?.apis?.imageUrl || '')
    .replace(/^\/+|\/+$/g, '');

  // If backend returns a bare filename without folder prefix, route through Defaults.apis.imageUrl
  if (!cleaned.includes('/') && imagePrefix) {
    return baseUrl
      ? `${baseUrl}/${imagePrefix}/${cleaned}`
      : `/${imagePrefix}/${cleaned}`;
  }

  return baseUrl ? `${baseUrl}/${cleaned}` : cleaned;
};

export const getUniqueProductImages = (product: any): string[] => {
  if (!product || typeof product !== 'object') return [];
  const rawInputs: string[] = [];
  const primarySources: unknown[] = [
    product.image,
    product.imageUrl,
    product.image_url,
    product.ImagePath,
    product.images,
    product.ProductImages,
    product.productImages,
    product.imageGallery,
    product.multi_images,
    product.gallery,
    product.product_images,
    product.photos,
  ];
  for (const src of primarySources) {
    rawInputs.push(...collectRawImageInputs(src));
  }
  return dedupeMediaUrls(
    rawInputs
      .filter(raw => !isInvalidImageToken(raw) && !isVideoUrl(raw))
      .map(raw => buildImageUrl(raw, product.name, 'product', product.category))
      .filter(uri => Boolean(uri) && !isFallbackImageUrl(uri)),
  );
};

export const buildImageGallery = (
  sources: unknown[],
  name?: string,
  type: 'category' | 'product' = 'product',
  category?: string,
): string[] => {
  const rawInputs: string[] = [];
  for (const src of sources) {
    rawInputs.push(...collectRawImageInputs(src));
  }
  const resolved = dedupeMediaUrls(
    rawInputs
      .filter(raw => !isInvalidImageToken(raw) && !isVideoUrl(raw))
      .map(raw => buildImageUrl(raw, name, type, category))
      .filter(Boolean),
  );
  const realImages = resolved.filter(uri => !isFallbackImageUrl(uri));
  if (realImages.length > 0) {
    return realImages;
  }
  if (resolved.length === 0) {
    return [];
  }
  return resolved;
};
