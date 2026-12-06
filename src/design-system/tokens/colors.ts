export const BRAND_COLORS = {
  primary: '#2563EB', // Royal Sapphire Blue
  primaryHover: '#3B82F6', // Luminous Sapphire
  primaryPressed: '#1D4ED8', // Deep Sapphire
  primaryDeep: '#1E40AF', // Rich Velvet Sapphire
  primaryLight: '#60A5FA', // Ice Sapphire Glow
  primaryTint: '#DBEAFE', // Pale Sky Tint
  primarySoft: 'rgba(37, 99, 235, 0.12)',
  primaryGlow: 'rgba(37, 99, 235, 0.35)',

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

  rose: '#FB7185', // Velvet Rose Accent
  roseDeep: '#F43F5E', // Rich Rose Coral
  roseCrimson: '#BE123C', // Deep Rose (Light contrast)
  roseSoft: 'rgba(251, 113, 133, 0.14)',

  auroraCyan: '#22D3EE', // Ice Cyan
  auroraCyanDeep: '#0891B2', // Rich Cyan
  auroraViolet: '#8B5CF6', // Royal Amethyst
  auroraIndigo: '#6366F1', // Silk Indigo
  auroraMagenta: '#E879F9', // Orchid Silk
  auroraEmerald: '#10B981', // Emerald Mint

  white: '#FFFFFF',
  lightBase: '#F5F7FC', // Silk Porcelain Base
  lightSecondary: '#EDF2FA', // Soft Mist Sapphire
  lightWarm: '#FBF8F3', // Warm Ivory Silk
  lightTintIce: '#EFF6FF',
  lightTintGold: '#FEF3C7',
  lightTintRose: '#FFF1F2',
  lightTintViolet: '#FAF5FF',
  lightTintMint: '#F0FDF4',
  lightTintTeal: '#F0FDFA',
  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate800: '#1E293B',
  slate900: '#0B1220',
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
    primarySoft: 'rgba(37, 99, 235, 0.10)',
    gold: BRAND_COLORS.gold,
    goldPressed: BRAND_COLORS.goldPressed,
    goldSoft: 'rgba(246, 196, 83, 0.18)',
    rose: BRAND_COLORS.roseDeep,
    roseSoft: 'rgba(244, 63, 94, 0.10)',
    accent: BRAND_COLORS.primary,
    accentPressed: BRAND_COLORS.primaryPressed,
    accentContrast: BRAND_COLORS.white,
    accentSoft: 'rgba(37, 99, 235, 0.10)',
    accentBorder: 'rgba(37, 99, 235, 0.24)',
    onPrimary: BRAND_COLORS.white,
    onGold: BRAND_COLORS.navy,
    navy: BRAND_COLORS.slate900,
    cyan: BRAND_COLORS.auroraCyanDeep,
    violet: BRAND_COLORS.auroraViolet,
  },
  surface: {
    base: BRAND_COLORS.lightBase,
    secondary: BRAND_COLORS.lightSecondary,
    card: BRAND_COLORS.white,
    elevated: BRAND_COLORS.white,
    floating: 'rgba(255, 255, 255, 0.96)',
    interactive: BRAND_COLORS.lightSecondary,
    selected: 'rgba(37, 99, 235, 0.10)',
    glass: 'rgba(255, 255, 255, 0.88)',
    glassStrong: 'rgba(255, 255, 255, 0.96)',
    glassBorder: 'rgba(15, 23, 42, 0.09)',
    backdrop: 'rgba(11, 18, 32, 0.48)',
    pill: 'rgba(255, 255, 255, 0.94)',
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
    screen: [BRAND_COLORS.lightBase, '#EFF4FC', BRAND_COLORS.lightWarm],
    primary: [
      BRAND_COLORS.primary,
      BRAND_COLORS.primaryHover,
      BRAND_COLORS.primaryPressed,
    ],
    gold: [BRAND_COLORS.gold, BRAND_COLORS.goldPressed],
    accent: [
      BRAND_COLORS.primary,
      BRAND_COLORS.primaryHover,
      BRAND_COLORS.auroraIndigo,
    ],
    roseGold: [BRAND_COLORS.roseDeep, BRAND_COLORS.rose, BRAND_COLORS.gold],
    aurora: [
      BRAND_COLORS.primary,
      BRAND_COLORS.auroraViolet,
      BRAND_COLORS.rose,
    ],
    heroOverlay: ['rgba(15, 23, 42, 0.16)', 'rgba(11, 18, 32, 0.86)'],
    cardGlass: ['rgba(255, 255, 255, 0.97)', 'rgba(245, 248, 254, 0.94)'],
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
