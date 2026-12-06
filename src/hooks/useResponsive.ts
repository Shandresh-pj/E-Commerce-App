import { PixelRatio, useWindowDimensions } from 'react-native';

const BASE_WIDTH = 390;

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const shortSide = Math.min(width, height);
  const isSmallPhone = shortSide < 375;
  const isPhone = shortSide < 600;
  const isTablet = shortSide >= 600 && shortSide < 840;
  const isLargeTablet = shortSide >= 840;
  const isDesktop = width >= 1024;
  const isLandscape = width > height;

  const gridColumns = isDesktop
    ? 4
    : isLargeTablet
    ? 4
    : isTablet
    ? 3
    : isLandscape
    ? 3
    : 2;
  const contentPadding =
    isTablet || isLargeTablet ? 24 : isSmallPhone ? 12 : 16;
  const maxContentWidth = isDesktop
    ? 1040
    : isLargeTablet
    ? 860
    : isTablet
    ? 640
    : width;
  const formMaxWidth = isTablet || isLargeTablet ? 480 : width;

  const scale = Math.max(0.86, Math.min(shortSide / BASE_WIDTH, 1.18));

  const fs = (size: number) =>
    Math.round(PixelRatio.roundToNearestPixel(size * scale));

  const rs = (size: number) => Math.round(size * scale);

  const cellWidth = (
    totalWidth: number,
    cols: number,
    hPad: number,
    gutter: number,
  ) =>
    Math.floor(
      (totalWidth - hPad * 2 - gutter * Math.max(0, cols - 1)) /
        Math.max(1, cols),
    );

  return {
    width,
    height,
    shortSide,
    isSmallPhone,
    isPhone,
    isTablet: isTablet || isLargeTablet,
    isLargeTablet,
    isDesktop,
    isLandscape,
    gridColumns,
    contentPadding,
    maxContentWidth,
    formMaxWidth,
    scale,
    fs,
    rs,
    cellWidth,
  };
}
