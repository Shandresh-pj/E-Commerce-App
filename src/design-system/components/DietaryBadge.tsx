import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Svg, { Circle, Polygon, Rect } from 'react-native-svg';
import { DIETARY_COLORS } from '../tokens/colors';
import { useTheme } from '../../shared/context/ThemeContext';

export type DietaryType = 'veg' | 'non-veg';
export type DietaryFilter = 'all' | DietaryType;

export interface DietaryBadgeProps {
  type: DietaryType;
  size?: number;
  showLabel?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Standardized high-contrast dietary indicator:
 * - Pure Veg: Emerald green square border (#15803D) with solid centered circle on white fill
 * - Non-Veg: Deep crimson square border (#B91C1C) with solid upward triangle on white fill
 */
export const DietaryBadge: React.FC<DietaryBadgeProps> = ({
  type,
  size = 16,
  showLabel = false,
  style,
}) => {
  const isVeg = type === 'veg';
  const strokeColor = isVeg ? DIETARY_COLORS.veg : DIETARY_COLORS.nonVeg;
  const label = isVeg ? 'Pure Veg' : 'Non-Veg';

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.wrap, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 18 18">
        <Rect
          x="1.2"
          y="1.2"
          width="15.6"
          height="15.6"
          rx="3"
          fill={DIETARY_COLORS.white}
          stroke={strokeColor}
          strokeWidth="1.8"
        />
        {isVeg ? (
          <Circle cx="9" cy="9" r="4.2" fill={strokeColor} />
        ) : (
          <Polygon points="9,4.3 13.7,13.2 4.3,13.2" fill={strokeColor} />
        )}
      </Svg>
      {showLabel ? (
        <Text
          style={[
            styles.label,
            { color: strokeColor },
          ]}
        >
          {isVeg ? 'Veg' : 'Non-Veg'}
        </Text>
      ) : null}
    </View>
  );
};

const NON_VEG_PATTERN =
  /\b(chicken|mutton|beef|pork|fish|prawn|prawns|shrimp|crab|lobster|meat|lamb|turkey|duck|egg|eggs|omelette|keema|pepperoni|sausage|bacon|ham|seafood|salmon|tuna|non[- ]?veg)\b/i;

const VEG_PATTERN =
  /\b(veg|vegetarian|pure veg|vegan|paneer|tofu|salad|dal|lentil|vegetable|vegetables|broccoli|spinach|potato|tomato|onion|fruit|fruits|apple|mango|banana|berry|juice|smoothie|coffee|tea|latte|cake|pastry|sweet|ice ?cream|chocolate|cookie|biscuit|bread|roti|naan|dosa|idli|rice|pasta|cheese|milk|curd|yogurt|ghee|honey|nut|nuts|almond|cashew)\b/i;

/**
 * Infers dietary classification from explicit API fields first, falling back to safe keyword checks.
 */
export function resolveDietaryType(item?: {
  is_veg?: boolean | number | string | null;
  isVeg?: boolean | number | string | null;
  veg?: boolean | number | string | null;
  dietary?: string | null;
  food_type?: string | null;
  foodType?: string | null;
  name?: string | null;
  title?: string | null;
  category?: string | null;
} | null): DietaryType | null {
  if (!item || typeof item !== 'object') return null;

  const explicitFlag = item.is_veg ?? item.isVeg ?? item.veg;
  if (typeof explicitFlag === 'boolean') {
    return explicitFlag ? 'veg' : 'non-veg';
  }
  if (typeof explicitFlag === 'number') {
    if (explicitFlag === 1) return 'veg';
    if (explicitFlag === 0) return 'non-veg';
  }
  if (typeof explicitFlag === 'string') {
    const val = explicitFlag.trim().toLowerCase();
    if (['true', '1', 'veg', 'pure_veg', 'pure veg', 'vegetarian'].includes(val)) {
      return 'veg';
    }
    if (['false', '0', 'non-veg', 'non_veg', 'nonveg', 'non veg'].includes(val)) {
      return 'non-veg';
    }
  }

  const explicitText = String(
    item.dietary ?? item.food_type ?? item.foodType ?? '',
  )
    .trim()
    .toLowerCase();
  if (explicitText) {
    if (/non[-_ ]?veg/.test(explicitText)) return 'non-veg';
    if (/veg|vegan/.test(explicitText)) return 'veg';
  }

  const haystack = `${item.name ?? item.title ?? ''} ${item.category ?? ''}`;
  if (NON_VEG_PATTERN.test(haystack)) return 'non-veg';
  if (VEG_PATTERN.test(haystack)) return 'veg';

  return null;
}

export interface DietaryFilterPillsProps {
  value: DietaryFilter;
  onChange: (next: DietaryFilter) => void;
  style?: StyleProp<ViewStyle>;
}

const FILTER_OPTIONS: { key: DietaryFilter; label: string; badge?: DietaryType }[] = [
  { key: 'all', label: 'All' },
  { key: 'veg', label: 'Veg', badge: 'veg' },
  { key: 'non-veg', label: 'Non-Veg', badge: 'non-veg' },
];

export const DietaryFilterPills: React.FC<DietaryFilterPillsProps> = ({
  value,
  onChange,
  style,
}) => {
  const { tokens, isDark } = useTheme();

  return (
    <View style={[styles.filterRow, style]} accessibilityRole="radiogroup">
      {FILTER_OPTIONS.map(opt => {
        const selected = value === opt.key;
        const accent =
          opt.key === 'veg'
            ? DIETARY_COLORS.veg
            : opt.key === 'non-veg'
            ? DIETARY_COLORS.nonVeg
            : tokens.brand.primary;
        const softBg =
          opt.key === 'veg'
            ? isDark
              ? 'rgba(21, 128, 61, 0.22)'
              : DIETARY_COLORS.vegSoft
            : opt.key === 'non-veg'
            ? isDark
              ? 'rgba(185, 28, 28, 0.22)'
              : DIETARY_COLORS.nonVegSoft
            : tokens.brand.primarySoft;

        return (
          <Pressable
            key={opt.key}
            onPress={() => onChange(opt.key)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={`Filter ${opt.label}`}
            hitSlop={6}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: selected ? softBg : tokens.surface.glassStrong,
                borderColor: selected ? accent : tokens.surface.glassBorder,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
          >
            {opt.badge ? <DietaryBadge type={opt.badge} size={13} /> : null}
            <Text
              style={[
                styles.pillText,
                {
                  color: selected ? accent : tokens.content.secondary,
                  fontWeight: selected ? '800' : '600',
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: 11,
    borderRadius: 18,
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  pillText: {
    fontSize: 11.5,
    letterSpacing: 0.15,
  },
});

export default DietaryBadge;
