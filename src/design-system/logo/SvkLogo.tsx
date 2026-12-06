import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../../shared/context/ThemeContext';
import { BRAND_COLORS } from '../tokens/colors';

const APP_LOGO_IMAGE = require('../../../assets/logo.png');

export interface SvkLogoProps {
  variant?: 'primary' | 'symbol' | 'light' | 'dark' | 'appIcon' | 'compact';
  mode?: 'light' | 'dark' | 'auto';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'hero';
  showTagline?: boolean;
  style?: ViewStyle;
}

export const SvkLogo: React.FC<SvkLogoProps> = ({
  variant = 'primary',
  mode = 'auto',
  size = 'md',
  showTagline = true,
  style,
}) => {
  const { isDark: themeIsDark } = useTheme();
  const dimensions = {
    sm: {
      symbolSize: 30,
      fontSize: 15,
      taglineSize: 8,
      spacing: 8,
      iconContainer: 40,
    },
    md: {
      symbolSize: 40,
      fontSize: 19,
      taglineSize: 9.5,
      spacing: 10,
      iconContainer: 52,
    },
    lg: {
      symbolSize: 56,
      fontSize: 26,
      taglineSize: 11,
      spacing: 12,
      iconContainer: 72,
    },
    xl: {
      symbolSize: 72,
      fontSize: 34,
      taglineSize: 13,
      spacing: 16,
      iconContainer: 96,
    },
    hero: {
      symbolSize: 96,
      fontSize: 44,
      taglineSize: 16,
      spacing: 20,
      iconContainer: 128,
    },
  }[size];

  // Resolve color modes dynamically when mode === 'auto'
  const isDark =
    variant === 'light'
      ? true
      : variant === 'dark'
      ? false
      : mode === 'dark'
      ? true
      : mode === 'light'
      ? false
      : themeIsDark;

  const textColor = isDark ? '#F8FAFC' : BRAND_COLORS.slate900;
  const accentTextColor = isDark ? BRAND_COLORS.gold : BRAND_COLORS.goldDeep;
  const taglineColor = isDark ? '#9FB0CA' : BRAND_COLORS.slate500;
  const emblemBorder = isDark
    ? 'rgba(245, 196, 81, 0.55)'
    : 'rgba(37, 99, 235, 0.35)';

  const renderBrandEmblem = (customSize?: number) => {
    const dim = customSize || dimensions.symbolSize;
    return (
      <View
        style={[
          styles.emblemFrame,
          {
            width: dim,
            height: dim,
            borderRadius: dim * 0.24,
            borderColor: emblemBorder,
          },
        ]}
      >
        <Image
          source={APP_LOGO_IMAGE}
          style={styles.logoImage}
          resizeMode="cover"
          accessibilityLabel="SVK App Logo"
        />
      </View>
    );
  };

  // App Icon variant (Rounded container with full-bleed logo artwork)
  if (variant === 'appIcon') {
    return (
      <View
        style={[
          styles.appIconContainer,
          {
            width: dimensions.iconContainer,
            height: dimensions.iconContainer,
            borderRadius: dimensions.iconContainer * 0.26,
            borderColor: emblemBorder,
          },
          style,
        ]}
      >
        <Image
          source={APP_LOGO_IMAGE}
          style={styles.logoImage}
          resizeMode="cover"
          accessibilityLabel="SVK App Icon"
        />
      </View>
    );
  }

  // Symbol only variant
  if (variant === 'symbol') {
    return <View style={style}>{renderBrandEmblem()}</View>;
  }

  // Full logo variants (primary, compact, light, dark)
  return (
    <View style={[styles.container, style]}>
      {renderBrandEmblem()}
      <View style={{ marginLeft: dimensions.spacing }}>
        <Text
          style={[
            styles.brandText,
            { fontSize: dimensions.fontSize, color: textColor },
          ]}
        >
          SVK <Text style={{ color: accentTextColor }}>E-COM</Text>
        </Text>
        {showTagline && variant !== 'compact' && (
          <Text
            style={[
              styles.taglineText,
              { fontSize: dimensions.taglineSize, color: taglineColor },
            ]}
          >
            Shop Smart. Live Better.
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emblemFrame: {
    overflow: 'hidden',
    borderWidth: 1.2,
    backgroundColor: '#040814',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandText: {
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  taglineText: {
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: -2,
  },
  appIconContainer: {
    backgroundColor: '#040814',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
});

export default SvkLogo;
