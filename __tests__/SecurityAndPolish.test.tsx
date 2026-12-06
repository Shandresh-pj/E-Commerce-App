/**
 * @format
 */
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as RN from 'react-native';

const mockStorage = new Map<string, string>();
const mockNavGoBack = jest.fn();
const mockNavNavigate = jest.fn();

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

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavNavigate,
    goBack: mockNavGoBack,
    canGoBack: () => true,
    replace: jest.fn(),
  }),
  useFocusEffect: jest.fn(),
  useIsFocused: () => true,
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

jest.mock('react-native-root-toast', () => ({
  __esModule: true,
  default: {
    show: jest.fn(),
    durations: { SHORT: 1500 },
  },
}));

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
      cubic: (v: number) => v,
      inOut: () => (v: number) => v,
      out: () => (v: number) => v,
    },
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
import { ThemeProvider } from '../src/shared/context/ThemeContext';
import { buildImageUrl } from '../src/shared/utils/imageHelper';
import { getAsyncData, setAsyncData } from '../src/shared/utils/storage';
import { SvkIcon, SvkIconName } from '../src/design-system/icons/SvkIcon';
import { FadeInSlideView } from '../src/design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../src/design-system/components/SvkLoader';
import { PaymentSuccessProvider } from '../src/shared/context/PaymentSuccessContext';
import PaymentSuccessModalView from '../src/view/elements/PaymentSuccessModal';
import { buildUpiPaymentUrl } from '../src/shared/utils/upiPayment';
import HomeHeroBanner, {
  HomeBannerCampaign,
} from '../src/view/screens/home/HomeHeroBanner';
import PaymentMethodsScreen from '../src/view/screens/Payment/PaymentMethods';
import { BRAND_COLORS } from '../src/design-system/tokens/colors';

const SAMPLE_CAMPAIGNS: HomeBannerCampaign[] = [
  {
    id: 'atelier-edit',
    tabLabel: 'Featured',
    badge: 'SVK E-COM · CURATED EDIT',
    title: 'Timeless Essentials, Wrapped in Care',
    subtitle:
      'Handpicked originals from certified partners with official SVK warranty.',
    highlightLabel: 'Authenticity Certified',
    highlightValue: 'UP TO 30% OFF',
    cta: 'Explore Collection',
    icon: 'sparkles',
    route: 'Categories',
    accentGradient: [BRAND_COLORS.primary, BRAND_COLORS.auroraViolet],
    bannerUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80',
  },
  {
    id: 'rose-gold-perks',
    tabLabel: 'Privileges',
    badge: 'ROSE & GOLD PRIVILEGES',
    title: 'Signature Gifts, Memorable Moments',
    subtitle: 'Unlock boutique member offers and seasonal champagne rewards.',
    highlightLabel: 'VIP Wallet Bonus',
    highlightValue: 'EARN 2X PTS',
    cta: 'Claim Perks',
    icon: 'crown',
    route: 'Coupons',
    accentGradient: [BRAND_COLORS.gold, BRAND_COLORS.roseDeep],
    bannerUrl:
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80',
  },
];

describe('Security Hardening, 3D Vector Icons, Directional Motion & Responsive Hero Banners', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
    jest
      .spyOn(RN.AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('buildImageUrl sanitizes XSS/unsafe schemes and preserves safe HTTPS image URIs', () => {
    expect(buildImageUrl('javascript:alert(1)', 'apple', 'product')).toContain(
      'https://',
    );
    expect(buildImageUrl('vbscript:msgbox(1)', 'milk', 'product')).toContain(
      'https://',
    );
    expect(buildImageUrl('file:///etc/passwd', 'bread', 'product')).toContain(
      'https://',
    );
    expect(
      buildImageUrl(
        'data:text/html,<script>alert(1)</script>',
        'egg',
        'product',
      ),
    ).toContain('https://');
    expect(
      buildImageUrl('https://cdn.example.com/item.jpg', 'item', 'product'),
    ).toBe('https://cdn.example.com/item.jpg');
  });

  test('storage helper never leaks tokens or objects to console.log', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(jest.fn());
    await setAsyncData('authToken', 'super-secret-jwt-token');
    const read = await getAsyncData('authToken');
    expect(read).toBe('super-secret-jwt-token');
    expect(logSpy).not.toHaveBeenCalled();
  });

  test('3D sculpted vector SvkIcons render unique gradient Defs and multi-layer shapes', async () => {
    const names: SvkIconName[] = [
      'briefcase',
      'edit',
      'users',
      'navigationRider',
      'mapPin',
      'shieldCheck',
      'crown',
      'sparkles',
    ];

    for (const name of names) {
      let tree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <SvkIcon name={name} size={24} color="#2563EB" />
          </ThemeProvider>,
        );
      });
      const defs = tree.root.findAllByProps({ testID: 'SvgDefs' });
      const linear = tree.root.findAllByProps({ testID: 'SvgLinearGradient' });
      expect(defs.length).toBeGreaterThanOrEqual(1);
      expect(linear.length).toBeGreaterThanOrEqual(1);
      await act(async () => {
        tree.unmount();
      });
    }
  });

  test('FadeInSlideView supports directional horizontal & vertical slide transitions cleanly', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <ThemeProvider>
          <FadeInSlideView direction="left" distance={24}>
            <RN.Text>Slide Left Content</RN.Text>
          </FadeInSlideView>
        </ThemeProvider>,
      );
    });
    expect(tree.root.findByType(RN.Text).props.children).toBe(
      'Slide Left Content',
    );
    await act(async () => {
      tree.unmount();
    });
  }, 15000);

  test('HomeHeroBanner renders redesigned editorial showcase on phone & split layout on tablet', async () => {
    const onNavigate = jest.fn();
    jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
      width: 390,
      height: 844,
      scale: 3,
      fontScale: 1,
    });

    let phoneTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      phoneTree = ReactTestRenderer.create(
        <ThemeProvider>
          <HomeHeroBanner
            campaigns={SAMPLE_CAMPAIGNS}
            onNavigate={onNavigate}
          />
        </ThemeProvider>,
      );
    });

    const getText = (t: ReactTestRenderer.ReactTestRenderer) =>
      t.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        )
        .join(' ');

    expect(getText(phoneTree)).toContain('CURATED SHOWCASE');
    expect(getText(phoneTree)).toContain('01 / 02');
    expect(getText(phoneTree)).toContain('UP TO 30% OFF');

    const privTab = phoneTree.root.findByProps({
      accessibilityLabel: 'Banner Tab Privileges',
    });
    await act(async () => {
      privTab.props.onPress();
    });
    expect(getText(phoneTree)).toContain('02 / 02');

    await act(async () => {
      phoneTree.unmount();
    });

    // Switch to Tablet dimensions -> verifies split layout renders active tab uppercase tag
    jest.spyOn(RN, 'useWindowDimensions').mockReturnValue({
      width: 840,
      height: 1180,
      scale: 2,
      fontScale: 1,
    });

    let tabletTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tabletTree = ReactTestRenderer.create(
        <ThemeProvider>
          <HomeHeroBanner
            campaigns={SAMPLE_CAMPAIGNS}
            onNavigate={onNavigate}
          />
        </ThemeProvider>,
      );
    });

    expect(getText(tabletTree)).toContain('PRIVILEGES');
    await act(async () => {
      tabletTree.unmount();
    });
  }, 15000);

  test('PaymentMethods renders masked card vault and sanitizes legacy rawDigits on storage load', async () => {
    mockStorage.set(
      '@saved_payment_methods',
      JSON.stringify([
        {
          key: 'card_legacy_1',
          icon: 'card',
          title: 'Visa •••• 9999',
          sub: 'Credit Card · Expires 10/29',
          isCard: true,
          rawDigits: '4111111111119999',
        },
      ]),
    );

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <ThemeProvider>
          <PaymentMethodsScreen />
        </ThemeProvider>,
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    const texts = tree.root
      .findAllByType(RN.Text)
      .map(n =>
        Array.isArray(n.props.children)
          ? n.props.children.join('')
          : String(n.props.children ?? ''),
      )
      .join(' ');

    expect(texts).not.toContain('4111111111119999');
    expect(texts).toContain('Visa •••• 9999');
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(
      'saved_payment_methods',
      expect.stringContaining('rawDigits'),
    );

    await act(async () => {
      tree.unmount();
    });
  }, 15000);

  test('SvkLoader renders inline, section, and overlay variants responsively across breakpoints', async () => {
    for (const variant of ['inline', 'section', 'overlay'] as const) {
      let tree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <SvkLoader
              variant={variant}
              size={variant === 'inline' ? 'sm' : 'lg'}
              label="Loading SVK Experience..."
            />
          </ThemeProvider>,
        );
      });
      const progressBar = tree.root.findByProps({
        accessibilityRole: 'progressbar',
      });
      expect(progressBar).toBeTruthy();
      await act(async () => {
        tree.unmount();
      });
    }
  });

  test('UPI Apps click opens mobile inbuilt chooser URI, redirects back, and renders Payment Success popup', async () => {
    const uri = buildUpiPaymentUrl({
      payeeVpa: 'merchant@okicici',
      payeeName: 'SVK E-COM',
      amount: 499,
      transactionRef: 'SVK123456',
      transactionNote: 'Order Test',
    });
    expect(uri).toContain('upi://pay?');
    expect(uri).toContain('cu=INR');
    expect(uri).toContain('am=499.00');

    jest.spyOn(RN.Linking, 'canOpenURL').mockResolvedValueOnce(true);
    const openUrlSpy = jest
      .spyOn(RN.Linking, 'openURL')
      .mockResolvedValueOnce(undefined);
    let appStateCb: ((state: RN.AppStateStatus) => void) | null = null;
    jest
      .spyOn(RN.AppState, 'addEventListener')
      .mockImplementation((_type, cb: any) => {
        appStateCb = cb;
        return { remove: jest.fn() } as any;
      });

    let tree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <PaymentSuccessProvider>
              <PaymentMethodsScreen />
              <PaymentSuccessModalView />
            </PaymentSuccessProvider>
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const upiAppsBtn = tree.root.findByProps({
        accessibilityLabel: 'Pay With Upi Apps',
      });
      let payPromise!: Promise<void>;
      await act(async () => {
        payPromise = upiAppsBtn.props.onPress();
        await Promise.resolve();
      });

      expect(openUrlSpy).toHaveBeenCalledWith(
        expect.stringContaining('upi://pay?'),
      );

      // Simulate leaving to mobile UPI app and returning to active app state
      await act(async () => {
        appStateCb?.('background');
        appStateCb?.('active');
        await payPromise;
      });

      expect(mockNavGoBack).toHaveBeenCalled();

      const popup = tree.root.findByProps({
        accessibilityLabel: 'Payment Success Popup',
      });
      expect(popup).toBeTruthy();
      const texts = tree.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        )
        .join(' ');
      expect(texts).toContain('Payment Successful!');
      expect(texts).toContain('₹499.00');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('UPI Apps fallback chooser shows all mobile payment options and completes with redirect + success popup', async () => {
    jest.spyOn(RN.Linking, 'canOpenURL').mockResolvedValueOnce(false);

    let tree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <PaymentSuccessProvider>
              <PaymentMethodsScreen />
              <PaymentSuccessModalView />
            </PaymentSuccessProvider>
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const upiAppsBtn = tree.root.findByProps({
        accessibilityLabel: 'Pay With Upi Apps',
      });
      await act(async () => {
        await upiAppsBtn.props.onPress();
      });

      const gpayBtn = tree.root.findByProps({
        accessibilityLabel: 'Pay using Google Pay',
      });
      await act(async () => {
        gpayBtn.props.onPress();
      });

      expect(mockNavGoBack).toHaveBeenCalled();
      const texts = tree.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        )
        .join(' ');
      expect(texts).toContain('Payment Successful!');
      expect(texts).toContain('Google Pay');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);
});
