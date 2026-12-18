import { ExpiryStatus, StockStatus } from '../types/product';

const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const toNumber = (val: unknown): number => {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const parsed = parseFloat(val.trim());
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const toPositiveNumber = (val: unknown): number | null => {
  const n = toNumber(val);
  return n > 0 ? n : null;
};

export interface ResolvedProductPricing {
  sellingPrice: number;
  originalPrice: number | null;
  discountPercent: number;
  discountLabel: string | null;
}

/**
 * Resolves customer-facing selling price and optional real strikethrough MRP.
 * Retail customers receive `retail_price` when available; never fabricates fake MRP
 * and never exposes `purchase_cost`.
 */
export const resolveProductPricing = (
  product: any,
  selectedVariant?: any,
  customerRole?: string,
): ResolvedProductPricing => {
  const role = String(customerRole || 'customer').trim().toLowerCase();

  if (selectedVariant && typeof selectedVariant === 'object') {
    const variantSelling =
      toPositiveNumber(
        role === 'wholesale'
          ? selectedVariant.WholesalePrice ?? selectedVariant.wholesale_price
          : role === 'dealer'
          ? selectedVariant.DealerPrice ?? selectedVariant.dealer_price
          : undefined,
      ) ??
      toPositiveNumber(selectedVariant.RetailPrice ?? selectedVariant.retail_price) ??
      toNumber(selectedVariant.Price ?? selectedVariant.price);

    const variantMrp =
      toPositiveNumber(selectedVariant.Mrp ?? selectedVariant.mrp) ??
      toPositiveNumber(selectedVariant.compare_at_price) ??
      toPositiveNumber(selectedVariant.Price ?? selectedVariant.price);

    const originalPrice =
      variantMrp != null && variantMrp > variantSelling ? variantMrp : null;
    const discountPercent =
      originalPrice != null && variantSelling > 0
        ? Math.round(((originalPrice - variantSelling) / originalPrice) * 100)
        : 0;

    return {
      sellingPrice: variantSelling,
      originalPrice,
      discountPercent,
      discountLabel: discountPercent > 0 ? `${discountPercent}% OFF` : null,
    };
  }

  const retailCandidate = toPositiveNumber(product?.retail_price);
  const wholesaleCandidate = toPositiveNumber(product?.wholesale_price);
  const dealerCandidate = toPositiveNumber(product?.dealer_price);
  const listCandidate = toPositiveNumber(
    product?.price ?? product?.selling_price ?? product?.Price,
  );

  let sellingPrice = 0;
  if (role === 'wholesale' && wholesaleCandidate != null) {
    sellingPrice = wholesaleCandidate;
  } else if (role === 'dealer' && dealerCandidate != null) {
    sellingPrice = dealerCandidate;
  } else {
    sellingPrice =
      retailCandidate ??
      listCandidate ??
      toNumber(product?.price ?? product?.selling_price ?? product?.Price ?? 0);
  }

  const explicitCompare =
    toPositiveNumber(product?.compare_at_price) ??
    toPositiveNumber(product?.mrp ?? product?.Mrp) ??
    toPositiveNumber(product?.originalPrice);

  let originalPrice: number | null = null;
  if (explicitCompare != null && explicitCompare > sellingPrice) {
    originalPrice = explicitCompare;
  } else if (listCandidate != null && listCandidate > sellingPrice) {
    originalPrice = listCandidate;
  }

  const discountPercent =
    originalPrice != null && sellingPrice > 0
      ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
      : 0;

  return {
    sellingPrice,
    originalPrice,
    discountPercent,
    discountLabel: discountPercent > 0 ? `${discountPercent}% OFF` : null,
  };
};

export interface ResolvedProductStock {
  quantity: number;
  productQuantity: number;
  unit: string;
  status: StockStatus;
  label: string;
  formattedQty: string;
  canPurchase: boolean;
}

export const resolveDefaultVariant = (product: any): any => {
  if (!product) return undefined;
  if (product.selectedVariant && typeof product.selectedVariant === 'object') {
    return product.selectedVariant;
  }
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length === 0) return undefined;
  return (
    variants.find((v: any) => {
      const rawStock = v?.Stock ?? v?.stock ?? v?.stock_in_hand;
      if (rawStock === undefined || rawStock === null || rawStock === '') {
        return true;
      }
      return toNumber(rawStock) > 0;
    }) || variants[0]
  );
};

/**
 * Resolves live stock using `selectedVariant.Stock` for variant products when a
 * variant is selected, or `stock_in_hand` (with `stock` fallback) at product level.
 * Never sums product-level stock and variant stock together.
 */
export const resolveProductStock = (
  product: any,
  selectedVariant?: any,
): ResolvedProductStock => {
  const unit = String(
    product?.base_unit ?? product?.unit ?? product?.weight ?? '',
  ).trim();
  const productRaw =
    product?.stock_in_hand != null ? product.stock_in_hand : product?.stock;
  const productQuantity = Math.max(0, Math.floor(toNumber(productRaw)));

  const isVariantType = product?.product_type === 'variant';
  const hasVariants =
    Array.isArray(product?.variants) && product.variants.length > 0;

  const rawQty =
    isVariantType && selectedVariant
      ? selectedVariant.Stock ?? selectedVariant.stock ?? 0
      : isVariantType && hasVariants
      ? Math.max(
          ...product.variants.map((v: any) =>
            Math.max(0, Math.floor(toNumber(v?.Stock ?? v?.stock ?? 0))),
          ),
        )
      : productRaw ?? 0;

  const quantity = Math.max(0, Math.floor(toNumber(rawQty)));

  const criticalThreshold =
    product?.critical_stock_threshold != null
      ? toNumber(product.critical_stock_threshold)
      : null;
  const lowThreshold =
    product?.low_stock_threshold != null
      ? toNumber(product.low_stock_threshold)
      : null;

  let status: StockStatus = 'in_stock';
  let label = 'In Stock';

  if (quantity <= 0) {
    status = 'out_of_stock';
    label = 'Out of Stock';
  } else if (criticalThreshold != null && quantity <= criticalThreshold) {
    status = 'critical_stock';
    label = 'Critical Stock';
  } else if (lowThreshold != null && quantity <= lowThreshold) {
    status = 'low_stock';
    label = 'Low Stock';
  }

  const formattedQty = unit ? `${quantity} ${unit}` : `${quantity}`;

  return {
    quantity,
    productQuantity,
    unit,
    status,
    label,
    formattedQty,
    canPurchase: quantity > 0,
  };
};

interface CalendarDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

const parseCalendarDateParts = (raw: unknown): CalendarDateParts | null => {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Avoid UTC-to-local date shifting on YYYY-MM-DD (or YYYY-MM-DDTHH:mm...)
  const isoPrefixMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/.exec(trimmed);
  if (isoPrefixMatch) {
    const year = Number(isoPrefixMatch[1]);
    const month = Number(isoPrefixMatch[2]);
    const day = Number(isoPrefixMatch[3]);
    if (
      Number.isInteger(year) &&
      Number.isInteger(month) &&
      Number.isInteger(day) &&
      month >= 1 &&
      month <= 12 &&
      day >= 1 &&
      day <= 31
    ) {
      const check = new Date(year, month - 1, day);
      if (
        check.getFullYear() === year &&
        check.getMonth() === month - 1 &&
        check.getDate() === day
      ) {
        return { year, month, day };
      }
    }
    return null;
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return null;
  return {
    year: parsed.getFullYear(),
    month: parsed.getMonth() + 1,
    day: parsed.getDate(),
  };
};

/**
 * Formats an API date string as `DD Mon YYYY` (e.g. `17 Dec 2026`, `07 Dec 2026`)
 * without timezone-induced day shifting. Returns null for null/invalid dates.
 */
export const formatProductDate = (raw: unknown): string | null => {
  const parts = parseCalendarDateParts(raw);
  if (!parts) return null;
  const dd = String(parts.day).padStart(2, '0');
  const mon = MONTH_ABBR[parts.month - 1];
  return `${dd} ${mon} ${parts.year}`;
};

export interface ExpiryInfo {
  formatted: string | null;
  status: ExpiryStatus;
  badgeLabel: string | null;
  daysRemaining: number | null;
}

export const getExpiryInfo = (
  rawExpiry: unknown,
  nowDate: Date = new Date(),
): ExpiryInfo => {
  const parts = parseCalendarDateParts(rawExpiry);
  if (!parts) {
    return {
      formatted: null,
      status: 'none',
      badgeLabel: null,
      daysRemaining: null,
    };
  }
  const formatted = formatProductDate(rawExpiry);
  const expiryDay = new Date(parts.year, parts.month - 1, parts.day);
  const today = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
  );
  const diffDays = Math.round(
    (expiryDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) {
    return {
      formatted,
      status: 'expired',
      badgeLabel: 'Expired',
      daysRemaining: diffDays,
    };
  }
  if (diffDays <= 14) {
    return {
      formatted,
      status: 'expiring_soon',
      badgeLabel: 'Expiring Soon',
      daysRemaining: diffDays,
    };
  }
  return {
    formatted,
    status: 'valid',
    badgeLabel: null,
    daysRemaining: diffDays,
  };
};

export const resolveProductRating = (
  product: any,
): { value: number; formatted: string; reviewCount: number | null } | null => {
  const raw =
    product?.rating ?? product?.avg_rating ?? product?.average_rating ?? null;
  if (raw == null || raw === '') return null;
  const n = toNumber(raw);
  if (!(n > 0)) return null;
  const reviewRaw = product?.review_count ?? product?.reviewCount ?? null;
  const reviewCount =
    reviewRaw != null && toNumber(reviewRaw) > 0
      ? Math.floor(toNumber(reviewRaw))
      : null;
  return {
    value: n,
    formatted: n.toFixed(1),
    reviewCount,
  };
};
