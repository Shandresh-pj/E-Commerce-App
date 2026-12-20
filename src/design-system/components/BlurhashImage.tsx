import React, { useEffect, useState } from 'react';
import {
  Image,
  ImageProps,
  ImageStyle,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { blurhashToGradientColors } from '../../shared/utils/blurhash';
import { getFallbackImage } from '../../shared/utils/imageHelper';
import { SvkIcon } from '../icons/SvkIcon';

export interface BlurhashImageProps extends ImageProps {
  blurhash?: string;
  category?: string;
  fallbackUri?: string;
  fallbackType?: 'category' | 'product';
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

const CONTAINER_LAYOUT_KEYS = new Set([
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'aspectRatio',
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignSelf',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'marginHorizontal',
  'marginVertical',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'backgroundColor',
]);

const splitImageStyles = (style: StyleProp<ImageStyle>) => {
  const flat = (StyleSheet.flatten(style) || {}) as Record<string, any>;
  const wrapperStyle: Record<string, any> = {};
  const innerStyle: Record<string, any> = {};

  Object.keys(flat).forEach(key => {
    const val = flat[key];
    if (val === undefined) return;
    if (CONTAINER_LAYOUT_KEYS.has(key)) {
      wrapperStyle[key] = val;
      if (key.toLowerCase().includes('radius')) {
        innerStyle[key] = val;
      }
    } else {
      innerStyle[key] = val;
    }
  });

  const hasExplicitSizing =
    wrapperStyle.width !== undefined ||
    wrapperStyle.height !== undefined ||
    wrapperStyle.flex !== undefined ||
    wrapperStyle.aspectRatio !== undefined;

  if (!hasExplicitSizing) {
    wrapperStyle.width = '100%';
    wrapperStyle.height = '100%';
  }
  if (wrapperStyle.width === '100%' && !wrapperStyle.alignSelf) {
    wrapperStyle.alignSelf = 'stretch';
  }

  return { wrapperStyle, innerStyle };
};

export const BlurhashImage: React.FC<BlurhashImageProps> = ({
  source,
  blurhash,
  category,
  fallbackUri,
  fallbackType = 'product',
  style,
  containerStyle,
  ...props
}) => {
  const sourceKey =
    typeof source === 'object' && source !== null && 'uri' in source
      ? String((source as { uri?: string }).uri || '').trim()
      : typeof source === 'number'
      ? `asset:${source}`
      : String(source || '').trim();

  const isLocalAsset = typeof source === 'number';
  const hasValidSource = Boolean(source) && sourceKey.length > 0;
  const resolvedFallbackUri =
    fallbackUri || getFallbackImage(category || '', fallbackType);
  const hasFallbackUri = Boolean(resolvedFallbackUri && resolvedFallbackUri.trim().length > 0);

  const [loaded, setLoaded] = useState<boolean>(isLocalAsset);
  const [useFallback, setUseFallback] = useState<boolean>(!hasValidSource);
  const [fallbackFailed, setFallbackFailed] = useState<boolean>(
    !hasValidSource && !hasFallbackUri,
  );

  useEffect(() => {
    setLoaded(isLocalAsset);
    setUseFallback(!hasValidSource);
    setFallbackFailed(!hasValidSource && !hasFallbackUri);
  }, [sourceKey, isLocalAsset, hasValidSource, hasFallbackUri]);

  const [hex1, hex2] = blurhashToGradientColors(blurhash || category);
  const { wrapperStyle, innerStyle } = splitImageStyles(style);

  const activeSource = isLocalAsset
    ? source
    : !useFallback && hasValidSource
    ? source
    : hasFallbackUri
    ? { uri: resolvedFallbackUri }
    : undefined;

  const handleLoad = (e: any) => {
    setLoaded(true);
    props.onLoad?.(e);
  };

  const handleLoadEnd = () => {
    setLoaded(true);
    props.onLoadEnd?.();
  };

  const handleError = (e: any) => {
    if (
      !useFallback &&
      !isLocalAsset &&
      hasFallbackUri &&
      sourceKey !== resolvedFallbackUri
    ) {
      setUseFallback(true);
      setLoaded(false);
    } else {
      setFallbackFailed(true);
    }
    props.onError?.(e);
  };

  return (
    <View style={[styles.container, wrapperStyle, containerStyle]}>
      {/* Gradient backdrop visible only while decoding or if offline */}
      {(!loaded || fallbackFailed) && (
        <LinearGradient
          colors={[hex1, hex2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.fillAbsolute, innerStyle, styles.placeholderGradient]}
        />
      )}

      {fallbackFailed ? (
        <View style={styles.offlineFallbackIcon}>
          <SvkIcon name="bag" size={28} color="#FFFFFF" />
        </View>
      ) : (
        <Image
          {...props}
          source={activeSource}
          fadeDuration={150}
          style={[styles.fillAbsolute, innerStyle]}
          onLoad={handleLoad}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  fillAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  placeholderGradient: {
    opacity: 0.45,
  },
  offlineFallbackIcon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.72,
  },
});
