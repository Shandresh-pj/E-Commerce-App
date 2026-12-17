import React, { useId } from 'react';
import { ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Polyline,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export type SvkIconName =
  // Navigation
  | 'home'
  | 'categories'
  | 'wishlist'
  | 'cart'
  | 'profile'
  | 'search'
  | 'back'
  | 'close'
  | 'chevronRight'
  | 'chevronDown'
  | 'menu'
  // Commerce & Catalog
  | 'filter'
  | 'sort'
  | 'heart'
  | 'heartFilled'
  | 'star'
  | 'share'
  | 'tag'
  | 'bag'
  | 'truck'
  | 'plus'
  | 'minus'
  | 'trash'
  | 'gift'
  | 'sparkles'
  | 'crown'
  // Payment & Wallet
  | 'wallet'
  | 'card'
  | 'shieldCheck'
  | 'qrCode'
  | 'arrowUpRight'
  | 'arrowDownLeft'
  | 'coins'
  // Account & System
  | 'bell'
  | 'location'
  | 'globe'
  | 'lock'
  | 'user'
  | 'users'
  | 'briefcase'
  | 'edit'
  | 'settings'
  | 'help'
  | 'logout'
  | 'checkCircle'
  | 'alertCircle'
  | 'infoCircle'
  | 'info'
  | 'clock'
  | 'phone'
  | 'mail'
  | 'eye'
  | 'eyeOff'
  | 'fileText'
  | 'refreshCw'
  | 'sun'
  | 'moon'
  | 'mapPin'
  | 'navigationRider'
  | 'play'
  | 'pause'
  | 'volume'
  | 'volumeMute'
  | 'video'
  | 'zap'
  | 'maximize';

export interface SvkIconProps {
  name: SvkIconName;
  size?: number;
  color?: string;
  focused?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

const parseHex = (color: string): [number, number, number] | null => {
  const clean = color.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(1, 3), 16),
      parseInt(clean.slice(3, 5), 16),
      parseInt(clean.slice(5, 7), 16),
    ];
  }
  if (/^#[0-9A-Fa-f]{3}$/.test(clean)) {
    return [
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
      parseInt(clean[3] + clean[3], 16),
    ];
  }
  return null;
};

const toHex = (r: number, g: number, b: number) =>
  '#' +
  [r, g, b]
    .map(v =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');

const mixHex = (
  color: string,
  target: [number, number, number],
  amount: number,
  fallback: string,
) => {
  const rgb = parseHex(color);
  if (!rgb) return fallback;
  return toHex(
    rgb[0] + (target[0] - rgb[0]) * amount,
    rgb[1] + (target[1] - rgb[1]) * amount,
    rgb[2] + (target[2] - rgb[2]) * amount,
  );
};

export const SvkIcon: React.FC<SvkIconProps> = ({
  name,
  size = 24,
  color = '#2563EB',
  focused = false,
  disabled = false,
  accessibilityLabel,
  style,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const baseColor = disabled ? '#94A3B8' : color;
  const lightTone = mixHex(baseColor, [255, 255, 255], 0.42, '#93C5FD');
  const deepTone = mixHex(baseColor, [10, 18, 40], 0.38, '#1E3A8A');
  const rimTone = mixHex(baseColor, [255, 255, 255], 0.65, '#FFFFFF');
  const shadowColor = 'rgba(7, 13, 28, 0.24)';
  const specular = 'rgba(255, 255, 255, 0.56)';
  const softGlass = 'rgba(255, 255, 255, 0.28)';

  const bodyGrad = `url(#svk3dBody-${uid})`;
  const depthGrad = `url(#svk3dDepth-${uid})`;
  const goldGrad = `url(#svk3dGold-${uid})`;
  const glowGrad = `url(#svk3dGlow-${uid})`;
  const sw = focused ? 1.85 : 1.55;

  const render3DIcon = () => {
    switch (name) {
      case 'home':
        return (
          <>
            {/* 3D Soft Ground Drop */}
            <Path
              d="M4.6 11.4L12.6 4.4l8 7v9.2a1.8 1.8 0 01-1.8 1.8H6.4a1.8 1.8 0 01-1.8-1.8v-9.2z"
              fill={shadowColor}
            />
            {/* Sculpted House Volume */}
            <Path
              d="M4 10.6L12 3.5l8 7.1V19.5a2 2 0 01-2 2H6a2 2 0 01-2-2v-8.9z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            {/* 3D Roof Bevel */}
            <Path
              d="M2.6 11.2L12 3l9.4 8.2"
              stroke={lightTone}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Recessed Door & Specular Window */}
            <Rect
              x="9.6"
              y="13.5"
              width="4.8"
              height="8"
              rx="1.6"
              fill={deepTone}
            />
            <Circle cx="12" cy="9.4" r="1.4" fill={specular} />
          </>
        );

      case 'categories':
        return (
          <>
            {/* 3D Extruded Tile Shadows */}
            <Rect
              x="3.8"
              y="4.2"
              width="7.6"
              height="7.6"
              rx="2.4"
              fill={shadowColor}
            />
            <Rect
              x="13.8"
              y="4.2"
              width="7.6"
              height="7.6"
              rx="2.4"
              fill={shadowColor}
            />
            <Rect
              x="3.8"
              y="14.2"
              width="7.6"
              height="7.6"
              rx="2.4"
              fill={shadowColor}
            />
            <Rect
              x="13.8"
              y="14.2"
              width="7.6"
              height="7.6"
              rx="2.4"
              fill={shadowColor}
            />
            {/* 3D Jewel Tiles */}
            <Rect
              x="3"
              y="3"
              width="7.8"
              height="7.8"
              rx="2.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Rect
              x="13.2"
              y="3"
              width="7.8"
              height="7.8"
              rx="2.4"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Rect
              x="3"
              y="13.2"
              width="7.8"
              height="7.8"
              rx="2.4"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Rect
              x="13.2"
              y="13.2"
              width="7.8"
              height="7.8"
              rx="2.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            {/* Gloss Highlights */}
            <Circle cx="5.4" cy="5.4" r="1.1" fill={specular} />
            <Circle cx="15.6" cy="15.6" r="1.1" fill={specular} />
          </>
        );

      case 'wishlist':
      case 'heart':
        return (
          <>
            <Path
              d="M4.8 7.1a4.5 4.5 0 000 6.36L12.5 21.1l7.7-7.64a4.5 4.5 0 00-6.36-6.36L12.5 8.4l-1.34-1.3a4.5 4.5 0 00-6.36 0z"
              fill={shadowColor}
            />
            <Path
              d="M4.3 6.3a4.5 4.5 0 000 6.36L12 20.36l7.68-7.7a4.5 4.5 0 00-6.36-6.36L12 7.64 10.68 6.3a4.5 4.5 0 00-6.38 0z"
              fill={focused ? bodyGrad : softGlass}
              stroke={baseColor}
              strokeWidth={sw}
              strokeLinejoin="round"
            />
            <Circle cx="8.2" cy="9.2" r="1.3" fill={specular} />
          </>
        );

      case 'heartFilled':
        return (
          <>
            <Path
              d="M4.8 7.1a4.5 4.5 0 000 6.36L12.5 21.1l7.7-7.64a4.5 4.5 0 00-6.36-6.36L12.5 8.4l-1.34-1.3a4.5 4.5 0 00-6.36 0z"
              fill={shadowColor}
            />
            <Path
              d="M4.3 6.3a4.5 4.5 0 000 6.36L12 20.36l7.68-7.7a4.5 4.5 0 00-6.36-6.36L12 7.64 10.68 6.3a4.5 4.5 0 00-6.38 0z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Path
              d="M6.8 8.4c.7-1.1 2.1-1.3 3.1-.5"
              stroke={specular}
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'cart':
      case 'bag':
        return (
          <>
            {/* 3D Shopping Bag Shadow */}
            <Path
              d="M5.6 9.8h13.6l1.1 11.4a1.6 1.6 0 01-1.6 1.8H6.1a1.6 1.6 0 01-1.6-1.8l1.1-11.4z"
              fill={shadowColor}
            />
            {/* Back Handle */}
            <Path
              d="M8.5 9V6.8a3.5 3.5 0 017 0V9"
              stroke={deepTone}
              strokeWidth="2.1"
              strokeLinecap="round"
              fill="none"
            />
            {/* Sculpted 3D Bag Body */}
            <Path
              d="M5 8.8h14l1 11.2a1.8 1.8 0 01-1.8 2H5.8a1.8 1.8 0 01-1.8-2l1-11.2z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            {/* Front Specular Handle & Emblem */}
            <Path
              d="M9 10V6.8a3 3 0 016 0V10"
              stroke={lightTone}
              strokeWidth="1.7"
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M8.5 13.5l3.5 3.2 3.5-3.2"
              stroke={specular}
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'profile':
      case 'user':
        return (
          <>
            <Circle cx="12.5" cy="8.2" r="4.3" fill={shadowColor} />
            <Path d="M5.2 21.2a7.5 7.5 0 0114.6 0H5.2z" fill={shadowColor} />
            <Circle
              cx="12"
              cy="7.5"
              r="4.3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Path
              d="M4.6 20.5c0-3.8 3.3-6.4 7.4-6.4s7.4 2.6 7.4 6.4a1 1 0 01-1 1H5.6a1 1 0 01-1-1z"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Circle cx="10.6" cy="6.2" r="1.2" fill={specular} />
          </>
        );

      case 'search':
        return (
          <>
            <Circle cx="11.2" cy="11.2" r="7.2" fill={shadowColor} />
            <Path
              d="M16.8 16.8l4.5 4.5"
              stroke={shadowColor}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <Circle
              cx="10.6"
              cy="10.6"
              r="7"
              fill={glowGrad}
              stroke={bodyGrad}
              strokeWidth="2.4"
            />
            <Path
              d="M16 16l4.6 4.6"
              stroke={depthGrad}
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            <Path
              d="M7.5 8.5a4 4 0 014.4-1.5"
              stroke={specular}
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'back':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9.5" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9.5"
              fill={softGlass}
              stroke={bodyGrad}
              strokeWidth="1.3"
            />
            <Path
              d="M14.2 7.5L9.5 12l4.7 4.5"
              stroke={baseColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'close':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9.2" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9.2"
              fill={softGlass}
              stroke={bodyGrad}
              strokeWidth="1.2"
            />
            <Line
              x1="8.6"
              y1="8.6"
              x2="15.4"
              y2="15.4"
              stroke={baseColor}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <Line
              x1="15.4"
              y1="8.6"
              x2="8.6"
              y2="15.4"
              stroke={baseColor}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        );

      case 'chevronRight':
        return (
          <>
            <Polyline
              points="9.6 6.2 15.6 12.6 9.6 18.8"
              stroke={shadowColor}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Polyline
              points="9 5.5 15 12 9 18.5"
              stroke={baseColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'chevronDown':
        return (
          <>
            <Polyline
              points="6.5 9.6 12.4 15.6 18.4 9.6"
              stroke={shadowColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Polyline
              points="6 9 12 15 18 9"
              stroke={baseColor}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'menu':
        return (
          <>
            <Rect
              x="3.5"
              y="5.6"
              width="17.8"
              height="2.8"
              rx="1.4"
              fill={shadowColor}
            />
            <Rect
              x="3.5"
              y="11.2"
              width="14.5"
              height="2.8"
              rx="1.4"
              fill={shadowColor}
            />
            <Rect
              x="3.5"
              y="16.8"
              width="17.8"
              height="2.8"
              rx="1.4"
              fill={shadowColor}
            />
            <Rect
              x="3"
              y="5"
              width="18"
              height="2.8"
              rx="1.4"
              fill={bodyGrad}
            />
            <Rect
              x="3"
              y="10.6"
              width="14.5"
              height="2.8"
              rx="1.4"
              fill={depthGrad}
            />
            <Rect
              x="3"
              y="16.2"
              width="18"
              height="2.8"
              rx="1.4"
              fill={bodyGrad}
            />
          </>
        );

      case 'filter':
        return (
          <>
            <Polygon
              points="3.6 4.8 21.4 4.8 14.6 13.6 14.6 19.8 10.4 21.5 10.4 13.6"
              fill={shadowColor}
            />
            <Polygon
              points="3 4 21 4 14 13 14 19.2 10 21 10 13"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <Line
              x1="6"
              y1="6"
              x2="18"
              y2="6"
              stroke={specular}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </>
        );

      case 'sort':
        return (
          <>
            <Rect
              x="3.5"
              y="5.7"
              width="18"
              height="2.7"
              rx="1.35"
              fill={shadowColor}
            />
            <Rect
              x="6.5"
              y="11.3"
              width="12"
              height="2.7"
              rx="1.35"
              fill={shadowColor}
            />
            <Rect
              x="9.5"
              y="16.9"
              width="6"
              height="2.7"
              rx="1.35"
              fill={shadowColor}
            />
            <Rect
              x="3"
              y="5"
              width="18"
              height="2.7"
              rx="1.35"
              fill={bodyGrad}
            />
            <Rect
              x="6"
              y="10.6"
              width="12"
              height="2.7"
              rx="1.35"
              fill={depthGrad}
            />
            <Rect
              x="9"
              y="16.2"
              width="6"
              height="2.7"
              rx="1.35"
              fill={bodyGrad}
            />
          </>
        );

      case 'star':
        return (
          <>
            <Polygon
              points="12.5 3.4 15.4 9.2 21.8 10.1 17.1 14.6 18.2 21 12.5 18 6.8 21 7.9 14.6 3.2 10.1 9.6 9.2"
              fill={shadowColor}
            />
            <Polygon
              points="12 2.4 14.9 8.3 21.4 9.2 16.7 13.8 17.8 20.3 12 17.2 6.2 20.3 7.3 13.8 2.6 9.2 9.1 8.3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            <Polygon points="12 3.8 13.8 8.4 12 12 9.6 8.4" fill={specular} />
          </>
        );

      case 'share':
        return (
          <>
            <Line
              x1="8.5"
              y1="10.8"
              x2="15.5"
              y2="6.3"
              stroke={deepTone}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Line
              x1="8.5"
              y1="13.2"
              x2="15.5"
              y2="17.7"
              stroke={deepTone}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Circle
              cx="18"
              cy="5.5"
              r="3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Circle
              cx="6"
              cy="12"
              r="3"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Circle
              cx="18"
              cy="18.5"
              r="3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Circle cx="17.2" cy="4.7" r="0.9" fill={specular} />
          </>
        );

      case 'tag':
        return (
          <>
            <Path
              d="M21 14l-7.2 7.2a2.2 2.2 0 01-3.1 0L2.6 13V3h10L21 11.1a2.1 2.1 0 010 2.9z"
              fill={shadowColor}
            />
            <Path
              d="M20.4 13.2l-7.2 7.2a2.2 2.2 0 01-3.1 0L2 12.2V2.4h9.8l8.6 8.6a1.9 1.9 0 010 2.2z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle cx="7.2" cy="7.2" r="1.8" fill={specular} />
          </>
        );

      case 'gift':
        return (
          <>
            <Rect
              x="4.5"
              y="11"
              width="16"
              height="10.4"
              rx="2"
              fill={shadowColor}
            />
            <Rect
              x="4"
              y="10.2"
              width="16"
              height="10.4"
              rx="2.2"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Rect
              x="2.5"
              y="7.2"
              width="19"
              height="4.2"
              rx="1.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Rect x="10.6" y="7.2" width="2.8" height="13.4" fill={goldGrad} />
            <Path
              d="M12 7.2H8.2a2.1 2.1 0 110-4.2C10.8 3 12 7.2 12 7.2zM12 7.2h3.8a2.1 2.1 0 100-4.2C13.2 3 12 7.2 12 7.2z"
              fill={goldGrad}
              stroke={rimTone}
              strokeWidth="0.7"
            />
          </>
        );

      case 'sparkles':
        return (
          <>
            <Path
              d="M12.5 3.4l1.9 4.9 4.9 1.9-4.9 1.9-1.9 4.9-1.9-4.9-4.9-1.9 4.9-1.9 1.9-4.9z"
              fill={shadowColor}
            />
            <Path
              d="M12 2.4l1.9 4.9 4.9 1.9-4.9 1.9L12 16l-1.9-4.9-4.9-1.9 4.9-1.9L12 2.4z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Path
              d="M19 14.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5z"
              fill={lightTone}
            />
            <Circle cx="5" cy="17.5" r="1.6" fill={specular} />
          </>
        );

      case 'crown':
        return (
          <>
            <Polygon
              points="3.8 18.8 21.2 18.8 19.6 7.4 15.2 11.4 12.5 5.4 9.8 11.4 5.4 7.4"
              fill={shadowColor}
            />
            <Polygon
              points="3.2 17.8 20.8 17.8 19.2 6.8 14.8 10.8 12 4.6 9.2 10.8 4.8 6.8"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <Rect
              x="3.2"
              y="18.2"
              width="17.6"
              height="2.6"
              rx="1.3"
              fill={depthGrad}
            />
            <Circle cx="12" cy="4.2" r="1.5" fill={specular} />
            <Circle cx="4.8" cy="6.4" r="1.2" fill={lightTone} />
            <Circle cx="19.2" cy="6.4" r="1.2" fill={lightTone} />
          </>
        );

      case 'truck':
        return (
          <>
            <Rect
              x="2.6"
              y="6.2"
              width="13"
              height="10.4"
              rx="2"
              fill={shadowColor}
            />
            <Rect
              x="2"
              y="5.4"
              width="13.2"
              height="10.4"
              rx="2.2"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Path
              d="M15.2 8.2h3.6l3 3.2v4.4h-6.6V8.2z"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Rect
              x="16.2"
              y="9.4"
              width="3.2"
              height="2.4"
              rx="0.6"
              fill={specular}
            />
            <Circle
              cx="6.8"
              cy="17.6"
              r="2.5"
              fill={deepTone}
              stroke={rimTone}
              strokeWidth="1"
            />
            <Circle
              cx="18.2"
              cy="17.6"
              r="2.5"
              fill={deepTone}
              stroke={rimTone}
              strokeWidth="1"
            />
            <Circle cx="6.8" cy="17.6" r="0.9" fill={specular} />
            <Circle cx="18.2" cy="17.6" r="0.9" fill={specular} />
          </>
        );

      case 'wallet':
        return (
          <>
            <Rect
              x="3.5"
              y="6.8"
              width="18.2"
              height="13.2"
              rx="3"
              fill={shadowColor}
            />
            <Path
              d="M5 6.4L17 4.2a1.8 1.8 0 012.1 1.6v1.8H5V6.4z"
              fill={lightTone}
            />
            <Rect
              x="2.8"
              y="6.4"
              width="18.4"
              height="13"
              rx="3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Rect
              x="15.4"
              y="10.6"
              width="6.2"
              height="4.8"
              rx="1.6"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Circle cx="18" cy="13" r="1.2" fill={specular} />
          </>
        );

      case 'card':
        return (
          <>
            <Rect
              x="2.6"
              y="5.8"
              width="19.8"
              height="14.2"
              rx="3"
              fill={shadowColor}
            />
            <Rect
              x="2"
              y="5"
              width="20"
              height="14"
              rx="3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Rect x="2" y="8.4" width="20" height="3.1" fill={deepTone} />
            <Rect
              x="4.6"
              y="13.5"
              width="4.4"
              height="3"
              rx="0.8"
              fill={goldGrad}
            />
            <Line
              x1="11.5"
              y1="15"
              x2="18.5"
              y2="15"
              stroke={specular}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        );

      case 'qrCode':
        return (
          <>
            <Rect
              x="3.4"
              y="3.6"
              width="7.4"
              height="7.4"
              rx="1.8"
              fill={shadowColor}
            />
            <Rect
              x="14.4"
              y="3.6"
              width="7.4"
              height="7.4"
              rx="1.8"
              fill={shadowColor}
            />
            <Rect
              x="3.4"
              y="14.6"
              width="7.4"
              height="7.4"
              rx="1.8"
              fill={shadowColor}
            />
            <Rect
              x="2.8"
              y="2.8"
              width="7.4"
              height="7.4"
              rx="1.8"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Rect
              x="13.8"
              y="2.8"
              width="7.4"
              height="7.4"
              rx="1.8"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Rect
              x="2.8"
              y="13.8"
              width="7.4"
              height="7.4"
              rx="1.8"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Rect x="5" y="5" width="3" height="3" rx="0.7" fill={specular} />
            <Rect x="16" y="5" width="3" height="3" rx="0.7" fill={specular} />
            <Rect x="5" y="16" width="3" height="3" rx="0.7" fill={specular} />
            <Rect
              x="14"
              y="14"
              width="3.4"
              height="3.4"
              rx="0.9"
              fill={bodyGrad}
            />
            <Rect
              x="18.2"
              y="18.2"
              width="3.4"
              height="3.4"
              rx="0.9"
              fill={bodyGrad}
            />
          </>
        );

      case 'arrowUpRight':
        return (
          <>
            <Path
              d="M7.6 17.6L17.6 7.6M10 7.6h7.6v7.6"
              stroke={shadowColor}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M7 17L17 7M9.5 7H17v7.5"
              stroke={baseColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'arrowDownLeft':
        return (
          <>
            <Path
              d="M17.5 7.5L7.5 17.5M15 17.5H7.5V10"
              stroke={shadowColor}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M17 7L7 17M14.5 17H7V9.5"
              stroke={baseColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'coins':
        return (
          <>
            <Circle cx="15.2" cy="10.4" r="5.6" fill={shadowColor} />
            <Circle
              cx="14.6"
              cy="9.6"
              r="5.6"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Circle cx="9.8" cy="14.8" r="5.8" fill={shadowColor} />
            <Circle
              cx="9.2"
              cy="14"
              r="5.8"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.95"
            />
            <Circle
              cx="9.2"
              cy="14"
              r="3"
              fill="none"
              stroke={specular}
              strokeWidth="1.2"
            />
          </>
        );

      case 'shieldCheck':
        return (
          <>
            <Path
              d="M12.5 3.3l7.5 3.1v5.8c0 4.9-3.4 9.1-7.5 10.6-4.1-1.5-7.5-5.7-7.5-10.6V6.4l7.5-3.1z"
              fill={shadowColor}
            />
            <Path
              d="M12 2.5l7.8 3.2v5.8c0 5-3.4 9.2-7.8 10.7C7.6 20.7 4.2 16.5 4.2 11.5V5.7L12 2.5z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.95"
            />
            <Path
              d="M8.8 12.2l2.3 2.3 4.5-4.6"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'bell':
        return (
          <>
            <Path
              d="M18.4 16.6H6.2l1.4-2V11a5 5 0 0110 0v3.6l.8 2z"
              fill={shadowColor}
            />
            <Path
              d="M12 3a1.4 1.4 0 011.4 1.4v.6a5.4 5.4 0 014.4 5.3v3.5l1.4 2.4H4.8l1.4-2.4v-3.5A5.4 5.4 0 0110.6 5v-.6A1.4 1.4 0 0112 3z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Circle cx="12" cy="18.6" r="2.2" fill={depthGrad} />
            <Circle cx="10.2" cy="9.2" r="1.2" fill={specular} />
          </>
        );

      case 'globe':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path
              d="M3.5 12h17M12 3.2a12 12 0 010 17.6M12 3.2a12 12 0 000 17.6"
              stroke={specular}
              strokeWidth="1.35"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'lock':
        return (
          <>
            <Rect
              x="5.4"
              y="10.8"
              width="14.2"
              height="10.4"
              rx="2.8"
              fill={shadowColor}
            />
            <Path
              d="M8.5 10.4V7.2a3.5 3.5 0 017 0v3.2"
              stroke={deepTone}
              strokeWidth="2.3"
              strokeLinecap="round"
              fill="none"
            />
            <Rect
              x="4.8"
              y="10"
              width="14.4"
              height="10.4"
              rx="2.8"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle cx="12" cy="14.6" r="1.5" fill={specular} />
            <Line
              x1="12"
              y1="15.8"
              x2="12"
              y2="17.8"
              stroke={specular}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        );

      case 'phone':
        return (
          <>
            <Path
              d="M4.2 5.4a2 2 0 012-2h3a1 1 0 011 .8l1.2 4a1 1 0 01-.4 1.1l-1.9 1.1a10.4 10.4 0 004.8 4.8l1.1-1.9a1 1 0 011.1-.4l4 1.2a1 1 0 01.8 1v3a2 2 0 01-2 2C9.8 20.6 4.2 14.5 4.2 5.4z"
              fill={shadowColor}
            />
            <Path
              d="M3.5 4.8a2 2 0 012-2h3a1 1 0 011 .8l1.2 4a1 1 0 01-.4 1.1l-1.9 1.1a10.4 10.4 0 004.8 4.8l1.1-1.9a1 1 0 011.1-.4l4 1.2a1 1 0 01.8 1v3a2 2 0 01-2 2C9.1 20.1 3.5 13.9 3.5 4.8z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
          </>
        );

      case 'mail':
        return (
          <>
            <Rect
              x="3.5"
              y="5.8"
              width="18"
              height="13.6"
              rx="2.8"
              fill={shadowColor}
            />
            <Rect
              x="3"
              y="5"
              width="18"
              height="13.6"
              rx="2.8"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path
              d="M4 6.6l8 5.8 8-5.8"
              stroke={specular}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'eye':
        return (
          <>
            <Path
              d="M2 12s4-6.5 10-6.5S22 12 22 12s-4 6.5-10 6.5S2 12 2 12z"
              fill={softGlass}
              stroke={bodyGrad}
              strokeWidth="1.8"
            />
            <Circle
              cx="12"
              cy="12"
              r="3.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.8"
            />
            <Circle cx="11" cy="11" r="1.1" fill={specular} />
          </>
        );

      case 'eyeOff':
        return (
          <>
            <Path
              d="M17.9 17.9A10.1 10.1 0 0112 19C5.5 19 1.5 12 1.5 12a18.2 18.2 0 014.5-5M9.9 5.2A9.1 9.1 0 0112 5c6.5 0 10.5 7 10.5 7a18.4 18.4 0 01-2.5 3.6"
              stroke={baseColor}
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
            <Line
              x1="2.5"
              y1="2.5"
              x2="21.5"
              y2="21.5"
              stroke={deepTone}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        );

      case 'clock':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path
              d="M12 7v5.2l3.4 2"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle cx="12" cy="12" r="1.2" fill={specular} />
          </>
        );

      case 'logout':
        return (
          <>
            <Rect
              x="3.5"
              y="4.2"
              width="10.2"
              height="16.4"
              rx="2.6"
              fill={shadowColor}
            />
            <Rect
              x="3"
              y="3.5"
              width="10"
              height="16.5"
              rx="2.6"
              fill={depthGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Path
              d="M11 12h9.5M17.5 8.5L21 12l-3.5 3.5"
              stroke={lightTone}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'trash':
        return (
          <>
            <Path
              d="M6.2 7.8h12.2l-1 12.2a1.8 1.8 0 01-1.8 1.6H9a1.8 1.8 0 01-1.8-1.6l-1-12.2z"
              fill={shadowColor}
            />
            <Path
              d="M5.6 7h12.8l-1 12.2a2 2 0 01-2 1.8H8.6a2 2 0 01-2-1.8L5.6 7z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Rect
              x="4"
              y="5"
              width="16"
              height="2.4"
              rx="1.2"
              fill={depthGrad}
            />
            <Rect
              x="9"
              y="2.8"
              width="6"
              height="2.2"
              rx="1"
              fill={lightTone}
            />
            <Line
              x1="10"
              y1="10.5"
              x2="10"
              y2="17"
              stroke={specular}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <Line
              x1="14"
              y1="10.5"
              x2="14"
              y2="17"
              stroke={specular}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </>
        );

      case 'fileText':
        return (
          <>
            <Path
              d="M6.5 3.8h8.2l4.8 4.8v11.6a1.8 1.8 0 01-1.8 1.8H6.5a1.8 1.8 0 01-1.8-1.8V5.6a1.8 1.8 0 011.8-1.8z"
              fill={shadowColor}
            />
            <Path
              d="M6 3h8l5 5v11.5a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.85"
            />
            <Polygon points="14 3 19 8 14 8" fill={lightTone} />
            <Line
              x1="8"
              y1="12.5"
              x2="15"
              y2="12.5"
              stroke={specular}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <Line
              x1="8"
              y1="16"
              x2="13"
              y2="16"
              stroke={specular}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        );

      case 'refreshCw':
        return (
          <>
            <Circle cx="12" cy="12" r="9.5" fill={softGlass} />
            <Path
              d="M21 5v5h-5M3 19v-5h5M4.5 9.5a8 8 0 0113.4-2.8L21 10M3 14l3.1 3.3A8 8 0 0019.5 14.5"
              stroke={baseColor}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'settings':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="8.2" fill={shadowColor} />
            <Path
              d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle
              cx="12"
              cy="12"
              r="3.4"
              fill={depthGrad}
              stroke={specular}
              strokeWidth="1"
            />
          </>
        );

      case 'help':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9.2" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9.2"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path
              d="M9.5 9.2a2.7 2.7 0 015.2.9c0 1.8-2.7 2.4-2.7 3.8M12 17.2h.01"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'sun':
        return (
          <>
            <Circle cx="12.5" cy="12.6" r="5.2" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="5"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Line
              x1="12"
              y1="2.2"
              x2="12"
              y2="4.4"
              stroke={baseColor}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Line
              x1="12"
              y1="19.6"
              x2="12"
              y2="21.8"
              stroke={baseColor}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Line
              x1="2.2"
              y1="12"
              x2="4.4"
              y2="12"
              stroke={baseColor}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Line
              x1="19.6"
              y1="12"
              x2="21.8"
              y2="12"
              stroke={baseColor}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Line
              x1="5.1"
              y1="5.1"
              x2="6.6"
              y2="6.6"
              stroke={lightTone}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line
              x1="17.4"
              y1="17.4"
              x2="18.9"
              y2="18.9"
              stroke={lightTone}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line
              x1="5.1"
              y1="18.9"
              x2="6.6"
              y2="17.4"
              stroke={lightTone}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line
              x1="17.4"
              y1="6.6"
              x2="18.9"
              y2="5.1"
              stroke={lightTone}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        );

      case 'moon':
        return (
          <>
            <Path
              d="M21.4 13.4A8.8 8.8 0 1111.8 3.8a6.8 6.8 0 009.6 9.6z"
              fill={shadowColor}
            />
            <Path
              d="M20.8 12.7A8.8 8.8 0 1111.3 3.2a6.8 6.8 0 009.5 9.5z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle cx="16.5" cy="6.5" r="1.1" fill={specular} />
          </>
        );

      case 'location':
      case 'mapPin':
        return (
          <>
            <Path
              d="M12.5 21.8c4-3.5 7.8-7.6 7.8-12A7.8 7.8 0 104.7 9.8c0 4.4 3.8 8.5 7.8 12z"
              fill={shadowColor}
            />
            <Path
              d="M12 21c3.8-3.4 7.5-7.4 7.5-11.6a7.5 7.5 0 10-15 0C4.5 13.6 8.2 17.6 12 21z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle cx="12" cy="9.4" r="3" fill={specular} />
          </>
        );

      case 'checkCircle':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9.4" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path
              d="M8.4 12.2l2.5 2.5 4.8-4.9"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'alertCircle':
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9.4" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Line
              x1="12"
              y1="7.8"
              x2="12"
              y2="13"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <Circle cx="12" cy="16.2" r="1.2" fill="#FFFFFF" />
          </>
        );

      case 'navigationRider':
        return (
          <>
            <Polygon
              points="13.6 3.5 4.8 14.5 11.6 14.5 10.6 21.5 19.8 10.5 13 10.5"
              fill={shadowColor}
            />
            <Polygon
              points="13.2 2.8 4.2 13.8 11.2 13.8 10.2 21 19.6 9.8 12.6 9.8"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <Polygon points="12.6 4.8 7.5 12 11.8 12" fill={specular} />
          </>
        );

      case 'plus':
        return (
          <>
            <Rect
              x="10.8"
              y="4.6"
              width="3"
              height="15.4"
              rx="1.5"
              fill={shadowColor}
            />
            <Rect
              x="4.6"
              y="10.8"
              width="15.4"
              height="3"
              rx="1.5"
              fill={shadowColor}
            />
            <Rect
              x="10.5"
              y="4"
              width="3"
              height="16"
              rx="1.5"
              fill={bodyGrad}
            />
            <Rect
              x="4"
              y="10.5"
              width="16"
              height="3"
              rx="1.5"
              fill={bodyGrad}
            />
          </>
        );

      case 'minus':
        return (
          <>
            <Rect
              x="4.6"
              y="10.9"
              width="15.4"
              height="3"
              rx="1.5"
              fill={shadowColor}
            />
            <Rect
              x="4"
              y="10.5"
              width="16"
              height="3"
              rx="1.5"
              fill={bodyGrad}
            />
          </>
        );

      case 'briefcase':
        return (
          <>
            <Rect
              x="3.5"
              y="7.8"
              width="18"
              height="13"
              rx="3"
              fill={shadowColor}
            />
            <Path
              d="M8.5 7V5.2C8.5 4.0 9.4 3.2 10.6 3.2H13.4C14.6 3.2 15.5 4.0 15.5 5.2V7"
              fill="none"
              stroke={depthGrad}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <Rect
              x="3"
              y="7"
              width="18"
              height="13"
              rx="3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path d="M3 12H21" stroke={specular} strokeWidth="1.2" />
            <Rect
              x="10.2"
              y="10.4"
              width="3.6"
              height="3"
              rx="1"
              fill={goldGrad}
            />
          </>
        );

      case 'edit':
        return (
          <>
            <Rect
              x="3.8"
              y="4.8"
              width="14.5"
              height="16.5"
              rx="2.6"
              fill={shadowColor}
            />
            <Rect
              x="3.2"
              y="4.2"
              width="14.5"
              height="16.5"
              rx="2.6"
              fill="none"
              stroke={depthGrad}
              strokeWidth="1.9"
            />
            <Path
              d="M17.6 3.2C18.5 2.3 19.9 2.3 20.8 3.2C21.7 4.1 21.7 5.5 20.8 6.4L11.6 15.6L7.8 16.4L8.6 12.6L17.6 3.2Z"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            <Path
              d="M16.4 4.8L19.2 7.6"
              stroke={specular}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </>
        );

      case 'users':
        return (
          <>
            <Circle cx="9.6" cy="8.4" r="3.6" fill={shadowColor} />
            <Path
              d="M3.6 20.6C3.6 16.8 6.4 14.5 9.8 14.5C13.2 14.5 16 16.8 16 20.6"
              fill={depthGrad}
            />
            <Circle cx="15.8" cy="9.2" r="3" fill={depthGrad} />
            <Path
              d="M15.2 15.2C18.2 15.6 20.8 17.5 20.8 20.4H15.2"
              fill={goldGrad}
            />
            <Circle
              cx="9.2"
              cy="7.8"
              r="3.6"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Path
              d="M3.2 20C3.2 16.2 6.0 14 9.4 14C12.8 14 15.6 16.2 15.6 20"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle cx="8.1" cy="6.6" r="1.2" fill={specular} />
          </>
        );

      case 'play':
        return (
          <>
            <Polygon
              points="7.6,5.6 19.6,12.5 7.6,19.4"
              fill={shadowColor}
            />
            <Polygon
              points="7,5 19,12 7,19"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </>
        );

      case 'pause':
        return (
          <>
            <Rect x="7.5" y="5.6" width="3.8" height="14" rx="1.4" fill={shadowColor} />
            <Rect x="14.1" y="5.6" width="3.8" height="14" rx="1.4" fill={shadowColor} />
            <Rect
              x="7"
              y="5"
              width="3.8"
              height="14"
              rx="1.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Rect
              x="13.6"
              y="5"
              width="3.8"
              height="14"
              rx="1.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
          </>
        );

      case 'volume':
        return (
          <>
            <Polygon
              points="4,10 8.2,10 13.5,5.5 13.5,18.5 8.2,14 4,14"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <Path
              d="M16.5 8.8C17.8 10.1 17.8 13.9 16.5 15.2"
              stroke={lightTone}
              strokeWidth={sw}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M19 6.5C21.2 8.8 21.2 15.2 19 17.5"
              stroke={baseColor}
              strokeWidth={sw}
              strokeLinecap="round"
              fill="none"
            />
          </>
        );

      case 'volumeMute':
        return (
          <>
            <Polygon
              points="4,10 8.2,10 13.5,5.5 13.5,18.5 8.2,14 4,14"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <Line
              x1="16.5"
              y1="9.2"
              x2="21"
              y2="14.8"
              stroke={lightTone}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <Line
              x1="21"
              y1="9.2"
              x2="16.5"
              y2="14.8"
              stroke={lightTone}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        );

      case 'video':
        return (
          <>
            <Rect
              x="2.8"
              y="6.4"
              width="14.2"
              height="12.2"
              rx="3"
              fill={shadowColor}
            />
            <Rect
              x="2.4"
              y="5.8"
              width="14"
              height="12.2"
              rx="3"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Polygon
              points="16.4,9.6 21.6,7.1 21.6,16.9 16.4,14.4"
              fill={goldGrad}
              stroke={rimTone}
              strokeWidth="0.8"
              strokeLinejoin="round"
            />
            <Circle cx="7.4" cy="10" r="1.4" fill={specular} />
          </>
        );

      case 'zap':
        return (
          <>
            <Polygon
              points="13.5,3 6.2,13.8 11.8,13.8 10.6,21.5 18.2,10.2 12.6,10.2"
              fill={shadowColor}
            />
            <Polygon
              points="13,2.4 5.6,13.2 11.2,13.2 10,20.8 17.6,9.6 12,9.6"
              fill={goldGrad}
              stroke={rimTone}
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </>
        );

      case 'maximize':
        return (
          <>
            <Path
              d="M8.5 4H5a1 1 0 00-1 1v3.5M15.5 4H19a1 1 0 011 1v3.5M8.5 20H5a1 1 0 01-1-1v-3.5M15.5 20H19a1 1 0 001-1v-3.5"
              stroke={baseColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        );

      case 'info':
      case 'infoCircle':
      default:
        return (
          <>
            <Circle cx="12.5" cy="12.7" r="9.4" fill={shadowColor} />
            <Circle
              cx="12"
              cy="12"
              r="9.4"
              fill={bodyGrad}
              stroke={rimTone}
              strokeWidth="0.9"
            />
            <Circle cx="12" cy="8.2" r="1.2" fill="#FFFFFF" />
            <Line
              x1="12"
              y1="11.2"
              x2="12"
              y2="16.5"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          </>
        );
    }
  };

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={style}
      accessibilityLabel={accessibilityLabel || name}
    >
      <Defs>
        <LinearGradient
          id={`svk3dBody-${uid}`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <Stop offset="0%" stopColor={lightTone} />
          <Stop offset="52%" stopColor={baseColor} />
          <Stop offset="100%" stopColor={deepTone} />
        </LinearGradient>
        <LinearGradient
          id={`svk3dDepth-${uid}`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <Stop offset="0%" stopColor={baseColor} />
          <Stop offset="100%" stopColor={deepTone} />
        </LinearGradient>
        <LinearGradient
          id={`svk3dGold-${uid}`}
          x1="0%"
          y1="0%"
          x2="100%"
          y2="100%"
        >
          <Stop offset="0%" stopColor="#FDE68A" />
          <Stop offset="100%" stopColor="#F59E0B" />
        </LinearGradient>
        <RadialGradient id={`svk3dGlow-${uid}`} cx="35%" cy="30%" r="65%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <Stop offset="100%" stopColor={baseColor} stopOpacity="0.14" />
        </RadialGradient>
      </Defs>
      {render3DIcon()}
    </Svg>
  );
};
