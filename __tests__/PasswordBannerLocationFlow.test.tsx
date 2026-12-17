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
import { TabBarProvider } from '../src/shared/context/TabBarContext';
import { setAsyncData } from '../src/shared/utils/storage';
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
import { BlurhashImage } from '../src/design-system/components/BlurhashImage';
import { AnimatedCarousel } from '../src/design-system/components/AnimatedCarousel';
import ApiProductDetailModal from '../src/view/elements/ApiProductDetailModal';
import {
  buildImageGallery,
  buildImageUrl,
} from '../src/shared/utils/imageHelper';
import ProfileScreen from '../src/view/screens/Account/Profile';
import CategoryScreen from '../src/view/screens/Categories/CategoryScreen';
import ContactUs from '../src/view/screens/ContactUs/ContactUs';
import CouponsScreen from '../src/view/screens/Coupons/Coupons';
import WalletScreen from '../src/view/screens/Wallet/WalletScreen';
import * as mainService from '../src/shared/services/main-service';
import {
  fetchGpsPosition,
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

      const emailInput = setTree.root.findByProps({
        accessibilityLabel: 'Customer Email Input',
      });
      expect(emailInput.props.editable).toBe(false);
      expect(emailInput.props.accessibilityState).toEqual(
        expect.objectContaining({ disabled: true }),
      );
      expect(extractAllText(setTree.root)).toContain('LOCKED');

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
  }, 15000);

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
        { key: 'k-orders', name: 'MyOrders' },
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
      expect(txt).toContain('Category');
      expect(txt).toContain('Orders');
      expect(txt).toContain('Cart');
      expect(txt).toContain('Profile');
      expect(txt).not.toContain('Catalog');
      expect(txt).not.toContain('Wishlist');
      expect(txt).toContain('3');

      // Live cart updates refresh tab badge count without switching tabs
      await act(async () => {
        mainService.emitCartUpdate([
          { id: 101, quantity: 3 },
          { id: 102, quantity: 2 },
        ]);
      });
      expect(extractAllText(tree.root)).toContain('5');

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

  test('SvkLogo displays SVK MART and PaymentMethodsScreen renders live Credit/Debit card image with entered card number', async () => {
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
      expect(initialText).toContain('MART');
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

  test('HomeScreen unlocks immediately without blocking on slow indoor GPS and routes manual address fallback', async () => {
    const origOS = RN.Platform.OS;
    Object.defineProperty(RN.Platform, 'OS', {
      value: 'android',
      configurable: true,
    });

    const geolocationMod =
      require('@react-native-community/geolocation').default;
    const origGetCurrentPosition = geolocationMod.getCurrentPosition;
    // Simulate slow indoor GPS that never resolves immediately
    geolocationMod.getCurrentPosition = jest.fn(() => {});

    jest.spyOn(RN.PermissionsAndroid, 'check').mockResolvedValue(false as any);
    jest.spyOn(RN.PermissionsAndroid, 'requestMultiple').mockResolvedValue({
      'android.permission.ACCESS_FINE_LOCATION':
        RN.PermissionsAndroid.RESULTS.DENIED,
      'android.permission.ACCESS_COARSE_LOCATION':
        RN.PermissionsAndroid.RESULTS.DENIED,
    } as any);
    jest
      .spyOn(RN.PermissionsAndroid, 'request')
      .mockResolvedValue(RN.PermissionsAndroid.RESULTS.GRANTED as any);
    mockIsLocationEnabled.mockResolvedValue(false);
    jest.spyOn(mainService, 'fetchAllProducts').mockResolvedValue({
      items: [],
      totalPages: 1,
      totalCount: 0,
      currentPage: 1,
    });
    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);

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

      // When runtime permission is missing, guidance points to App Permission Settings
      expect(extractAllText(tree.root)).toContain(
        'Open App Permission Settings',
      );

      // Tapping Select Delivery Area Manually navigates to Addresses instead of stranding user
      const manualBtn = tree.root.findByProps({
        accessibilityLabel: 'Select Delivery Location Manually',
      });
      await act(async () => {
        manualBtn.props.onPress();
      });
      expect(navigation.navigate).toHaveBeenCalledWith('Addresses');
    } finally {
      geolocationMod.getCurrentPosition = origGetCurrentPosition;
      Object.defineProperty(RN.Platform, 'OS', {
        value: origOS,
        configurable: true,
      });
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('Home preserves cached items on cold-start outage, hides Recommended For You, and performs single +1 cart add', async () => {
    await setAsyncData('selected_delivery_address', {
      isCurrentLocation: false,
      label: 'Home',
      city: 'Chennai',
      line1: 'Adyar',
    });
    await setAsyncData('cached_home_products', [
      {
        id: 501,
        name: 'Heritage Cold-Pressed Oil',
        price: 349,
        image: 'uploads/oil.png',
      },
    ]);
    await setAsyncData('cached_home_categories', [
      { id: 10, name: 'Groceries' },
    ]);

    jest.spyOn(mainService, 'fetchAllProducts').mockResolvedValue({
      items: [],
      totalPages: 1,
      totalCount: 0,
      currentPage: 1,
      ok: false,
    });
    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);
    const addCartSpy = jest
      .spyOn(mainService, 'addToApiCart')
      .mockResolvedValue(true);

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
        await Promise.resolve();
      });

      const homeText = extractAllText(tree.root);
      expect(homeText).toContain('Heritage Cold-Pressed Oil');
      expect(homeText).not.toContain('Recommended For You');

      const addBtn = tree.root.findByProps({
        accessibilityLabel: 'Add Heritage Cold-Pressed Oil to cart',
      });
      await act(async () => {
        await addBtn.props.onPress();
        await Promise.resolve();
      });

      expect(addCartSpy).toHaveBeenCalledTimes(1);
      expect(addCartSpy).toHaveBeenCalledWith(
        501,
        1,
        expect.objectContaining({ name: 'Heritage Cold-Pressed Oil' }),
      );
      expect(extractAllText(tree.root)).toContain('View Cart →');

      const viewCartBtn = tree.root.findByProps({
        accessibilityLabel: 'View Cart from Home',
      });
      await act(async () => {
        viewCartBtn.props.onPress();
      });
      expect(navigation.navigate).toHaveBeenCalledWith('Cart');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('BlurhashImage forwards dimensions to wrapper, buildImageUrl unpacks paths, and Profile/Category/Screens render cleanly', async () => {
    expect(
      buildImageUrl([{ ImagePath: '/uploads/tea.png' }], 'Tea', 'product'),
    ).toBe('https://new-e-commerce-backend-xt4w.onrender.com/uploads/tea.png');
    expect(buildImageUrl('shoe.jpg', 'Shoe', 'product')).toBe(
      'https://new-e-commerce-backend-xt4w.onrender.com/images/shoe.jpg',
    );
    expect(
      buildImageUrl(
        '/uploads/images/1797255953688-05dca72aa8ba9642b3481ad698f462ce.jpg',
        'Fresh Chicken',
        'product',
        'Meat',
      ),
    ).toBe(
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/1797255953688-05dca72aa8ba9642b3481ad698f462ce.jpg',
    );

    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchMyWishlist').mockResolvedValue([{ id: 1 }]);
    jest.spyOn(mainService, 'fetchMyProfile').mockResolvedValue(null);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchProductsByCategory').mockResolvedValue([]);
    jest.spyOn(axios, 'get').mockResolvedValue({ status: 200, data: [] } as any);

    const navigation = { navigate: jest.fn(), goBack: jest.fn(), canGoBack: () => true };
    let blurTree!: ReactTestRenderer.ReactTestRenderer;
    let screensTree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        blurTree = ReactTestRenderer.create(
          <BlurhashImage
            category="Fresh Chicken"
            source={{
              uri: 'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/missing.jpg',
            }}
            style={{ width: '100%', height: '100%', borderRadius: 12 }}
          />,
        );
      });
      const outerView = blurTree.root.findAllByType(RN.View)[0];
      const flatOuter = RN.StyleSheet.flatten(outerView.props.style);
      expect(flatOuter.width).toBe('100%');
      expect(flatOuter.height).toBe('100%');
      expect(flatOuter.borderRadius).toBe(12);

      // Simulate server 404 -> BlurhashImage auto-upgrades to verified Chicken fallback photo
      const imgNode = blurTree.root.findByType(RN.Image);
      await act(async () => {
        imgNode.props.onError?.({});
      });
      const recoveredImg = blurTree.root.findByType(RN.Image);
      expect(recoveredImg.props.source.uri).toContain(
        'photo-1587593810167-a84920ea0781',
      );

      await act(async () => {
        RN.Dimensions.set({
          window: { width: 820, height: 1180, scale: 2, fontScale: 1 },
        });
        screensTree = ReactTestRenderer.create(
          <ThemeProvider>
            <TabBarProvider>
              <ProfileScreen navigation={navigation} />
              <CategoryScreen />
              <ContactUs />
              <CouponsScreen />
              <WalletScreen />
            </TabBarProvider>
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      const combined = extractAllText(screensTree.root);
      expect(combined).toContain('Wishlist');
      expect(combined).toContain('Explore Category');
      expect(combined).toContain('How Can We Assist You?');
      expect(combined).toContain('SVK MART PRIVILEGES');
      expect(combined).toContain('SVK MART WALLET BALANCE');
    } finally {
      await act(async () => {
        blurTree?.unmount();
        screensTree?.unmount();
      });
    }
  }, 15000);

  test('Location reverse-geocode uses secondary fallback, multi/single product images normalize & cycle, and AttractiveProductCard morphs stepper cleanly', async () => {
    const origFetch = (globalThis as any).fetch;
    try {
      // 1. BigDataCloud secondary geocoder fallback when Nominatim fails
      (globalThis as any).fetch = jest
        .fn()
        .mockResolvedValueOnce({ ok: false, status: 503 })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            locality: 'T Nagar',
            city: 'Chennai',
            principalSubdivision: 'Tamil Nadu',
            postcode: '600017',
          }),
        });

      const coords = await fetchGpsPosition();
      expect(coords).toBeTruthy();

      const resolved = await reverseGeocodePlaceName(13.0418, 80.2341);
      expect(resolved.city).toBe('Chennai');
      expect(resolved.line1).toBe('T Nagar');
      expect(resolved.pincode).toBe('600017');
      expect(resolved.placeName).toContain('T Nagar');

      // 2. Single and JSON-stringified multiple images preserve primary + gallery without duplicates
      const singleGallery = mainService.extractImageGallery(
        {
          id: 10,
          name: 'Tender Chicken Breast',
          category: 'Meat',
          image: '/uploads/images/cover.jpg',
          images: null,
        },
        'product',
      );
      expect(singleGallery).toEqual([
        'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/cover.jpg',
      ]);

      const multiGallery = mainService.extractImageGallery(
        {
          id: 11,
          name: 'Fresh Chicken',
          category: 'Meat',
          image: '/uploads/images/main.jpg',
          images: JSON.stringify([
            '/uploads/images/main.jpg',
            '/uploads/images/side-1.jpg',
            '/uploads/images/side 2.jpg',
          ]),
        },
        'product',
      );
      expect(multiGallery).toEqual([
        'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/main.jpg',
        'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/side-1.jpg',
        'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/side%202.jpg',
      ]);

      expect(
        buildImageGallery(
          ['/uploads/a.jpg', '["/uploads/b.jpg"]'],
          'Item',
          'product',
          'Meat',
        ),
      ).toHaveLength(2);

      // 3. AttractiveProductCard renders multi-image badge, cycles photos, and morphs to stepper when cartQuantity > 0
      const onInc = jest.fn();
      const onDec = jest.fn();
      let cardTree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        cardTree = ReactTestRenderer.create(
          <ThemeProvider>
            <AttractiveProductCard
              id={22}
              title="Fresh Chicken Pack"
              price={280}
              category="Meat"
              imageUrl={multiGallery[0]}
              images={multiGallery}
              cartQuantity={2}
              onIncrement={onInc}
              onDecrement={onDec}
            />
          </ThemeProvider>,
        );
      });

      expect(extractAllText(cardTree.root)).toContain('1/3');
      const nextPhotoBtn = cardTree.root.findByProps({
        accessibilityLabel: 'Next photo for Fresh Chicken Pack (1 of 3)',
      });
      await act(async () => {
        nextPhotoBtn.props.onPress();
      });
      expect(extractAllText(cardTree.root)).toContain('2/3');

      const thumb3Btn = cardTree.root.findByProps({
        accessibilityLabel: 'Preview photo 3 for Fresh Chicken Pack',
      });
      await act(async () => {
        thumb3Btn.props.onPress();
      });
      expect(extractAllText(cardTree.root)).toContain('3/3');

      const decBtn = cardTree.root.findByProps({
        accessibilityLabel: 'Decrease quantity of Fresh Chicken Pack',
      });
      const incBtn = cardTree.root.findByProps({
        accessibilityLabel: 'Add Fresh Chicken Pack to cart',
      });
      await act(async () => {
        incBtn.props.onPress();
        decBtn.props.onPress();
      });
      expect(onInc).toHaveBeenCalledTimes(1);
      expect(onDec).toHaveBeenCalledTimes(1);

      // 4. AnimatedCarousel + ApiProductDetailModal render multi-image gallery & arrow navigation cleanly
      let modalTree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        modalTree = ReactTestRenderer.create(
          <ThemeProvider>
            <ApiProductDetailModal
              visible={true}
              onClose={jest.fn()}
              productDetail={{
                id: 11,
                name: 'Fresh Chicken',
                category: 'Meat',
                price: 280,
                image: multiGallery[0],
                images: multiGallery,
                stock_in_hand: 10,
                product_type: 'simple',
                variants: [],
              }}
              qty={1}
              onAdd={jest.fn()}
              onIncrease={jest.fn()}
              onDecrease={jest.fn()}
            />
          </ThemeProvider>,
        );
      });
      expect(extractAllText(modalTree.root)).toContain('Fresh Chicken');
      expect(extractAllText(modalTree.root)).toContain('1 / 3');
      expect(
        modalTree.root.findAllByType(AnimatedCarousel).length,
      ).toBeGreaterThanOrEqual(1);

      const nextModalPhotoBtn = modalTree.root.findByProps({
        accessibilityLabel: 'Next product photo',
      });
      await act(async () => {
        nextModalPhotoBtn.props.onPress();
      });
      expect(extractAllText(modalTree.root)).toContain('2 / 3');

      // 5. Category images render in both Home Explore Categories and CategoryScreen Sidebar/Banner
      const liveCatUrl =
        'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/1797271607222-cbde7962f606763f4ffe2ff1b5f509e9.png';
      jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([
        {
          id: 2,
          name: 'Fruits',
          image: liveCatUrl,
          status: true,
        },
      ]);
      jest.spyOn(mainService, 'fetchProductsByCategory').mockResolvedValue([]);
      jest.spyOn(mainService, 'fetchMyWishlist').mockResolvedValue([]);
      jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);

      let catScreenTree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        catScreenTree = ReactTestRenderer.create(
          <ThemeProvider>
            <TabBarProvider>
              <CategoryScreen />
            </TabBarProvider>
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      const catImages = catScreenTree.root
        .findAllByType(RN.Image)
        .map(img => img.props.source?.uri);
      expect(catImages).toContain(liveCatUrl);

      await act(async () => {
        cardTree?.unmount();
        modalTree?.unmount();
        catScreenTree?.unmount();
      });
    } finally {
      (globalThis as any).fetch = origFetch;
    }
  }, 15000);
});
