export const BRAND_COLORS = {
  primary: '#1E3A8A', // Deep Royal Brand Accent (PDF Spec)
  primaryHover: '#254AB0', // Luminous Royal Blue
  primaryPressed: '#172E6E', // Deep Velvet Royal
  primaryDeep: '#132559', // Rich Midnight Royal
  primaryLight: '#60A5FA', // Ice Sapphire Glow
  primaryTint: '#EFF6FF', // Pale Royal Soft Tint Surface (PDF Spec)
  primarySoft: 'rgba(30, 58, 138, 0.10)',
  primaryGlow: 'rgba(30, 58, 138, 0.30)',

  navy: '#040814', // Obsidian Midnight Base
  navyLight: '#091124', // Deep Sapphire Night
  navySurface: '#0D1730', // Midnight Glass Card
  navyElevated: '#132040', // Elevated Sapphire Card

  gold: '#F5C451', // Champagne Gold
  goldChampagne: '#FDE68A', // Soft Champagne Silk
  goldPressed: '#D97706', // Rich Burnished Amber Gold
  goldDeep: '#9A5B04', // High-Contrast Antique Gold (Light Mode AA+)
  goldSoft: 'rgba(245, 196, 81, 0.16)',
  goldGlow: 'rgba(245, 196, 81, 0.34)',

  rose: '#B91C1C', // Rich Crimson Accent (PDF Main Course / Non-Veg)
  roseDeep: '#991B1B', // Deep Crimson
  roseCrimson: '#7F1D1D', // High-Contrast Crimson
  roseSoft: 'rgba(185, 28, 28, 0.12)',

  auroraCyan: '#0369A1', // Ocean Sapphire (PDF Beverages)
  auroraCyanDeep: '#075985', // Rich Ocean Sapphire
  auroraViolet: '#7E22CE', // Royal Plum (PDF Desserts)
  auroraIndigo: '#1E3A8A', // Deep Royal Indigo
  auroraMagenta: '#E879F9', // Orchid Silk
  auroraEmerald: '#15803D', // Botanical Emerald (PDF Healthy / Veg)
  auroraTeal: '#0F766E', // Deep Teal (PDF Combos & Offers)

  white: '#FFFFFF',
  lightBase: '#F8FAFC', // Global Light Canvas (PDF Spec)
  lightSecondary: '#F1F5F9', // Soft Neutral Surface
  lightWarm: '#F8FAFC', // Consistent Neutral Canvas
  lightTintIce: '#EFF6FF', // Brand Soft Tint (PDF Spec)
  lightTintGold: '#FFFBEB', // Starters Soft Tint (PDF Spec)
  lightTintRose: '#FEF2F2', // Main Course Soft Tint (PDF Spec)
  lightTintViolet: '#FAF5FF', // Desserts Soft Tint (PDF Spec)
  lightTintMint: '#F0FDF4', // Fresh & Healthy Soft Tint (PDF Spec)
  lightTintTeal: '#F0FDFA', // Combos & Offers Soft Tint (PDF Spec)
  lightTintOcean: '#F0F9FF', // Beverages Soft Tint (PDF Spec)
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1E293B',
  slate900: '#0F172A', // Deep Obsidian Text (PDF Spec)
  slateMuted: '#829AB8',
} as const;

export const SEMANTIC_COLORS = {
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.14)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  error: '#EF4444',
  errorSoft: 'rgba(239, 68, 68, 0.14)',
  info: '#3B82F6',
  infoSoft: 'rgba(59, 130, 246, 0.14)',
} as const;

export interface CategoryColorToken {
  key: string;
  label: string;
  accent: string;
  soft: string;
}

/**
 * Premium Color Pattern & Category Color Matrix (80% neutral / 15% brand / 5% category accent)
 */
export const CATEGORY_COLORS: Record<string, CategoryColorToken> = {
  canvas: {
    key: 'canvas',
    label: 'Global Canvas & Text',
    accent: '#0F172A',
    soft: '#F8FAFC',
  },
  brand: {
    key: 'brand',
    label: 'Brand / Primary Action',
    accent: '#1E3A8A',
    soft: '#EFF6FF',
  },
  starters: {
    key: 'starters',
    label: 'Starters & Appetizers',
    accent: '#D97706',
    soft: '#FFFBEB',
  },
  mains: {
    key: 'mains',
    label: 'Main Course / Signature',
    accent: '#B91C1C',
    soft: '#FEF2F2',
  },
  healthy: {
    key: 'healthy',
    label: 'Fresh & Healthy / Salads',
    accent: '#15803D',
    soft: '#F0FDF4',
  },
  beverages: {
    key: 'beverages',
    label: 'Beverages & Cold Brews',
    accent: '#0369A1',
    soft: '#F0F9FF',
  },
  desserts: {
    key: 'desserts',
    label: 'Desserts & Bakery',
    accent: '#7E22CE',
    soft: '#FAF5FF',
  },
  combos: {
    key: 'combos',
    label: 'Combos & Offers',
    accent: '#0F766E',
    soft: '#F0FDFA',
  },
} as const;

export const DIETARY_COLORS = {
  veg: '#15803D',
  vegSoft: '#F0FDF4',
  nonVeg: '#B91C1C',
  nonVegSoft: '#FEF2F2',
  white: '#FFFFFF',
} as const;

/**
 * Maps any category or product label to its harmonious category accent + soft tint surface.
 */
export function resolveCategoryAccent(categoryName?: string | null): CategoryColorToken {
  const normalized = String(categoryName || '').trim().toLowerCase();
  if (!normalized) return CATEGORY_COLORS.brand;

  if (/(starter|appetizer|snack|chaat|fries|crispy|tikka|wings|bite)/.test(normalized)) {
    return CATEGORY_COLORS.starters;
  }
  if (/(main|signature|entree|curry|biryani|rice|noodle|pasta|pizza|burger|meat|chicken|mutton|fish|seafood|non[- ]?veg|grill|roast|egg)/.test(normalized)) {
    return CATEGORY_COLORS.mains;
  }
  if (/(fresh|healthy|salad|green|bowl|organic|veg|vegetable|fruit|sprout|grocery|produce|dal|paneer)/.test(normalized)) {
    return CATEGORY_COLORS.healthy;
  }
  if (/(beverage|drink|juice|shake|coffee|tea|brew|mocktail|soda|smoothie|milk|water|cola)/.test(normalized)) {
    return CATEGORY_COLORS.beverages;
  }
  if (/(dessert|bakery|cake|pastry|sweet|ice ?cream|chocolate|cookie|mithai|donut|bread|biscuit)/.test(normalized)) {
    return CATEGORY_COLORS.desserts;
  }
  if (/(combo|offer|deal|bundle|value|pack|family|meal|special|discount|promo)/.test(normalized)) {
    return CATEGORY_COLORS.combos;
  }
  return CATEGORY_COLORS.brand;
}

export interface ThemeColors {
  brand: {
    primary: string;
    primaryPressed: string;
    primaryHover: string;
    primarySoft: string;
    gold: string;
    goldPressed: string;
    goldSoft: string;
    rose: string;
    roseSoft: string;
    accent: string;
    accentPressed: string;
    accentContrast: string;
    accentSoft: string;
    accentBorder: string;
    onPrimary: string;
    onGold: string;
    navy: string;
    cyan: string;
    violet: string;
  };
  surface: {
    base: string;
    secondary: string;
    card: string;
    elevated: string;
    floating: string;
    interactive: string;
    selected: string;
    glass: string;
    glassStrong: string;
    glassBorder: string;
    backdrop: string;
    pill: string;
    muted: string;
  };
  content: {
    primary: string;
    secondary: string;
    tertiary: string;
    disabled: string;
    inverse: string;
    brand: string;
    gold: string;
    rose: string;
  };
  border: {
    subtle: string;
    default: string;
    strong: string;
    focus: string;
    gold: string;
  };
  semantic: {
    success: string;
    successSoft: string;
    warning: string;
    warningSoft: string;
    error: string;
    errorSoft: string;
    info: string;
    infoSoft: string;
  };
  gradients: {
    screen: [string, string, string];
    primary: [string, string, string];
    gold: [string, string];
    accent: [string, string, string];
    roseGold: [string, string, string];
    aurora: [string, string, string];
    heroOverlay: [string, string];
    cardGlass: [string, string];
  };
}

export const LIGHT_THEME_COLORS: ThemeColors = {
  brand: {
    primary: BRAND_COLORS.primary,
    primaryPressed: BRAND_COLORS.primaryPressed,
    primaryHover: BRAND_COLORS.primaryHover,
    primarySoft: 'rgba(30, 58, 138, 0.10)',
    gold: BRAND_COLORS.gold,
    goldPressed: BRAND_COLORS.goldPressed,
    goldSoft: 'rgba(217, 119, 6, 0.14)',
    rose: BRAND_COLORS.rose,
    roseSoft: 'rgba(185, 28, 28, 0.10)',
    accent: BRAND_COLORS.primary,
    accentPressed: BRAND_COLORS.primaryPressed,
    accentContrast: BRAND_COLORS.white,
    accentSoft: 'rgba(30, 58, 138, 0.10)',
    accentBorder: 'rgba(30, 58, 138, 0.24)',
    onPrimary: BRAND_COLORS.white,
    onGold: BRAND_COLORS.navy,
    navy: BRAND_COLORS.slate900,
    cyan: BRAND_COLORS.auroraCyan,
    violet: BRAND_COLORS.auroraViolet,
  },
  surface: {
    base: BRAND_COLORS.lightBase,
    secondary: BRAND_COLORS.lightSecondary,
    card: BRAND_COLORS.white,
    elevated: BRAND_COLORS.white,
    floating: 'rgba(255, 255, 255, 0.96)',
    interactive: BRAND_COLORS.lightSecondary,
    selected: BRAND_COLORS.lightTintIce,
    glass: 'rgba(255, 255, 255, 0.90)',
    glassStrong: 'rgba(255, 255, 255, 0.98)',
    glassBorder: 'rgba(15, 23, 42, 0.09)',
    backdrop: 'rgba(15, 23, 42, 0.48)',
    pill: 'rgba(255, 255, 255, 0.96)',
    muted: BRAND_COLORS.slate100,
  },
  content: {
    primary: BRAND_COLORS.slate900,
    secondary: BRAND_COLORS.slate600,
    tertiary: BRAND_COLORS.slate500,
    disabled: BRAND_COLORS.slate300,
    inverse: BRAND_COLORS.white,
    brand: BRAND_COLORS.primary,
    gold: BRAND_COLORS.goldDeep,
    rose: BRAND_COLORS.roseCrimson,
  },
  border: {
    subtle: 'rgba(15, 23, 42, 0.06)',
    default: 'rgba(15, 23, 42, 0.10)',
    strong: 'rgba(15, 23, 42, 0.18)',
    focus: BRAND_COLORS.primary,
    gold: 'rgba(217, 119, 6, 0.36)',
  },
  semantic: SEMANTIC_COLORS,
  gradients: {
    screen: [BRAND_COLORS.lightBase, '#F1F5F9', BRAND_COLORS.lightBase],
    primary: [
      BRAND_COLORS.primary,
      BRAND_COLORS.primaryHover,
      BRAND_COLORS.primaryPressed,
    ],
    gold: ['#F59E0B', BRAND_COLORS.goldPressed],
    accent: [
      BRAND_COLORS.primary,
      BRAND_COLORS.primaryHover,
      BRAND_COLORS.primaryPressed,
    ],
    roseGold: [BRAND_COLORS.rose, '#DC2626', BRAND_COLORS.goldPressed],
    aurora: [
      BRAND_COLORS.primary,
      BRAND_COLORS.auroraViolet,
      BRAND_COLORS.auroraTeal,
    ],
    heroOverlay: ['rgba(15, 23, 42, 0.16)', 'rgba(15, 23, 42, 0.86)'],
    cardGlass: ['rgba(255, 255, 255, 0.98)', 'rgba(248, 250, 252, 0.95)'],
  },
};

export const DARK_THEME_COLORS: ThemeColors = {
  brand: {
    primary: BRAND_COLORS.primaryHover,
    primaryPressed: BRAND_COLORS.primary,
    primaryHover: BRAND_COLORS.primaryLight,
    primarySoft: 'rgba(59, 130, 246, 0.18)',
    gold: BRAND_COLORS.gold,
    goldPressed: BRAND_COLORS.goldPressed,
    goldSoft: 'rgba(245, 196, 81, 0.18)',
    rose: BRAND_COLORS.rose,
    roseSoft: 'rgba(251, 113, 133, 0.16)',
    accent: BRAND_COLORS.gold,
    accentPressed: BRAND_COLORS.goldPressed,
    accentContrast: BRAND_COLORS.navy,
    accentSoft: 'rgba(245, 196, 81, 0.16)',
    accentBorder: 'rgba(245, 196, 81, 0.40)',
    onPrimary: BRAND_COLORS.white,
    onGold: BRAND_COLORS.navy,
    navy: BRAND_COLORS.navy,
    cyan: BRAND_COLORS.auroraCyan,
    violet: BRAND_COLORS.auroraViolet,
  },
  surface: {
    base: BRAND_COLORS.navy,
    secondary: BRAND_COLORS.navyLight,
    card: BRAND_COLORS.navySurface,
    elevated: BRAND_COLORS.navyElevated,
    floating: 'rgba(13, 23, 48, 0.94)',
    interactive: 'rgba(255, 255, 255, 0.08)',
    selected: 'rgba(59, 130, 246, 0.24)',
    glass: 'rgba(13, 23, 48, 0.84)',
    glassStrong: 'rgba(17, 29, 58, 0.94)',
    glassBorder: 'rgba(148, 163, 184, 0.16)',
    backdrop: 'rgba(4, 8, 20, 0.76)',
    pill: 'rgba(17, 29, 58, 0.92)',
    muted: 'rgba(255, 255, 255, 0.08)',
  },
  content: {
    primary: BRAND_COLORS.slate50,
    secondary: '#CBD5E1',
    tertiary: '#8B9BB4',
    disabled: BRAND_COLORS.slate600,
    inverse: BRAND_COLORS.navy,
    brand: BRAND_COLORS.primaryLight,
    gold: BRAND_COLORS.gold,
    rose: BRAND_COLORS.rose,
  },
  border: {
    subtle: 'rgba(148, 163, 184, 0.08)',
    default: 'rgba(148, 163, 184, 0.16)',
    strong: 'rgba(148, 163, 184, 0.26)',
    focus: BRAND_COLORS.primaryLight,
    gold: 'rgba(245, 196, 81, 0.44)',
  },
  semantic: SEMANTIC_COLORS,
  gradients: {
    screen: [BRAND_COLORS.navy, BRAND_COLORS.navyLight, '#0F1A36'],
    primary: [
      BRAND_COLORS.primaryHover,
      BRAND_COLORS.primary,
      BRAND_COLORS.primaryPressed,
    ],
    gold: ['#F8D889', BRAND_COLORS.goldPressed],
    accent: [
      BRAND_COLORS.goldChampagne,
      BRAND_COLORS.gold,
      BRAND_COLORS.goldPressed,
    ],
    roseGold: [BRAND_COLORS.roseDeep, BRAND_COLORS.rose, BRAND_COLORS.gold],
    aurora: [
      BRAND_COLORS.primaryHover,
      BRAND_COLORS.auroraViolet,
      BRAND_COLORS.gold,
    ],
    heroOverlay: ['rgba(4, 8, 20, 0.18)', 'rgba(4, 8, 20, 0.92)'],
    cardGlass: ['rgba(17, 29, 58, 0.90)', 'rgba(9, 17, 36, 0.94)'],
  },
};
