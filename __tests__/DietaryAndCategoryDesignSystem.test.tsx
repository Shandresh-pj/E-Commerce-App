jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
  removeItem: jest.fn().mockResolvedValue(undefined),
}));

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  CATEGORY_COLORS,
  DIETARY_COLORS,
  resolveCategoryAccent,
} from '../src/design-system/tokens/colors';
import {
  DietaryBadge,
  DietaryFilterPills,
  resolveDietaryType,
} from '../src/design-system/components/DietaryBadge';
import { MOTION } from '../src/design-system/tokens/motion';

describe('Premium Category Color Matrix & Dietary Symbols', () => {
  test('defines exact PDF category accent colors and soft tint surfaces', () => {
    expect(CATEGORY_COLORS.canvas.accent).toBe('#0F172A');
    expect(CATEGORY_COLORS.canvas.soft).toBe('#F8FAFC');
    expect(CATEGORY_COLORS.brand.accent).toBe('#1E3A8A');
    expect(CATEGORY_COLORS.brand.soft).toBe('#EFF6FF');
    expect(CATEGORY_COLORS.starters.accent).toBe('#D97706');
    expect(CATEGORY_COLORS.starters.soft).toBe('#FFFBEB');
    expect(CATEGORY_COLORS.mains.accent).toBe('#B91C1C');
    expect(CATEGORY_COLORS.mains.soft).toBe('#FEF2F2');
    expect(CATEGORY_COLORS.healthy.accent).toBe('#15803D');
    expect(CATEGORY_COLORS.healthy.soft).toBe('#F0FDF4');
    expect(CATEGORY_COLORS.beverages.accent).toBe('#0369A1');
    expect(CATEGORY_COLORS.beverages.soft).toBe('#F0F9FF');
    expect(CATEGORY_COLORS.desserts.accent).toBe('#7E22CE');
    expect(CATEGORY_COLORS.desserts.soft).toBe('#FAF5FF');
    expect(CATEGORY_COLORS.combos.accent).toBe('#0F766E');
    expect(CATEGORY_COLORS.combos.soft).toBe('#F0FDFA');
  });

  test('resolveCategoryAccent maps common category names cleanly', () => {
    expect(resolveCategoryAccent('Crispy Starters').key).toBe('starters');
    expect(resolveCategoryAccent('Signature Biryani').key).toBe('mains');
    expect(resolveCategoryAccent('Fresh Organic Salads').key).toBe('healthy');
    expect(resolveCategoryAccent('Cold Brews & Juices').key).toBe('beverages');
    expect(resolveCategoryAccent('Bakery Cakes').key).toBe('desserts');
    expect(resolveCategoryAccent('Family Combos').key).toBe('combos');
    expect(resolveCategoryAccent('').key).toBe('brand');
  });

  test('resolveDietaryType respects explicit flags and falls back safely', () => {
    expect(resolveDietaryType({ is_veg: true, name: 'Mystery Bowl' })).toBe('veg');
    expect(resolveDietaryType({ is_veg: false, name: 'Mystery Bowl' })).toBe('non-veg');
    expect(resolveDietaryType({ food_type: 'non_veg' })).toBe('non-veg');
    expect(resolveDietaryType({ name: 'Farm Fresh Chicken' })).toBe('non-veg');
    expect(resolveDietaryType({ name: 'Paneer Salad Bowl' })).toBe('veg');
    expect(resolveDietaryType({ name: 'Wireless Headphones' })).toBeNull();
  });

  test('DietaryBadge renders accessible Pure Veg and Non-Veg indicators', () => {
    let vegTree!: ReactTestRenderer.ReactTestRenderer;
    let nonVegTree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      vegTree = ReactTestRenderer.create(<DietaryBadge type="veg" showLabel />);
      nonVegTree = ReactTestRenderer.create(
        <DietaryBadge type="non-veg" showLabel />,
      );
    });
    expect(DIETARY_COLORS.veg).toBe('#15803D');
    expect(DIETARY_COLORS.nonVeg).toBe('#B91C1C');
    expect(
      vegTree.root.findByProps({ accessibilityLabel: 'Pure Veg' }),
    ).toBeTruthy();
    expect(
      nonVegTree.root.findByProps({ accessibilityLabel: 'Non-Veg' }),
    ).toBeTruthy();
  });

  test('DietaryFilterPills fires onChange when toggled', () => {
    const onChange = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(
        <DietaryFilterPills value="all" onChange={onChange} />,
      );
    });
    const vegBtn = tree.root.findByProps({ accessibilityLabel: 'Filter Veg' });
    ReactTestRenderer.act(() => {
      vegBtn.props.onPress();
    });
    expect(onChange).toHaveBeenCalledWith('veg');
  });

  test('MOTION tokens define 60fps tactile press & category switch curves', () => {
    expect(MOTION.press.scale).toBe(0.97);
    expect(MOTION.press.duration).toBe(120);
    expect(MOTION.categorySwitch.duration).toBe(220);
    expect(MOTION.categorySwitch.bezier).toEqual([0.22, 1, 0.36, 1]);
  });
});
