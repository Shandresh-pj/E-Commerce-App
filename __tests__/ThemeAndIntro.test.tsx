/**
 * @format
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as RN from 'react-native';

const mockStorage = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((key: string) =>
    Promise.resolve(mockStorage.get(key) ?? null),
  ),
  setItem: jest.fn((key: string, value: string) => {
    mockStorage.set(key, value);
    return Promise.resolve();
  }),
  removeItem: jest.fn((key: string) => {
    mockStorage.delete(key);
    return Promise.resolve();
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    SafeAreaProvider: ({ children }: any) =>
      ReactLib.createElement(View, null, children),
    SafeAreaView: ({ children, ...props }: any) =>
      ReactLib.createElement(View, props, children),
    useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }),
  };
});

jest.mock('react-native-linear-gradient', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return ({ children, ...props }: any) =>
    ReactLib.createElement(View, props, children);
});

jest.mock('react-native-reanimated', () => {
  const ReactLib = require('react');
  const { View, Text, ScrollView, Pressable } = require('react-native');
  const Animated = {
    View: ({ children, ...props }: any) =>
      ReactLib.createElement(View, props, children),
    Text: ({ children, ...props }: any) =>
      ReactLib.createElement(Text, props, children),
    ScrollView: ({ children, ...props }: any) =>
      ReactLib.createElement(ScrollView, props, children),
    Pressable: ({ children, ...props }: any) =>
      ReactLib.createElement(Pressable, props, children),
    createAnimatedComponent: (Comp: any) => Comp,
  };
  return {
    __esModule: true,
    default: Animated,
    ...Animated,
    useSharedValue: (init: any) => ({ value: init }),
    useAnimatedStyle: (fn: () => any) => {
      try {
        return fn();
      } catch {
        return {};
      }
    },
    useAnimatedScrollHandler: () => jest.fn(),
    withTiming: (val: any) => val,
    withSpring: (val: any) => val,
    withRepeat: (val: any) => val,
    withSequence: (...vals: any[]) => vals[0],
    withDelay: (_ms: number, val: any) => val,
    interpolate: (val: number, _inRange: number[], outRange: number[]) =>
      outRange[0] ?? val,
    interpolateColor: (_val: number, _inRange: number[], outRange: string[]) =>
      outRange[0] ?? '#2563EB',
    Extrapolation: { CLAMP: 'clamp' },
    Easing: {
      linear: (v: number) => v,
      ease: (v: number) => v,
      inOut: () => (v: number) => v,
      out: () => (v: number) => v,
    },
    FadeIn: { duration: () => ({ delay: () => ({}) }) },
    FadeInDown: { duration: () => ({ delay: () => ({}) }) },
  };
});

jest.mock('react-native-svg', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const makeMock =
    (name: string) =>
    ({ children, ...props }: any) =>
      ReactLib.createElement(
        View,
        { ...props, testID: props.testID || name },
        children,
      );
  return {
    __esModule: true,
    default: makeMock('Svg'),
    Svg: makeMock('Svg'),
    Path: makeMock('SvgPath'),
    Circle: makeMock('SvgCircle'),
    Rect: makeMock('SvgRect'),
    Line: makeMock('SvgLine'),
    Polyline: makeMock('SvgPolyline'),
    Polygon: makeMock('SvgPolygon'),
    Defs: makeMock('SvgDefs'),
    LinearGradient: makeMock('SvgLinearGradient'),
    RadialGradient: makeMock('SvgRadialGradient'),
    Stop: makeMock('SvgStop'),
  };
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeProvider, useTheme } from '../src/shared/context/ThemeContext';
import {
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
} from '../src/design-system/tokens/colors';
import { useResponsive } from '../src/hooks/useResponsive';
import { SvkIcon, SvkIconName } from '../src/design-system/icons/SvkIcon';
import { AnimatedCarousel } from '../src/design-system/components/AnimatedCarousel';
import { WelcomeScreen } from '../src/view/screens/splash/WelcomeScreen';
import { OnboardingScreen } from '../src/view/screens/onboarding/OnboardingScreen';

describe('ThemeProvider, responsive hooks, icons, and redesigned WelcomeScreen', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
    jest
      .spyOn(RN.AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
    RN.Dimensions.set({
      window: {
        width: 390,
        height: 844,
        scale: 3,
        fontScale: 1,
      },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('provides distinct Light and Dark palettes and toggles + persists mode', async () => {
    expect(LIGHT_THEME_COLORS.surface.base).not.toBe(
      DARK_THEME_COLORS.surface.base,
    );
    expect(LIGHT_THEME_COLORS.content.primary).not.toBe(
      DARK_THEME_COLORS.content.primary,
    );
    expect(LIGHT_THEME_COLORS.brand.rose).toBeTruthy();
    expect(DARK_THEME_COLORS.brand.gold).toBeTruthy();
    expect(LIGHT_THEME_COLORS.brand.accent).toBe(
      LIGHT_THEME_COLORS.brand.primary,
    );
    expect(DARK_THEME_COLORS.brand.accent).toBe(DARK_THEME_COLORS.brand.gold);
    expect(LIGHT_THEME_COLORS.surface.backdrop).toBeTruthy();
    expect(DARK_THEME_COLORS.gradients.aurora).toHaveLength(3);

    let latestCtx: ReturnType<typeof useTheme> | null = null;
    const Probe = () => {
      latestCtx = useTheme();
      return null;
    };

    await act(async () => {
      ReactTestRenderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    expect(latestCtx).not.toBeNull();
    expect(latestCtx!.isThemeReady).toBe(true);
    expect(latestCtx!.isDark).toBe(false);
    expect(latestCtx!.tokens.surface.base).toBe(
      LIGHT_THEME_COLORS.surface.base,
    );

    await act(async () => {
      latestCtx!.toggleTheme();
    });

    expect(latestCtx!.isDark).toBe(true);
    expect(latestCtx!.tokens.surface.base).toBe(DARK_THEME_COLORS.surface.base);
    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      '@app_theme_mode',
      'dark',
    );
  });

  test('hydrates saved dark preference from AsyncStorage', async () => {
    mockStorage.set('@app_theme_mode', 'dark');
    let latestCtx: ReturnType<typeof useTheme> | null = null;
    const Probe = () => {
      latestCtx = useTheme();
      return null;
    };

    await act(async () => {
      ReactTestRenderer.create(
        <ThemeProvider>
          <Probe />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    expect(latestCtx!.themeMode).toBe('dark');
    expect(latestCtx!.isDark).toBe(true);
    expect(latestCtx!.tokens.surface.base).toBe(DARK_THEME_COLORS.surface.base);
  });

  test('useResponsive adapts gridColumns and content constraints across breakpoints', async () => {
    let result: ReturnType<typeof useResponsive> | null = null;
    const Probe = () => {
      result = useResponsive();
      return null;
    };

    let tree!: ReactTestRenderer.ReactTestRenderer;

    // Portrait phone
    await act(async () => {
      RN.Dimensions.set({
        window: { width: 390, height: 844, scale: 3, fontScale: 1 },
      });
      tree = ReactTestRenderer.create(<Probe />);
    });
    expect(result!.isPhone).toBe(true);
    expect(result!.isTablet).toBe(false);
    expect(result!.gridColumns).toBe(2);
    expect(result!.cellWidth(390, 2, 16, 12)).toBeGreaterThan(150);

    // Landscape phone
    await act(async () => {
      RN.Dimensions.set({
        window: { width: 844, height: 390, scale: 3, fontScale: 1 },
      });
    });
    expect(result!.isLandscape).toBe(true);
    expect(result!.gridColumns).toBe(3);

    // Tablet portrait
    await act(async () => {
      RN.Dimensions.set({
        window: { width: 768, height: 1024, scale: 2, fontScale: 1 },
      });
    });
    expect(result!.isTablet).toBe(true);
    expect(result!.gridColumns).toBe(3);
    expect(result!.formMaxWidth).toBe(480);

    // Large tablet / desktop
    await act(async () => {
      RN.Dimensions.set({
        window: { width: 1100, height: 900, scale: 2, fontScale: 1 },
      });
    });
    expect(result!.isLargeTablet).toBe(true);
    expect(result!.gridColumns).toBe(4);

    await act(async () => {
      tree.unmount();
    });
  });

  test('SvkIcon renders specific vector geometry for newly added icon names', async () => {
    const names: SvkIconName[] = [
      'sparkles',
      'crown',
      'sun',
      'moon',
      'qrCode',
      'settings',
      'gift',
      'logout',
      'menu',
      'sort',
    ];

    const shapeIds = new Set([
      'SvgPath',
      'SvgCircle',
      'SvgRect',
      'SvgLine',
      'SvgPolyline',
      'SvgPolygon',
    ]);
    const iconSignatures: string[] = [];

    for (const name of names) {
      let tree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        tree = ReactTestRenderer.create(
          <SvkIcon name={name} size={20} color="#1E40AF" />,
        );
      });
      const shapeNodes = tree.root
        .findAllByType(RN.View)
        .filter(n => shapeIds.has(n.props.testID));
      expect(shapeNodes.length).toBeGreaterThan(0);
      iconSignatures.push(
        shapeNodes
          .map(n =>
            JSON.stringify([
              n.props.testID,
              n.props.d,
              n.props.cx,
              n.props.cy,
              n.props.r,
              n.props.x,
              n.props.y,
              n.props.x1,
              n.props.y1,
              n.props.x2,
              n.props.y2,
              n.props.points,
            ]),
          )
          .join('|'),
      );
      await act(async () => {
        tree.unmount();
      });
    }

    // Ensure every checked icon name maps to a distinct icon shape (not a single fallback)
    expect(new Set(iconSignatures).size).toBe(names.length);
  });

  test('WelcomeScreen renders signature luxury intro copy and toggles theme interactively', async () => {
    const navigation = { navigate: jest.fn(), replace: jest.fn() };
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(
        <ThemeProvider>
          <WelcomeScreen navigation={navigation} />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    const textNodes = renderer.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      );

    const joined = textNodes.join(' ');
    expect(joined).toContain('SVK SIGNATURE COLLECTION');
    expect(joined).toContain('Curated Luxury');
    expect(joined).toContain('Effortlessly Yours');
    expect(joined).toContain('Curated Originals');

    // Switch flagship spotlight pillar tabs (Catalog -> Dispatch -> Pay)
    const dispatchTab = renderer.root.findByProps({
      accessibilityLabel: 'Show Dispatch',
    });
    await act(async () => {
      dispatchTab.props.onPress();
    });
    const dispatchTexts = renderer.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      )
      .join(' ');
    expect(dispatchTexts).toContain('10-Min Doorstep ETA');

    const payTab = renderer.root.findByProps({
      accessibilityLabel: 'Show Pay',
    });
    await act(async () => {
      payTab.props.onPress();
    });
    const payTexts = renderer.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      )
      .join(' ');
    expect(payTexts).toContain('One-Tap Checkout');

    // Interactive ThemeTogglePill starts in Light mode -> Accessibility label "Switch to Dark Mode"
    const toggleBtn = renderer.root.findByProps({
      accessibilityLabel: 'Switch to Dark Mode',
    });
    await act(async () => {
      toggleBtn.props.onPress();
    });

    // After toggle, accessibility label switches to "Switch to Light Mode"
    const lightToggleBtn = renderer.root.findByProps({
      accessibilityLabel: 'Switch to Light Mode',
    });
    expect(lightToggleBtn).toBeTruthy();

    await act(async () => {
      renderer.unmount();
    });
  });

  test('AnimatedCarousel renders slides, handles indicator jumps, and OnboardingScreen cycles slides + theme', async () => {
    const onIndexChange = jest.fn();
    let carouselTree!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      carouselTree = ReactTestRenderer.create(
        <ThemeProvider>
          <AnimatedCarousel
            data={['Slide One', 'Slide Two', 'Slide Three']}
            itemWidth={320}
            itemGap={12}
            onIndexChange={onIndexChange}
            renderItem={({ item }) => <RN.Text>{item}</RN.Text>}
          />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    const slide2Btn = carouselTree.root.findByProps({
      accessibilityLabel: 'Slide 2',
    });
    await act(async () => {
      slide2Btn.props.onPress();
    });
    expect(onIndexChange).toHaveBeenCalledWith(1);

    await act(async () => {
      carouselTree.unmount();
    });

    const navigation = { replace: jest.fn(), navigate: jest.fn() };
    let onboardingTree!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      onboardingTree = ReactTestRenderer.create(
        <ThemeProvider>
          <OnboardingScreen navigation={navigation} />
        </ThemeProvider>,
      );
      await Promise.resolve();
    });

    const initialTexts = onboardingTree.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      );
    const combined = initialTexts.join(' ');
    expect(combined).toContain('Handpicked With Love');
    expect(combined).toContain('Wrapped With Warmth');
    expect(combined).toContain('01 / 04');

    const continueBtn = onboardingTree.root.findByProps({
      accessibilityLabel: 'Continue',
    });
    await act(async () => {
      continueBtn.props.onPress();
    });

    const afterTexts = onboardingTree.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      );
    expect(afterTexts.join(' ')).toContain('02 / 04');

    // Step through to slides 3 & 4 and verify Enter SVK MART + Previous slide button
    await act(async () => {
      onboardingTree.root
        .findByProps({ accessibilityLabel: 'Continue' })
        .props.onPress();
    });
    await act(async () => {
      onboardingTree.root
        .findByProps({ accessibilityLabel: 'Continue' })
        .props.onPress();
    });
    const finalSlideTexts = onboardingTree.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      )
      .join(' ');
    expect(finalSlideTexts).toContain('04 / 04');
    expect(finalSlideTexts).toContain('Enter SVK MART');

    // Step backward via Previous slide button
    const prevBtn = onboardingTree.root.findByProps({
      accessibilityLabel: 'Previous slide',
    });
    await act(async () => {
      prevBtn.props.onPress();
    });
    const backTexts = onboardingTree.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      )
      .join(' ');
    expect(backTexts).toContain('03 / 04');

    await act(async () => {
      onboardingTree.unmount();
    });
  });
});
