import { Dimensions, PixelRatio } from 'react-native';
import {
  BRAND_COLORS,
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
} from '../design-system/tokens/colors';

const getDims = () => Dimensions.get('window');

const baseWidth = 390;
const baseHeight = 844;

export const responsiveWidth = (size: number) => {
  const { width } = getDims();
  return (Math.min(width, 600) / baseWidth) * size;
};

export const responsiveHeight = (size: number) => {
  const { height } = getDims();
  return (height / baseHeight) * size;
};

export const scaleFont = (size: number) => {
  const { width, height } = getDims();
  const shortSide = Math.min(width, height);
  // Clamp scaling so text never shrinks unreadably on small devices or blows up on tablets
  const scale = Math.max(0.88, Math.min(shortSide / baseWidth, 1.22));
  return Math.round(PixelRatio.roundToNearestPixel(size * scale));
};

export const getGridColumns = () => {
  const { width } = getDims();
  if (width >= 1024) return 4;
  if (width >= 600) return 3;
  return 2;
};

/* -------------------------------------------------------------------------- */
/*             LUXURY SAPPHIRE & CHAMPAGNE GOLD DESIGN SYSTEM                 */
/* -------------------------------------------------------------------------- */
export const LIQUID_GLASS_THEME = {
  colors: {
    primaryBlue: BRAND_COLORS.primary,
    darkBlue: BRAND_COLORS.primaryDeep,
    deepNavy: BRAND_COLORS.navy,
    lightBlue: BRAND_COLORS.primaryTint,
    accentYellow: BRAND_COLORS.gold,
    gold: BRAND_COLORS.goldPressed,
    rose: BRAND_COLORS.rose,
    slateGray: BRAND_COLORS.slate500,
    primary: BRAND_COLORS.primary,
    accent: BRAND_COLORS.gold,
    textPrimary: BRAND_COLORS.slate900,
    textSecondary: BRAND_COLORS.slate600,

    backgroundLight: BRAND_COLORS.lightBase,
    backgroundDark: BRAND_COLORS.navy,
    background: BRAND_COLORS.lightBase,
    backgroundGradient: [
      BRAND_COLORS.primary,
      BRAND_COLORS.primaryPressed,
      BRAND_COLORS.navy,
    ],

    headerYellow: LIGHT_THEME_COLORS.gradients.gold,
    headerBlue: [BRAND_COLORS.primary, BRAND_COLORS.primaryPressed],

    glassWhite: 'rgba(255, 255, 255, 0.92)',
    glassWhiteSoft: 'rgba(255, 255, 255, 0.78)',
    glassBlue: 'rgba(37, 99, 235, 0.95)',
    glassBlueSoft: 'rgba(37, 99, 235, 0.14)',
    glassBorder: 'rgba(255, 255, 255, 0.45)',
    cardBorder: 'rgba(246, 196, 83, 0.30)',

    textDark: BRAND_COLORS.slate900,
    textLight: BRAND_COLORS.white,
    textMuted: BRAND_COLORS.slate500,

    categoryColors: [
      { bg: BRAND_COLORS.lightTintIce, border: '#BFDBFE' },
      { bg: BRAND_COLORS.lightTintGold, border: BRAND_COLORS.goldChampagne },
      { bg: BRAND_COLORS.lightTintRose, border: '#FECDD3' },
      { bg: BRAND_COLORS.lightTintViolet, border: '#E9D5FF' },
      { bg: BRAND_COLORS.lightTintMint, border: '#BBF7D0' },
      { bg: BRAND_COLORS.lightTintTeal, border: '#99F6E4' },
    ],

    productBgColors: [
      BRAND_COLORS.lightTintIce,
      BRAND_COLORS.lightTintGold,
      BRAND_COLORS.lightTintRose,
      BRAND_COLORS.lightTintViolet,
      BRAND_COLORS.lightTintMint,
      BRAND_COLORS.lightTintTeal,
      '#FEFCE8',
      '#EEF2FF',
    ],
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
    xxxl: 48,
  },

  shadows: {
    liquidGlass: {
      shadowColor: '#2563EB',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.14,
      shadowRadius: 18,
      elevation: 6,
    },
    subtleGlow: {
      shadowColor: BRAND_COLORS.gold,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.22,
      shadowRadius: 12,
      elevation: 4,
    },
    glassSoft: {
      shadowColor: BRAND_COLORS.primaryDeep,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.1,
      shadowRadius: 16,
      elevation: 4,
    },
    glassCard: {
      shadowColor: BRAND_COLORS.slate900,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 24,
      elevation: 8,
    },
    goldGlow: {
      shadowColor: BRAND_COLORS.gold,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 18,
      elevation: 6,
    },
  },

  borderRadius: {
    sm: 10,
    md: 16,
    lg: 20,
    xl: 28,
    full: 9999,
  },
};

/* -------------------------------------------------------------------------- */
/*                      DARK / LIGHT MODE TOKEN PALETTES                       */
/* -------------------------------------------------------------------------- */

export interface AppColors {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceSecondary: string;
  surfaceCard: string;
  headerGradient: string[];
  headerTextPrimary: string;
  headerTextSecondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  accent: string;
  accentText: string;
  accentGlow: string;
  rose: string;
  border: string;
  borderStrong: string;
  divider: string;
  sidebar: string;
  sidebarBorder: string;
  sidebarActive: string;
  sidebarIndicator: string;
  sidebarLabel: string;
  sidebarLabelActive: string;
  sidebarIconBorder: string;
  chip: string;
  chipBorder: string;
  chipText: string;
  chipActive: string;
  chipActiveText: string;
  cartCard: string;
  cartBorder: string;
  cartText: string;
  cartSubText: string;
  billDivider: string;
  searchBg: string;
  searchBorder: string;
  searchText: string;
  searchPlaceholder: string;
  statusBarStyle: 'dark-content' | 'light-content';
  statusBarBg: string;
  iconDefault: string;
  iconActive: string;
  emptyIconBg: string;
  emptyTitle: string;
  emptySubtitle: string;
  payBarBg: string;
  payBarBorder: string;
  profileRowBg: string;
  profileRowBorder: string;
  profileRowText: string;
  profileRowSubText: string;
  profileRowChevron: string;
}

export const LIGHT_COLORS: AppColors = {
  background: LIGHT_THEME_COLORS.surface.base,
  backgroundSecondary: LIGHT_THEME_COLORS.surface.secondary,
  surface: LIGHT_THEME_COLORS.surface.card,
  surfaceSecondary: LIGHT_THEME_COLORS.surface.secondary,
  surfaceCard: 'rgba(255, 255, 255, 0.94)',
  headerGradient: [
    BRAND_COLORS.primary,
    BRAND_COLORS.primaryPressed,
  ] as string[],
  headerTextPrimary: BRAND_COLORS.white,
  headerTextSecondary: 'rgba(255, 255, 255, 0.90)',
  textPrimary: LIGHT_THEME_COLORS.content.primary,
  textSecondary: LIGHT_THEME_COLORS.content.secondary,
  textMuted: LIGHT_THEME_COLORS.content.tertiary,
  textInverse: LIGHT_THEME_COLORS.content.inverse,
  accent: BRAND_COLORS.gold,
  accentText: BRAND_COLORS.slate900,
  accentGlow: 'rgba(246, 196, 83, 0.28)',
  rose: LIGHT_THEME_COLORS.brand.rose,
  border: LIGHT_THEME_COLORS.border.default,
  borderStrong: LIGHT_THEME_COLORS.border.strong,
  divider: LIGHT_THEME_COLORS.surface.secondary,
  sidebar: LIGHT_THEME_COLORS.surface.card,
  sidebarBorder: LIGHT_THEME_COLORS.border.default,
  sidebarActive: LIGHT_THEME_COLORS.brand.goldSoft,
  sidebarIndicator: BRAND_COLORS.primary,
  sidebarLabel: LIGHT_THEME_COLORS.content.secondary,
  sidebarLabelActive: BRAND_COLORS.primaryPressed,
  sidebarIconBorder: LIGHT_THEME_COLORS.surface.glassBorder,
  chip: LIGHT_THEME_COLORS.surface.secondary,
  chipBorder: LIGHT_THEME_COLORS.border.default,
  chipText: LIGHT_THEME_COLORS.content.secondary,
  chipActive: BRAND_COLORS.primary,
  chipActiveText: BRAND_COLORS.white,
  cartCard: LIGHT_THEME_COLORS.surface.card,
  cartBorder: LIGHT_THEME_COLORS.border.default,
  cartText: LIGHT_THEME_COLORS.content.primary,
  cartSubText: LIGHT_THEME_COLORS.content.secondary,
  billDivider: LIGHT_THEME_COLORS.surface.secondary,
  searchBg: LIGHT_THEME_COLORS.surface.card,
  searchBorder: LIGHT_THEME_COLORS.surface.glassBorder,
  searchText: LIGHT_THEME_COLORS.content.primary,
  searchPlaceholder: BRAND_COLORS.slate400,
  statusBarStyle: 'dark-content' as 'dark-content' | 'light-content',
  statusBarBg: LIGHT_THEME_COLORS.surface.base,
  iconDefault: BRAND_COLORS.primary,
  iconActive: BRAND_COLORS.goldPressed,
  emptyIconBg: LIGHT_THEME_COLORS.brand.primarySoft,
  emptyTitle: LIGHT_THEME_COLORS.content.primary,
  emptySubtitle: LIGHT_THEME_COLORS.content.secondary,
  payBarBg: LIGHT_THEME_COLORS.surface.floating,
  payBarBorder: LIGHT_THEME_COLORS.border.default,
  profileRowBg: LIGHT_THEME_COLORS.surface.card,
  profileRowBorder: LIGHT_THEME_COLORS.border.default,
  profileRowText: LIGHT_THEME_COLORS.content.primary,
  profileRowSubText: LIGHT_THEME_COLORS.content.secondary,
  profileRowChevron: BRAND_COLORS.primary,
};

export const DARK_COLORS: AppColors = {
  background: DARK_THEME_COLORS.surface.base,
  backgroundSecondary: DARK_THEME_COLORS.surface.secondary,
  surface: DARK_THEME_COLORS.surface.card,
  surfaceSecondary: DARK_THEME_COLORS.surface.secondary,
  surfaceCard: 'rgba(13, 23, 45, 0.90)',
  headerGradient: [BRAND_COLORS.navySurface, BRAND_COLORS.navy] as string[],
  headerTextPrimary: DARK_THEME_COLORS.content.primary,
  headerTextSecondary: 'rgba(248, 250, 252, 0.82)',
  textPrimary: DARK_THEME_COLORS.content.primary,
  textSecondary: DARK_THEME_COLORS.content.secondary,
  textMuted: DARK_THEME_COLORS.content.tertiary,
  textInverse: DARK_THEME_COLORS.content.inverse,
  accent: BRAND_COLORS.gold,
  accentText: DARK_THEME_COLORS.content.inverse,
  accentGlow: 'rgba(246, 196, 83, 0.24)',
  rose: DARK_THEME_COLORS.brand.rose,
  border: DARK_THEME_COLORS.border.default,
  borderStrong: DARK_THEME_COLORS.border.strong,
  divider: 'rgba(255, 255, 255, 0.08)',
  sidebar: DARK_THEME_COLORS.surface.card,
  sidebarBorder: 'rgba(255, 255, 255, 0.10)',
  sidebarActive: DARK_THEME_COLORS.brand.goldSoft,
  sidebarIndicator: BRAND_COLORS.gold,
  sidebarLabel: DARK_THEME_COLORS.content.secondary,
  sidebarLabelActive: BRAND_COLORS.gold,
  sidebarIconBorder: 'rgba(246, 196, 83, 0.25)',
  chip: DARK_THEME_COLORS.surface.interactive,
  chipBorder: DARK_THEME_COLORS.border.default,
  chipText: DARK_THEME_COLORS.content.secondary,
  chipActive: BRAND_COLORS.gold,
  chipActiveText: DARK_THEME_COLORS.content.inverse,
  cartCard: DARK_THEME_COLORS.surface.card,
  cartBorder: DARK_THEME_COLORS.border.default,
  cartText: DARK_THEME_COLORS.content.primary,
  cartSubText: DARK_THEME_COLORS.content.secondary,
  billDivider: 'rgba(255, 255, 255, 0.08)',
  searchBg: DARK_THEME_COLORS.surface.card,
  searchBorder: DARK_THEME_COLORS.border.default,
  searchText: DARK_THEME_COLORS.content.primary,
  searchPlaceholder: '#7C8EA8',
  statusBarStyle: 'light-content' as 'dark-content' | 'light-content',
  statusBarBg: DARK_THEME_COLORS.surface.base,
  iconDefault: BRAND_COLORS.primaryLight,
  iconActive: BRAND_COLORS.gold,
  emptyIconBg: DARK_THEME_COLORS.brand.primarySoft,
  emptyTitle: DARK_THEME_COLORS.content.primary,
  emptySubtitle: DARK_THEME_COLORS.content.secondary,
  payBarBg: DARK_THEME_COLORS.surface.floating,
  payBarBorder: DARK_THEME_COLORS.border.default,
  profileRowBg: DARK_THEME_COLORS.surface.card,
  profileRowBorder: 'rgba(255, 255, 255, 0.10)',
  profileRowText: DARK_THEME_COLORS.content.primary,
  profileRowSubText: DARK_THEME_COLORS.content.secondary,
  profileRowChevron: BRAND_COLORS.primaryLight,
};

export function getThemeColors(isDark: boolean): AppColors {
  return isDark ? DARK_COLORS : LIGHT_COLORS;
}
