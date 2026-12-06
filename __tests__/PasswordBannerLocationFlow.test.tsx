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

jest.mock('react-native-root-toast', () => ({
  __esModule: true,
  default: {
    show: jest.fn(),
    durations: { SHORT: 1500 },
  },
}));

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void) => {
    const ReactLib = require('react');
    ReactLib.useEffect(() => cb(), [cb]);
  },
  useNavigation: () => ({
    navigate: jest.fn(),
    replace: jest.fn(),
    goBack: jest.fn(),
  }),
}));

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    getCurrentPosition: jest.fn((success: any) =>
      success({ coords: { latitude: 13.0827, longitude: 80.2707 } }),
    ),
    watchPosition: jest.fn(() => 1),
    clearWatch: jest.fn(),
    requestAuthorization: jest.fn(),
  },
}));

jest.mock('react-native-webview', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    WebView: (props: any) => ReactLib.createElement(View, props),
  };
});

const mockIsLocationEnabled = jest.fn(() => Promise.resolve(false));
jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    isLocationEnabled: (...args: any[]) =>
      (mockIsLocationEnabled as any)(...args),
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

import axios from 'axios';
import authService from '../src/shared/services/auth.service';
import {
  CUSTOMER_USER_TYPE,
  persistCustomerSession,
} from '../src/shared/services/customerSession';
import { ThemeProvider } from '../src/shared/context/ThemeContext';
import SetPasswordScreen from '../src/view/screens/Password/SetPasswordScreen';
import ChangePasswordScreen from '../src/view/screens/Password/ChangePasswordScreen';
import {
  HomeHeroBanner,
  HomeBannerCampaign,
} from '../src/view/screens/home/HomeHeroBanner';
import HomeScreen from '../src/view/screens/home/Home';
import MapScreen from '../src/view/screens/Map/MapScreen';
import LocationPermission from '../src/view/screens/LocationPermission/LocationPermission';
import PaymentMethodsScreen from '../src/view/screens/Payment/PaymentMethods';
import SvkLogo from '../src/design-system/logo/SvkLogo';
import { MovingBackground } from '../src/view/elements/MovingBackground';
import { AttractiveProductCard } from '../src/view/elements/AttractiveProductCard';
import InteractivePaymentCard from '../src/view/screens/Payment/InteractivePaymentCard';
import { PremiumTabBar } from '../src/navigation/PremiumTabBar';
import * as mainService from '../src/shared/services/main-service';
import {
  getLocationChoice,
  reverseGeocodePlaceName,
  stripCoordinateText,
} from '../src/shared/utils/locationService';
import { BRAND_COLORS } from '../src/design-system/tokens/colors';

const extractAllText = (root: ReactTestRenderer.ReactTestInstance) =>
  root
    .findAllByType(RN.Text)
    .map(n =>
      Array.isArray(n.props.children)
        ? n.props.children.join('')
        : String(n.props.children ?? ''),
    )
    .join(' ');

describe('Password Set/Change, Home Banner Showcase, and Location+Push Home Gate', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
    mockIsLocationEnabled.mockResolvedValue(false);
    jest
      .spyOn(RN.AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
    RN.Dimensions.set({
      window: { width: 390, height: 844, scale: 3, fontScale: 1 },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('authService.setPassword and changePassword call Customer endpoints with Bearer token', async () => {
    await persistCustomerSession({
      user: {
        id: 15,
        name: 'Ananya',
        email: 'ananya@svk.com',
        userType: CUSTOMER_USER_TYPE,
      },
      accessToken: 'svk_customer_token_123',
    });

    const postSpy = jest.spyOn(axios, 'post').mockResolvedValue({
      status: 200,
      data: { success: true, message: 'Password updated' },
    } as any);

    await authService.setPassword({
      email: 'ananya@svk.com',
      newPassword: 'StrongPass@99',
      confirmPassword: 'StrongPass@99',
      otp: '445566',
    });

    expect(postSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/set-password'),
      expect.objectContaining({
        email: 'ananya@svk.com',
        newPassword: 'StrongPass@99',
        otp: '445566',
        userType: 'Customer',
      }),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer svk_customer_token_123',
        }),
      }),
    );

    await authService.changePassword({
      currentPassword: 'OldPass@11',
      newPassword: 'NewPass@22',
      confirmPassword: 'NewPass@22',
      email: 'ananya@svk.com',
    });

    expect(postSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/change-password'),
      expect.objectContaining({
        currentPassword: 'OldPass@11',
        newPassword: 'NewPass@22',
        userType: 'Customer',
      }),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer svk_customer_token_123',
        }),
      }),
    );
  });

  test('SetPasswordScreen & ChangePasswordScreen validate inputs, submit, and show server confirmation', async () => {
    const setSpy = jest
      .spyOn(authService, 'setPassword')
      .mockResolvedValueOnce({
        status: 200,
        data: {
          success: true,
          message: 'Customer password configured cleanly.',
        },
      } as any);

    const navigation = {
      navigate: jest.fn(),
      replace: jest.fn(),
      goBack: jest.fn(),
      canGoBack: () => true,
    };
    let setTree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        setTree = ReactTestRenderer.create(
          <ThemeProvider>
            <SetPasswordScreen
              navigation={navigation}
              route={{ params: { email: 'kiran@svk.com' } }}
            />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const newPassInput = setTree.root.findByProps({
        accessibilityLabel: 'New Password Input',
      });
      const confirmPassInput = setTree.root.findByProps({
        accessibilityLabel: 'Confirm Password Input',
      });

      await act(async () => {
        newPassInput.props.onChangeText('VaultPass@2026');
        confirmPassInput.props.onChangeText('VaultPass@2026');
      });

      expect(extractAllText(setTree.root)).toContain('Vault-Grade');

      const submitBtn = setTree.root.findByProps({
        accessibilityLabel: 'Submit Password Action',
      });
      await act(async () => {
        await submitBtn.props.onPress();
      });

      expect(setSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'kiran@svk.com',
          newPassword: 'VaultPass@2026',
          userType: 'Customer',
        }),
      );
      expect(extractAllText(setTree.root)).toContain(
        'Password Set Successfully',
      );
      expect(extractAllText(setTree.root)).toContain(
        'Customer password configured cleanly.',
      );
    } finally {
      await act(async () => {
        setTree?.unmount();
      });
    }

    const changeSpy = jest
      .spyOn(authService, 'changePassword')
      .mockResolvedValueOnce({
        status: 200,
        data: {
          success: true,
          message: 'Password rotated for Customer account.',
        },
      } as any);

    let changeTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        changeTree = ReactTestRenderer.create(
          <ThemeProvider>
            <ChangePasswordScreen
              navigation={navigation}
              route={{ params: { email: 'kiran@svk.com' } }}
            />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const curInput = changeTree.root.findByProps({
        accessibilityLabel: 'Current Password Input',
      });
      const newInput = changeTree.root.findByProps({
        accessibilityLabel: 'New Password Input',
      });
      const confInput = changeTree.root.findByProps({
        accessibilityLabel: 'Confirm Password Input',
      });

      await act(async () => {
        curInput.props.onChangeText('OldPass@123');
        newInput.props.onChangeText('FreshVault@99');
        confInput.props.onChangeText('FreshVault@99');
      });

      const submitBtn = changeTree.root.findByProps({
        accessibilityLabel: 'Submit Password Action',
      });
      await act(async () => {
        await submitBtn.props.onPress();
      });

      expect(changeSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          currentPassword: 'OldPass@123',
          newPassword: 'FreshVault@99',
          userType: 'Customer',
        }),
      );
      expect(extractAllText(changeTree.root)).toContain(
        'Password Changed Successfully',
      );
    } finally {
      await act(async () => {
        changeTree?.unmount();
      });
    }
  });

  test('HomeHeroBanner renders responsive mobile & tablet split banners with tab selection', async () => {
    const campaigns: HomeBannerCampaign[] = [
      {
        id: 'atelier',
        tabLabel: 'Atelier',
        badge: 'SVK ATELIER',
        title: 'Timeless Essentials',
        subtitle: 'Certified luxury craftsmanship.',
        highlightLabel: 'Verified Originals',
        highlightValue: 'UP TO 30% OFF',
        cta: 'Explore',
        icon: 'sparkles',
        route: 'Categories',
        accentGradient: [BRAND_COLORS.primary, BRAND_COLORS.auroraViolet],
        bannerUrl: 'https://example.com/1.jpg',
      },
      {
        id: 'vip',
        tabLabel: 'Privileges',
        badge: 'VIP PERKS',
        title: 'Signature Rewards',
        subtitle: 'Instant champagne rewards.',
        highlightLabel: 'VIP Bonus',
        highlightValue: 'EARN 2X PTS',
        cta: 'Claim',
        icon: 'crown',
        route: 'Coupons',
        accentGradient: [BRAND_COLORS.gold, BRAND_COLORS.roseDeep],
        bannerUrl: 'https://example.com/2.jpg',
      },
    ];

    const onNavigate = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <HomeHeroBanner campaigns={campaigns} onNavigate={onNavigate} />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      expect(extractAllText(tree.root)).toContain('CURATED SHOWCASE');
      expect(extractAllText(tree.root)).toContain('01 / 02');
      expect(extractAllText(tree.root)).toContain('UP TO 30% OFF');

      const tab2 = tree.root.findByProps({
        accessibilityLabel: 'Banner Tab Privileges',
      });
      await act(async () => {
        tab2.props.onPress();
      });
      expect(extractAllText(tree.root)).toContain('02 / 02');

      // Switch to tablet breakpoint and confirm split layout renders cleanly
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 820, height: 1024, scale: 2, fontScale: 1 },
        });
      });
      expect(extractAllText(tree.root)).toContain('PRIVILEGES');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('LocationPermission gate blocks Home until Location, GPS, and Push are enabled', async () => {
    const origOS = RN.Platform.OS;
    const origVer = RN.Platform.Version;
    Object.defineProperty(RN.Platform, 'OS', {
      value: 'android',
      configurable: true,
    });
    Object.defineProperty(RN.Platform, 'Version', {
      value: 33,
      configurable: true,
    });

    const checkSpy = jest
      .spyOn(RN.PermissionsAndroid, 'check')
      .mockResolvedValue(false as any);
    const reqMultSpy = jest
      .spyOn(RN.PermissionsAndroid, 'requestMultiple')
      .mockResolvedValue({
        'android.permission.ACCESS_FINE_LOCATION':
          RN.PermissionsAndroid.RESULTS.DENIED,
        'android.permission.ACCESS_COARSE_LOCATION':
          RN.PermissionsAndroid.RESULTS.DENIED,
      } as any);
    const reqSingleSpy = jest
      .spyOn(RN.PermissionsAndroid, 'request')
      .mockResolvedValue(RN.PermissionsAndroid.RESULTS.DENIED as any);

    const navigation = { reset: jest.fn(), goBack: jest.fn() };
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <LocationPermission navigation={navigation} />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const enableBtn = tree.root.findByProps({
        accessibilityLabel: 'Enable Location and Push',
      });

      // Attempt 1: Location denied -> MUST NOT enter Home
      await act(async () => {
        await enableBtn.props.onPress();
      });
      expect(navigation.reset).not.toHaveBeenCalled();
      expect(extractAllText(tree.root)).toContain(
        'Location permission is required',
      );

      // Attempt 2: Location granted, GPS enabled, but Push denied -> MUST NOT enter Home
      checkSpy.mockImplementation(
        async (perm: any) =>
          perm === RN.PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
      reqMultSpy.mockResolvedValue({
        'android.permission.ACCESS_FINE_LOCATION':
          RN.PermissionsAndroid.RESULTS.GRANTED,
        'android.permission.ACCESS_COARSE_LOCATION':
          RN.PermissionsAndroid.RESULTS.GRANTED,
      } as any);
      mockIsLocationEnabled.mockResolvedValue(true);

      await act(async () => {
        await enableBtn.props.onPress();
      });
      expect(navigation.reset).not.toHaveBeenCalled();
      expect(extractAllText(tree.root)).toContain(
        'Push notification permission is required',
      );

      // Attempt 3: All permissions granted (Location + GPS + Push) -> navigates cleanly to Home
      checkSpy.mockResolvedValue(true as any);
      reqSingleSpy.mockResolvedValue(
        RN.PermissionsAndroid.RESULTS.GRANTED as any,
      );

      await act(async () => {
        await enableBtn.props.onPress();
      });

      expect(navigation.reset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home' }],
      });
    } finally {
      Object.defineProperty(RN.Platform, 'OS', {
        value: origOS,
        configurable: true,
      });
      Object.defineProperty(RN.Platform, 'Version', {
        value: origVer,
        configurable: true,
      });
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('HomeScreen requires location permission via mandatory gate and omits Location Disabled/Enabled strip below searchbox', async () => {
    const origOS = RN.Platform.OS;
    const origVer = RN.Platform.Version;
    Object.defineProperty(RN.Platform, 'OS', {
      value: 'android',
      configurable: true,
    });
    Object.defineProperty(RN.Platform, 'Version', {
      value: 33,
      configurable: true,
    });

    jest.spyOn(mainService, 'fetchAllProducts').mockResolvedValue({
      items: [],
      totalPages: 1,
      totalCount: 0,
      currentPage: 1,
    });
    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);

    const checkSpy = jest
      .spyOn(RN.PermissionsAndroid, 'check')
      .mockResolvedValue(false as any);
    const reqMultSpy = jest
      .spyOn(RN.PermissionsAndroid, 'requestMultiple')
      .mockResolvedValue({
        'android.permission.ACCESS_FINE_LOCATION':
          RN.PermissionsAndroid.RESULTS.DENIED,
        'android.permission.ACCESS_COARSE_LOCATION':
          RN.PermissionsAndroid.RESULTS.DENIED,
      } as any);
    jest
      .spyOn(RN.PermissionsAndroid, 'request')
      .mockResolvedValue(RN.PermissionsAndroid.RESULTS.GRANTED as any);
    mockIsLocationEnabled.mockResolvedValue(false);

    const navigation = { navigate: jest.fn(), replace: jest.fn() };
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <HomeScreen navigation={navigation} />
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      // Mandatory Location Permission Gate opens automatically on Home when location/GPS is missing
      const gateModal = tree.root.findByProps({
        accessibilityLabel: 'Home Location Permission Modal',
      });
      expect(gateModal).toBeTruthy();
      expect(extractAllText(tree.root)).toContain(
        'Location Permission Required',
      );
      expect(
        tree.root.findAllByProps({ accessibilityLabel: 'Deny Location Access' })
          .length,
      ).toBe(0);

      // Searchbox area NEVER shows Location Disabled / Location Enabled status text
      const initialText = extractAllText(tree.root);
      expect(initialText).not.toContain('Location Disabled');
      expect(initialText).not.toContain('Location Enabled');

      // Pressing Allow when OS denies permission keeps mandatory gate open with guidance
      const allowBtn = tree.root.findByProps({
        accessibilityLabel: 'Allow Location Access',
      });
      await act(async () => {
        await allowBtn.props.onPress();
      });
      expect(
        tree.root.findAllByProps({
          accessibilityLabel: 'Home Location Permission Modal',
        }).length,
      ).toBeGreaterThan(0);

      // Grant permission & active GPS -> pressing Allow closes gate and persists 'allowed'
      checkSpy.mockResolvedValue(true as any);
      reqMultSpy.mockResolvedValue({
        'android.permission.ACCESS_FINE_LOCATION':
          RN.PermissionsAndroid.RESULTS.GRANTED,
        'android.permission.ACCESS_COARSE_LOCATION':
          RN.PermissionsAndroid.RESULTS.GRANTED,
      } as any);
      mockIsLocationEnabled.mockResolvedValue(true);

      const retryAllowBtn = tree.root.findByProps({
        accessibilityLabel: 'Allow Location Access',
      });
      await act(async () => {
        await retryAllowBtn.props.onPress();
      });

      expect(await getLocationChoice()).toBe('allowed');
      const finalText = extractAllText(tree.root);
      expect(finalText).not.toContain('Location Disabled');
      expect(finalText).not.toContain('Location Enabled');
    } finally {
      Object.defineProperty(RN.Platform, 'OS', {
        value: origOS,
        configurable: true,
      });
      Object.defineProperty(RN.Platform, 'Version', {
        value: origVer,
        configurable: true,
      });
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('MovingBackground and PremiumTabBar render Light/Dark luxury design and responsive tabs with cart badge', async () => {
    mockStorage.set(
      '@cart',
      JSON.stringify([
        { id: 1, quantity: 2 },
        { id: 2, quantity: 1 },
      ]),
    );

    const mockTabState: any = {
      index: 0,
      routes: [
        { key: 'k-home', name: 'HomeTab' },
        { key: 'k-cat', name: 'ProductList' },
        { key: 'k-wish', name: 'WishList' },
        { key: 'k-cart', name: 'Cart' },
        { key: 'k-prof', name: 'AccountTab' },
      ],
    };
    const mockTabNav: any = {
      navigate: jest.fn(),
      emit: jest.fn(() => ({ defaultPrevented: false })),
    };

    let tree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <MovingBackground>
              <RN.Text>Unified Atelier Surface</RN.Text>
              <PremiumTabBar
                state={mockTabState}
                navigation={mockTabNav}
                descriptors={{}}
                insets={{ top: 0, right: 0, bottom: 34, left: 0 }}
              />
            </MovingBackground>
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const txt = extractAllText(tree.root);
      expect(txt).toContain('Unified Atelier Surface');
      expect(txt).toContain('Home');
      expect(txt).toContain('Catalog');
      expect(txt).toContain('Wishlist');
      expect(txt).toContain('Cart');
      expect(txt).toContain('Profile');
      expect(txt).toContain('3');

      const cartTab = tree.root.findByProps({ accessibilityLabel: 'Cart Tab' });
      await act(async () => {
        cartTab.props.onPress();
      });
      expect(mockTabNav.navigate).toHaveBeenCalledWith('Cart');

      // Responsive tablet width adaptation
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 840, height: 1024, scale: 2, fontScale: 1 },
        });
      });
      expect(extractAllText(tree.root)).toContain('Profile');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('SvkLogo displays SVK E-COM and PaymentMethodsScreen renders live Credit/Debit card image with entered card number', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <SvkLogo variant="primary" size="md" />
            <PaymentMethodsScreen />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const initialText = extractAllText(tree.root);
      const logoImgs = tree.root.findAllByProps({
        accessibilityLabel: 'SVK App Logo',
      });
      expect(logoImgs.length).toBeGreaterThanOrEqual(1);
      expect(logoImgs[0].props.source).toBeTruthy();
      expect(initialText).toContain('SVK');
      expect(initialText).toContain('E-COM');
      expect(initialText).toContain('ACTIVE CARD VAULT SHOWCASE');
      expect(initialText).toContain('4242');

      // Open interactive Add Credit / Debit Card studio
      const openAddCardBtn = tree.root.findByProps({
        accessibilityLabel: 'Add Credit or Debit Card',
      });
      await act(async () => {
        openAddCardBtn.props.onPress();
      });

      // Switch to Debit Card and enter Mastercard digits
      const debitTab = tree.root.findByProps({
        accessibilityLabel: 'Debit Card Option',
      });
      const numInput = tree.root.findByProps({
        accessibilityLabel: 'Card Number Input',
      });
      const holderInput = tree.root.findByProps({
        accessibilityLabel: 'Cardholder Name Input',
      });
      const expiryInput = tree.root.findByProps({
        accessibilityLabel: 'Card Expiry Input',
      });
      const cvvInput = tree.root.findByProps({
        accessibilityLabel: 'Card CVV Input',
      });

      await act(async () => {
        debitTab.props.onPress();
        numInput.props.onChangeText('5412751234567890');
        holderInput.props.onChangeText('Priya Nair');
        expiryInput.props.onChangeText('0929');
        cvvInput.props.onChangeText('842');
      });

      const liveStudioText = extractAllText(tree.root);
      expect(liveStudioText).toContain('DEBIT CARD');
      expect(liveStudioText).toContain('MASTERCARD');
      expect(liveStudioText).toContain('5412   7512   3456   7890');
      expect(liveStudioText).toContain('PRIYA NAIR');
      expect(liveStudioText).toContain('09/29');
      expect(liveStudioText).toContain('842');

      // Save the new Debit Card and verify it appears under Saved Payments
      const saveBtn = tree.root.findByProps({
        accessibilityLabel: 'Save Payment Card Button',
      });
      await act(async () => {
        saveBtn.props.onPress();
      });

      const afterSaveText = extractAllText(tree.root);
      expect(afterSaveText).toContain('MASTERCARD •••• 7890');
      expect(afterSaveText).toContain('Debit Card · Expires 09/29');

      // Responsive tablet split mode check
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 840, height: 1024, scale: 2, fontScale: 1 },
        });
      });
      expect(extractAllText(tree.root)).toContain('SAVED PAYMENTS');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('AttractiveProductCard & InteractivePaymentCard adapt cleanly across small phone and tablet viewports', async () => {
    jest.spyOn(mainService, 'addToApiCart').mockResolvedValue(true);
    jest.spyOn(mainService, 'toggleWishlist').mockResolvedValue([] as any);

    const onAdd = jest.fn();
    const onFlip = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 320, height: 640, scale: 2, fontScale: 1 },
        });
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <InteractivePaymentCard
              cardNumber="6011000011112222"
              cardHolder="Kavya Rao"
              expiry="11/28"
              cvv="391"
              cardKind="Credit Card"
              onToggleFlip={onFlip}
            />
            <AttractiveProductCard
              id={77}
              title="Artisan Ceramic Espresso Set"
              price={1499}
              originalPrice={1999}
              category="Home Living"
              reviewCount={42}
              onAddToCart={onAdd}
            />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const txt = extractAllText(tree.root);
      expect(txt).toContain('RuPay');
      expect(txt).toContain('6011   0000   1111   2222');
      expect(txt).toContain('Artisan Ceramic Espresso Set');
      expect(txt).toContain('HOME LIVING');
      expect(txt).toContain('25% OFF');

      const addCartBtn = tree.root.findByProps({
        accessibilityLabel: 'Add Artisan Ceramic Espresso Set to cart',
      });
      await act(async () => {
        await addCartBtn.props.onPress();
      });
      expect(onAdd).toHaveBeenCalled();

      const cardBtn = tree.root.findByProps({
        accessibilityLabel: 'Credit Card Preview Card',
      });
      await act(async () => {
        cardBtn.props.onPress();
      });
      expect(onFlip).toHaveBeenCalled();

      // Switch to large tablet breakpoint
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 960, height: 1024, scale: 2, fontScale: 1 },
        });
      });
      expect(extractAllText(tree.root)).toContain('KAVYA RAO');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('Locations show only place names and never display latitude/longitude coordinates in Home or MapScreen', async () => {
    expect(stripCoordinateText('GPS (13.0827, 80.2707)')).toBeNull();
    expect(stripCoordinateText('13.0827, 80.2707')).toBeNull();
    expect(stripCoordinateText('Anna Nagar, Chennai')).toBe(
      'Anna Nagar, Chennai',
    );

    const origFetch = (globalThis as any).fetch;
    (globalThis as any).fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        address: {
          suburb: 'Anna Nagar',
          city: 'Chennai',
        },
        display_name: 'Anna Nagar, Chennai, Tamil Nadu, India',
      }),
    }));

    jest.spyOn(RN.PermissionsAndroid, 'check').mockResolvedValue(true as any);
    mockIsLocationEnabled.mockResolvedValue(true);
    jest.spyOn(mainService, 'fetchAllProducts').mockResolvedValue({
      items: [],
      totalPages: 1,
      totalCount: 0,
      currentPage: 1,
    });
    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);

    // Even if legacy storage contained raw GPS coordinates, Home must scrub them
    mockStorage.set('@svk_location_choice', 'allowed');
    mockStorage.set(
      '@selected_delivery_address',
      JSON.stringify({
        isCurrentLocation: true,
        city: 'Live GPS Active',
        fullAddress: 'GPS (13.0827, 80.2707)',
        latitude: 13.0827,
        longitude: 80.2707,
      }),
    );

    const navigation = { navigate: jest.fn(), replace: jest.fn() };
    let homeTree!: ReactTestRenderer.ReactTestRenderer;
    let mapTree!: ReactTestRenderer.ReactTestRenderer;

    try {
      const resolved = await reverseGeocodePlaceName(13.0827, 80.2707);
      expect(resolved.fullAddress).toBe('Anna Nagar, Chennai');

      await act(async () => {
        homeTree = ReactTestRenderer.create(
          <ThemeProvider>
            <HomeScreen navigation={navigation} />
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      const homeText = extractAllText(homeTree.root);
      expect(homeText).not.toContain('13.0827');
      expect(homeText).not.toContain('80.2707');
      expect(homeText).toContain('Current Delivery Area');

      await act(async () => {
        mapTree = ReactTestRenderer.create(
          <ThemeProvider>
            <MapScreen />
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      const mapText = extractAllText(mapTree.root);
      expect(mapText).not.toContain('Latitude');
      expect(mapText).not.toContain('Longitude');
      expect(mapText).not.toContain('13.0827');
      expect(mapText).not.toContain('80.2707');
      expect(mapText).toContain('Current Location');
      expect(mapText).toContain('Anna Nagar, Chennai');
    } finally {
      (globalThis as any).fetch = origFetch;
      await act(async () => {
        homeTree?.unmount();
        mapTree?.unmount();
      });
    }
  }, 15000);
});
