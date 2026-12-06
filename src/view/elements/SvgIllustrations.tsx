import React, { useId } from 'react';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export interface IllustrationProps {
  size?: number;
  isDark?: boolean;
  style?: any;
}

// 1. 3D Empty Cart Illustration
export const EmptyCartIllustration: React.FC<IllustrationProps> = ({
  size = 160,
  isDark = true,
  style,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={`cartHalo-${uid}`} cx="50%" cy="48%" r="50%">
          <Stop
            offset="0%"
            stopColor="#3B82F6"
            stopOpacity={isDark ? '0.35' : '0.22'}
          />
          <Stop
            offset="70%"
            stopColor="#8B5CF6"
            stopOpacity={isDark ? '0.12' : '0.06'}
          />
          <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <SvgGradient id={`cart3DBag-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#60A5FA" />
          <Stop offset="55%" stopColor="#2563EB" />
          <Stop offset="100%" stopColor="#1E3A8A" />
        </SvgGradient>
        <SvgGradient id={`cartGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FDE68A" />
          <Stop offset="100%" stopColor="#F59E0B" />
        </SvgGradient>
      </Defs>

      <Circle cx="100" cy="100" r="82" fill={`url(#cartHalo-${uid})`} />
      <Circle
        cx="100"
        cy="100"
        r="60"
        stroke="#3B82F6"
        strokeWidth="1"
        strokeDasharray="5 6"
        opacity="0.4"
      />
      <Rect
        x="64"
        y="154"
        width="72"
        height="8"
        rx="4"
        fill="rgba(15, 23, 42, 0.22)"
      />

      {/* 3D Isometric Bag Depth Face */}
      <Polygon
        points="56,74 148,74 136,136 66,136"
        fill={isDark ? '#0D172B' : '#DBEAFE'}
      />
      <Path
        d="M52 70h96l-11 54a12 12 0 01-11.8 9.6H74.8A12 12 0 0163 124L52 70z"
        fill={`url(#cart3DBag-${uid})`}
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.5"
      />
      <Path
        d="M40 54h15l6 24"
        stroke="#60A5FA"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <Path
        d="M68 82h64"
        stroke="rgba(255,255,255,0.38)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <Circle
        cx="78"
        cy="148"
        r="9"
        fill={`url(#cartGold-${uid})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.2"
      />
      <Circle
        cx="122"
        cy="148"
        r="9"
        fill={`url(#cartGold-${uid})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.2"
      />
      <Path
        d="M132 42l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z"
        fill={`url(#cartGold-${uid})`}
      />
      <Circle cx="58" cy="48" r="3.5" fill="#22D3EE" />
    </Svg>
  );
};

// 2. 3D Empty Wishlist Illustration
export const EmptyWishlistIllustration: React.FC<IllustrationProps> = ({
  size = 160,
  isDark = true,
  style,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={`heartHalo-${uid}`} cx="50%" cy="48%" r="50%">
          <Stop
            offset="0%"
            stopColor="#FB7185"
            stopOpacity={isDark ? '0.35' : '0.24'}
          />
          <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <SvgGradient id={`heart3D-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FDA4AF" />
          <Stop offset="50%" stopColor="#F43F5E" />
          <Stop offset="100%" stopColor="#BE123C" />
        </SvgGradient>
        <SvgGradient id={`heartGold-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FDE68A" />
          <Stop offset="100%" stopColor="#F59E0B" />
        </SvgGradient>
      </Defs>

      <Circle cx="100" cy="100" r="82" fill={`url(#heartHalo-${uid})`} />
      <Circle
        cx="100"
        cy="100"
        r="58"
        stroke="#FB7185"
        strokeWidth="1"
        strokeDasharray="4 6"
        opacity="0.4"
      />

      <Path
        d="M104 148l-34-34c-12-12-12-32 0-44s32-12 44 0l10 10 10-10c12-12 32-12 44 0s12 32 0 44l-34 34z"
        fill="rgba(15, 23, 42, 0.2)"
      />
      <Path
        d="M100 144l-34-34c-12-12-12-32 0-44s32-12 44 0l10 10 10-10c12-12 32-12 44 0s12 32 0 44l-34 34z"
        fill={`url(#heart3D-${uid})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
      />
      <Path
        d="M74 78c6-8 16-8 22-2"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <Path
        d="M148 52l3 6 6 3-6 3-3 6-3-6-6-3 6-3 3-6z"
        fill={`url(#heartGold-${uid})`}
      />
      <Circle cx="48" cy="64" r="3.5" fill="#22D3EE" />
    </Svg>
  );
};

// 3. 3D No Orders Isometric Cube Box Illustration
export const NoOrdersIllustration: React.FC<IllustrationProps> = ({
  size = 160,
  isDark = true,
  style,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={`orderHalo-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop
            offset="0%"
            stopColor="#2563EB"
            stopOpacity={isDark ? '0.32' : '0.18'}
          />
          <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <SvgGradient id={`boxTop-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#93C5FD" />
          <Stop offset="100%" stopColor="#3B82F6" />
        </SvgGradient>
        <SvgGradient id={`boxLeft-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#2563EB" />
          <Stop offset="100%" stopColor="#1E3A8A" />
        </SvgGradient>
      </Defs>

      <Circle cx="100" cy="100" r="80" fill={`url(#orderHalo-${uid})`} />
      {/* 3D Isometric Cube Faces */}
      <Polygon
        points="100,46 150,72 100,98 50,72"
        fill={`url(#boxTop-${uid})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.2"
      />
      <Polygon
        points="50,72 100,98 100,152 50,126"
        fill={`url(#boxLeft-${uid})`}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.2"
      />
      <Polygon
        points="150,72 100,98 100,152 150,126"
        fill={isDark ? '#172554' : '#1D4ED8'}
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="1.2"
      />
      {/* Gold Ribbon */}
      <Polygon points="76,59 124,85 114,90 66,64" fill="#F5C451" />
      <Circle cx="100" cy="46" r="5" fill="#FDE68A" />
    </Svg>
  );
};

// 4. 3D No Results / Search Illustration
export const NoResultsIllustration: React.FC<IllustrationProps> = ({
  size = 160,
  isDark = true,
  style,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={`searchHalo-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop
            offset="0%"
            stopColor="#8B5CF6"
            stopOpacity={isDark ? '0.32' : '0.20'}
          />
          <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <SvgGradient id={`lensRim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#C4B5FD" />
          <Stop offset="100%" stopColor="#6D28D9" />
        </SvgGradient>
      </Defs>

      <Circle cx="100" cy="100" r="80" fill={`url(#searchHalo-${uid})`} />
      <Circle cx="96" cy="96" r="38" fill="rgba(15, 23, 42, 0.22)" />
      <Circle
        cx="92"
        cy="92"
        r="36"
        fill={isDark ? '#0D172B' : '#FFFFFF'}
        stroke={`url(#lensRim-${uid})`}
        strokeWidth="5"
      />
      <Path
        d="M118 118l32 32"
        stroke="#F59E0B"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <Path
        d="M74 78a22 22 0 0128-4"
        stroke="rgba(255,255,255,0.6)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </Svg>
  );
};

// 5. 3D Order / Payment Success Illustration
export const SuccessIllustration: React.FC<IllustrationProps> = ({
  size = 160,
  isDark = true,
  style,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={`successHalo-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop
            offset="0%"
            stopColor="#10B981"
            stopOpacity={isDark ? '0.35' : '0.22'}
          />
          <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <SvgGradient id={`success3D-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#6EE7B7" />
          <Stop offset="55%" stopColor="#10B981" />
          <Stop offset="100%" stopColor="#047857" />
        </SvgGradient>
      </Defs>

      <Circle cx="100" cy="100" r="80" fill={`url(#successHalo-${uid})`} />
      <Circle cx="104" cy="104" r="48" fill="rgba(15, 23, 42, 0.22)" />
      <Circle
        cx="100"
        cy="100"
        r="48"
        fill={`url(#success3D-${uid})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
      />
      <Path
        d="M78 102l15 15 30-30"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="48" cy="60" r="4.5" fill="#F5C451" />
      <Circle cx="152" cy="64" r="5" fill="#22D3EE" />
      <Circle cx="156" cy="136" r="4" fill="#10B981" />
      <Circle cx="44" cy="132" r="3.5" fill="#8B5CF6" />
    </Svg>
  );
};

// 6. 3D Connection / Generic Error Illustration
export const ConnectionErrorIllustration: React.FC<IllustrationProps> = ({
  size = 160,
  isDark = true,
  style,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      style={style}
    >
      <Defs>
        <RadialGradient id={`errHalo-${uid}`} cx="50%" cy="50%" r="50%">
          <Stop
            offset="0%"
            stopColor="#EF4444"
            stopOpacity={isDark ? '0.35' : '0.20'}
          />
          <Stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </RadialGradient>
        <SvgGradient id={`err3D-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FCA5A5" />
          <Stop offset="55%" stopColor="#EF4444" />
          <Stop offset="100%" stopColor="#B91C1C" />
        </SvgGradient>
      </Defs>

      <Circle cx="100" cy="100" r="80" fill={`url(#errHalo-${uid})`} />
      <Circle cx="104" cy="104" r="46" fill="rgba(15, 23, 42, 0.22)" />
      <Circle
        cx="100"
        cy="100"
        r="46"
        fill={`url(#err3D-${uid})`}
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="1.5"
      />
      <Path
        d="M100 76v32"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <Circle cx="100" cy="122" r="3.5" fill="#FFFFFF" />
    </Svg>
  );
};
