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

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    setRNConfiguration: jest.fn(),
    getCurrentPosition: jest.fn((success: any) =>
      success({ coords: { latitude: 10.0206, longitude: 77.9614 } }),
    ),
    watchPosition: jest.fn(() => 1),
    clearWatch: jest.fn(),
    requestAuthorization: jest.fn(),
  },
}));

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    isLocationEnabled: jest.fn(() => Promise.resolve(true)),
  },
}));

jest.mock('react-native-webview', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    WebView: (props: any) => ReactLib.createElement(View, props),
  };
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
    canGoBack: () => true,
  }),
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
      quad: (v: number) => v,
      inOut: () => (v: number) => v,
      out: () => (v: number) => v,
      cubic: (v: number) => v,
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
import * as mainService from '../src/shared/services/main-service';
import { ThemeProvider } from '../src/shared/context/ThemeContext';
import { SvkLoader } from '../src/design-system/components/SvkLoader';
import { SkeletonState } from '../src/design-system/components/SkeletonState';
import { HomeHeroBanner } from '../src/view/screens/home/HomeHeroBanner';
import CouponsScreen from '../src/view/screens/Coupons/Coupons';
import PlaceOrderScreen from '../src/view/screens/PlaceOrder/PlaceOrder';
import PaymentMethodsScreen from '../src/view/screens/Payment/PaymentMethods';
import CartScreen from '../src/view/screens/Cart/Cart';
import { AnimatedDeliveryStepper } from '../src/view/elements/AnimatedDeliveryStepper';
import { CheckoutDeliveryMap } from '../src/view/elements/CheckoutDeliveryMap';
import { AttractiveProductCard } from '../src/view/elements/AttractiveProductCard';
import { SecureStorageService } from '../src/services/security/secureStorage';
import {
  authorizeClientFlow,
  clearCachedPermissions,
  fetchUserRolePermissions,
  hasMenuPermission,
} from '../src/shared/utils/permissionHelper';

jest.mock('axios', () => {
  const mockAxios: any = jest.fn();
  mockAxios.get = jest.fn();
  mockAxios.post = jest.fn();
  mockAxios.put = jest.fn();
  mockAxios.patch = jest.fn();
  mockAxios.delete = jest.fn();
  mockAxios.interceptors = {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  };
  return {
    __esModule: true,
    default: mockAxios,
  };
});

const mockedAxios = axios as unknown as jest.Mock & {
  post: jest.Mock;
};

describe('Full 7 APIs, Quick Load SWR, Home Banner & Professional Loader Suite', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockStorage.clear();
    await SecureStorageService.clearSession();
    await clearCachedPermissions();
    mainService.clearRuntimeCaches();
    await SecureStorageService.saveAuthToken(
      'jwt_test_customer_token_value',
    );
    mockStorage.set(
      '@user',
      JSON.stringify({
        user: {
          id: 101,
          name: 'Test Customer',
          email: 'customer@svk.com',
          userType: 'Customer',
        },
        accessToken: 'jwt_test_customer_token_value',
      }),
    );
  });

  it('quick load deduplicates concurrent product/category requests and populates SWR cache', async () => {
    let calls = 0;
    mockedAxios.mockImplementation(async (cfg: any) => {
      calls++;
      if (String(cfg.url).includes('/products')) {
        return {
          status: 200,
          data: {
            data: [
              { id: 10, name: 'Crystal Lamp', retail_price: 1299 },
              { id: 11, name: 'Silk Cushion', retail_price: 499 },
            ],
            pagination: { totalPages: 1, totalRecords: 2 },
          },
        };
      }
      return {
        status: 200,
        data: { data: [{ id: 1, name: 'Decor' }] },
      };
    });

    const [p1, p2, c1, c2] = await Promise.all([
      mainService.fetchAllProducts(1, 50),
      mainService.fetchAllProducts(1, 50),
      mainService.fetchCategories(),
      mainService.fetchCategories(),
    ]);

    expect(p1.items.length).toBe(2);
    expect(p2.items.length).toBe(2);
    expect(p1.items[0].price).toBe(1299);
    expect(c1.length).toBe(1);
    expect(c2.length).toBe(1);
    // Dedup ensures 1 request per resource instead of 2+
    expect(calls).toBe(2);
    expect(mainService.getCachedProducts().length).toBe(2);
    expect(mainService.getCachedCategories().length).toBe(1);
  });

  it('renders redesigned minimalist SvkLoader and SkeletonState cleanly', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = ReactTestRenderer.create(
        <ThemeProvider>
          <SvkLoader variant="section" size="md" label="Syncing catalog" />
          <SvkLoader variant="overlay" label="Verifying payment" subtitle="Please wait" />
          <SkeletonState width={180} height={24} />
        </ThemeProvider>,
      );
    });

    const bars = tree.root.findAll(
      n => n.type === RN.View && n.props?.accessibilityRole === 'progressbar',
    );
    expect(bars.length).toBe(2);
    // Verify legacy 2-ring innerSvg + bouncing dots are removed
    const svgs = tree.root.findAll(n => n.type === RN.View && n.props?.testID === 'Svg');
    expect(svgs.length).toBe(2);
  });

  it('HomeHeroBanner guards empty campaigns, invalid gradient colors, and image load errors', async () => {
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    let emptyTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      emptyTree = ReactTestRenderer.create(
        <ThemeProvider>
          <HomeHeroBanner campaigns={[]} onNavigate={jest.fn()} />
        </ThemeProvider>,
      );
    });
    expect(emptyTree.toJSON()).toBeNull();

    let bannerTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      bannerTree = ReactTestRenderer.create(
        <ThemeProvider>
          <HomeHeroBanner
            campaigns={[
              {
                id: 'c1',
                tabLabel: 'Featured',
                badge: 'LIMITED',
                title: 'Safe Banner Title',
                subtitle: 'Handles invalid hex & image errors gracefully',
                highlightLabel: 'Verified',
                highlightValue: '20% OFF',
                cta: 'Shop',
                icon: 'sparkles',
                route: 'Categories',
                accentGradient: ['#fff', 'invalid-color'] as any,
                bannerUrl: 'https://invalid.example.com/broken.jpg',
              },
            ]}
            onNavigate={jest.fn()}
          />
        </ThemeProvider>,
      );
    });

    const img = bannerTree.root.findByType(RN.Image);
    await act(async () => {
      img.props.onError?.();
    });

    expect(errSpy).not.toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it('executes Wishlist, Cart, Profile, Address, Coupons, Password, and Payment API helpers faithfully', async () => {
    const calls: { method: string; url: string; data?: any }[] = [];
    mockedAxios.mockImplementation(async (cfg: any) => {
      calls.push({ method: cfg.method, url: cfg.url, data: cfg.data });
      const u = String(cfg.url);
      if (u.endsWith('/wishlist/check/10')) {
        return { status: 200, data: { success: true, data: { inWishlist: false } } };
      }
      if (u.endsWith('/wishlist/10') && cfg.method === 'POST') {
        return { status: 201, data: { success: true, data: { id: 9, product_id: 10, product: { id: 10, name: 'Watch', retail_price: 2000 } } } };
      }
      if (u.endsWith('/wishlist')) {
        return { status: 200, data: { success: true, data: [{ id: 9, product_id: 10, product: { id: 10, name: 'Watch', retail_price: 2000 } }] } };
      }
      if (u.endsWith('/wishlist/10') && cfg.method === 'DELETE') {
        return { status: 200, data: { success: true } };
      }
      if (u.endsWith('/cart/add')) {
        return { status: 200, data: { success: true, data: { id: 77, product_id: 10, quantity: 2 } } };
      }
      if (u.endsWith('/cart')) {
        return { status: 200, data: { success: true, data: [{ id: 77, product_id: 10, quantity: 2, product: { id: 10, name: 'Watch', retail_price: 2000 } }] } };
      }
      if (u.endsWith('/cart/77') && cfg.method === 'DELETE') {
        return { status: 200, data: { success: true } };
      }
      if (u.endsWith('/payments/create')) {
        return { status: 201, data: { success: true, data: { id: 501, order_id: 88, status: 'PENDING' } } };
      }
      if (u.includes('/payments?') || u.endsWith('/payments')) {
        return { status: 200, data: { success: true, data: [{ id: 501, order_id: 88, method: 'UPI', amount: 1500, status: 'PENDING' }] } };
      }
      if (u.endsWith('/payments/razorpay/create-order')) {
        return { status: 200, data: { success: true, razorpay_order_id: 'order_sim_123', razorpay_key_id: 'rzp_test_key', amount: 1500, currency: 'INR', simulated: true } };
      }
      if (u.endsWith('/payments/razorpay/verify')) {
        return { status: 200, data: { success: true, data: { id: 502, status: 'SUCCESS', transaction_id: 'pay_test_1' } } };
      }
      if (u.endsWith('/payments/501/verify')) {
        return { status: 200, data: { success: true, data: { id: 501, status: 'SUCCESS' } } };
      }
      if (u.endsWith('/payments/501/refund')) {
        return { status: 200, data: { success: true, data: { id: 501, status: 'REFUNDED' } } };
      }
      if (u.endsWith('/profile/add')) {
        return { status: 201, data: { success: true, data: { id: 300, name: 'Added Profile' } } };
      }
      if (u.endsWith('/profile/101') && cfg.method === 'GET') {
        return { status: 200, data: { success: true, data: { id: 101, name: 'Live Profile', email: 'customer@svk.com' } } };
      }
      if (u.endsWith('/profile/101') && cfg.method === 'PUT') {
        return { status: 200, data: { success: true, data: { id: 101, name: 'Updated Name', email: 'customer@svk.com' } } };
      }
      if (u.endsWith('/profile/101') && cfg.method === 'DELETE') {
        return { status: 200, data: { success: true, message: 'Deleted successfully' } };
      }
      if (u.endsWith('/address') && cfg.method === 'GET') {
        return { status: 200, data: { success: true, data: [{ id: 12, label: 'Home', line1: 'Road 1', city: 'Bengaluru', state: 'KA', pincode: '560001', isDefault: true }] } };
      }
      if (u.endsWith('/address') && cfg.method === 'POST') {
        return { status: 201, data: { success: true, data: { id: 13, label: 'Work' } } };
      }
      if (u.endsWith('/address/12') && cfg.method === 'PUT') {
        return { status: 200, data: { success: true, data: { id: 12, label: 'Villa' } } };
      }
      if (u.endsWith('/address/12/default') && cfg.method === 'PATCH') {
        return { status: 200, data: { success: true, data: { id: 12, isDefault: true } } };
      }
      if (u.endsWith('/address/12') && cfg.method === 'DELETE') {
        return { status: 200, data: { success: true } };
      }
      if (u.endsWith('/coupons') && cfg.method === 'GET') {
        return { status: 200, data: { success: true, data: [{ id: 1, code: 'SVK20', type: 'percent', value: 20 }] } };
      }
      if (u.endsWith('/coupons/validate')) {
        return { status: 200, data: { success: true, data: { id: 1, code: 'SVK20', type: 'percent', value: 20 } } };
      }
      if (u.endsWith('/coupons/calculate')) {
        return { status: 200, data: { success: true, discountAmount: 200, final_total: 800, data: { discount: 200 } } };
      }
      return { status: 200, data: { success: true } };
    });

    mockedAxios.post.mockImplementation(async (url: string) => ({
      status: 200,
      data: { success: true, url },
    }));

    // Wishlist: checkWishlistStatus must return false when backend returns inWishlist: false!
    expect(await mainService.checkWishlistStatus(10)).toBe(false);
    expect(await mainService.addToWishlist(10, { name: 'Watch', price: 2000 })).toBe(true);
    expect((await mainService.fetchWishlist()).length).toBe(1);
    expect(await mainService.removeFromWishlist(10)).toBe(true);

    // Cart: add returns cartItemId 77 -> remove resolves & calls DELETE /cart/77
    expect(await mainService.addToApiCart(10, 2, { name: 'Watch', price: 2000 })).toBe(true);
    expect((await mainService.fetchApiCart())[0].cartItemId).toBe(77);
    await mainService.removeFromApiCart(10);
    expect(calls.some(c => c.method === 'DELETE' && c.url.endsWith('/cart/77'))).toBe(true);

    // Payments (all 6 endpoints)
    expect((await mainService.createManualPayment({ order_id: 88, method: 'UPI', amount: 1500 })).success).toBe(true);
    expect((await mainService.fetchPayments()).length).toBe(1);
    expect((await mainService.createRazorpayOrderApi({ order_id: 88 })).razorpay_order_id).toBe('order_sim_123');
    expect((await mainService.verifyRazorpayPaymentApi({ order_id: 88, razorpay_order_id: 'order_sim_123', razorpay_payment_id: 'pay_test_1', razorpay_signature: 'sig_verified_1' })).success).toBe(true);
    expect((await mainService.verifyPaymentById(501)).success).toBe(true);
    expect((await mainService.refundPaymentById(501, { reason: 'Changed mind' })).success).toBe(true);

    // Profile (all 4 endpoints)
    expect((await mainService.createProfile({ name: 'Added', email: 'a@b.com', password: 'Password@1' }))?.status).toBe(201);
    expect((await mainService.fetchMyProfile(101))?.name).toBe('Live Profile');
    expect((await mainService.updateMyProfile({ name: 'Updated Name' }, 101))?.status).toBe(200);
    expect((await mainService.deleteProfile(101)).success).toBe(true);

    // Re-seed profile session for address tests
    mockStorage.set('@user', JSON.stringify({ user: { id: 101 } }));

    // Address (all 5 endpoints)
    expect((await mainService.fetchAddresses()).length).toBe(1);
    expect((await mainService.createAddress({ label: 'Work', line1: 'Street 2', city: 'Blr', state: 'KA', pincode: '560002', name: 'A', phone: '9999999999' })).success).toBe(true);
    expect((await mainService.updateAddressById(12, { label: 'Villa' })).success).toBe(true);
    expect((await mainService.setDefaultAddress(12)).success).toBe(true);
    expect((await mainService.deleteAddressById(12)).success).toBe(true);

    // Coupons
    expect((await mainService.fetchAllCoupons()).length).toBe(1);
    expect((await mainService.validateCouponCode('SVK20')).valid).toBe(true);
    expect(await mainService.calculateCouponDiscount('SVK20', 1000)).toBe(200);

    // Password (all 4 endpoints)
    await authService.forgotPassword({ email: 'customer@svk.com' });
    await authService.resetPassword({ token: 'tok_123', password: 'NewPass@2026' });
    await authService.adminChangePassword({ userId: 101, newPassword: 'NewPass@2026' });
    await authService.changeMyPassword({ oldPassword: 'OldPass@123', newPassword: 'NewPass@2026' });

    const postedUrls = mockedAxios.post.mock.calls.map(c => String(c[0]));
    expect(postedUrls.some(u => u.includes('/api/password/forgot-password'))).toBe(true);
    expect(postedUrls.some(u => u.includes('/api/password/reset-password'))).toBe(true);
    expect(postedUrls.some(u => u.includes('/api/password/change-password'))).toBe(true);
    expect(postedUrls.some(u => u.includes('/api/password/change-my-password'))).toBe(true);
  });

  it('CouponsScreen, PlaceOrderScreen, and PaymentMethodsScreen render real API data cleanly', async () => {
    jest
      .spyOn(mainService, 'fetchAllCoupons')
      .mockResolvedValue([
        { id: 1, code: 'SVK50', type: 'flat', value: 50, title: '₹50 Instant Off', description: 'Live coupon' },
      ]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([
      { id: 10, cartItemId: 77, product_id: 10, name: 'Crystal Lamp', price: 1299, quantity: 1, image: 'https://example.com/a.jpg' },
    ]);
    jest.spyOn(mainService, 'fetchAddresses').mockResolvedValue([
      { id: '12', label: 'Home', name: 'Aarav', phone: '9876543210', line1: '12 Residency Rd', city: 'Bengaluru', state: 'KA', pincode: '560001', isDefault: true },
    ]);
    jest.spyOn(mainService, 'fetchPayments').mockResolvedValue([
      { id: 501, order_id: 88, method: 'RAZORPAY', amount: 1299, status: 'SUCCESS', refund_status: 'NONE' },
    ]);
    const refundSpy = jest
      .spyOn(mainService, 'refundPaymentById')
      .mockResolvedValue({ success: true, status: 200, data: { status: 'REFUNDED' }, message: 'Refunded' });

    let couponsTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      couponsTree = ReactTestRenderer.create(
        <ThemeProvider>
          <CouponsScreen />
        </ThemeProvider>,
      );
    });
    expect(couponsTree.root.findAll(n => n.props?.children === 'SVK50').length).toBeGreaterThan(0);

    let placeOrderTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      placeOrderTree = ReactTestRenderer.create(
        <ThemeProvider>
          <PlaceOrderScreen navigation={{ goBack: jest.fn(), navigate: jest.fn() }} route={{ params: {} }} />
        </ThemeProvider>,
      );
    });
    const addrMatches = placeOrderTree.root.findAll(
      n => typeof n.props?.children === 'string' && n.props.children.includes('12 Residency Rd'),
    );
    expect(addrMatches.length).toBeGreaterThan(0);

    let paymentsTree!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      paymentsTree = ReactTestRenderer.create(
        <ThemeProvider>
          <PaymentMethodsScreen />
        </ThemeProvider>,
      );
    });
    const txHeader = paymentsTree.root.findAll(
      n => typeof n.props?.children === 'string' && n.props.children.includes('RECENT PAYMENT HISTORY'),
    );
    expect(txHeader.length).toBeGreaterThan(0);
    const refundBtn = paymentsTree.root.findAll(
      n => n.type === RN.TouchableOpacity && n.findAll(c => c.props?.children === 'Refund').length > 0,
    );
    expect(refundBtn.length).toBe(1);
    await act(async () => {
      refundBtn[0].props.onPress();
    });
    expect(refundSpy).toHaveBeenCalledWith(501, expect.objectContaining({ reason: expect.any(String) }));
  });

  it('AttractiveProductCard is compact & responsive, switches Add directly to centered stepper without blink, aligns Buy right, and syncs silk Wishlist API', async () => {
    const extractText = (root: ReactTestRenderer.ReactTestInstance) =>
      root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        )
        .join(' ');

    await clearCachedPermissions();
    const onBuyNow = jest.fn();
    const onAddToCart = jest.fn();

    mockedAxios.mockImplementation(async (cfg: any) => {
      const u = String(cfg?.url || '');
      if (u.endsWith('/wishlist/42') && cfg.method === 'POST') {
        return { status: 201, data: { success: true, data: { id: 9, product_id: 42 } } };
      }
      if (u.endsWith('/wishlist/42') && cfg.method === 'DELETE') {
        return { status: 200, data: { success: true } };
      }
      if (u.endsWith('/cart/add') && cfg.method === 'POST') {
        return { status: 200, data: { success: true, data: { id: 5, quantity: 1 } } };
      }
      return { status: 200, data: { success: true, data: [] } };
    });

    // 1. Small phone responsiveness (320px) + guest wishlist blocked cleanly at Step 1 AUTH
    mockStorage.delete('@user');
    await SecureStorageService.clearSession();
    await act(async () => {
      RN.Dimensions.set({
        window: { width: 320, height: 640, scale: 2, fontScale: 1 },
      });
    });

    let tree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <AttractiveProductCard
              id={42}
              title="SVK Saffron Elixir"
              price={1299}
              originalPrice={1599}
              category="Essentials"
              onAddToCart={onAddToCart}
              onBuyNow={onBuyNow}
            />
          </ThemeProvider>,
        );
      });

      const initialText = extractText(tree.root);
      expect(initialText).toContain('Add');
      expect(initialText).toContain('Buy');
      expect(initialText).not.toContain('+1 Added');

      // Heart press while guest must NOT hit POST /wishlist/42
      const heartBtn = tree.root.findByProps({
        accessibilityLabel: 'Toggle wishlist for SVK Saffron Elixir',
      });
      await act(async () => {
        await heartBtn.props.onPress();
      });
      expect(
        mockedAxios.mock.calls.filter(c => String(c[0]?.url || '').includes('/wishlist/42')).length,
      ).toBe(0);

      // Sign in as Customer -> heart press invokes POST /wishlist/42, then DELETE /wishlist/42
      await SecureStorageService.saveAuthToken('customer.jwt.token.value.123456');
      mockStorage.set('@user', JSON.stringify({ id: 101, userType: 'Customer', roleId: 8 }));

      await act(async () => {
        await heartBtn.props.onPress();
      });
      expect(
        mockedAxios.mock.calls.some(
          c => String(c[0]?.url || '').endsWith('/wishlist/42') && c[0]?.method === 'POST',
        ),
      ).toBe(true);

      await act(async () => {
        await heartBtn.props.onPress();
      });
      expect(
        mockedAxios.mock.calls.some(
          c => String(c[0]?.url || '').endsWith('/wishlist/42') && c[0]?.method === 'DELETE',
        ),
      ).toBe(true);

      // Click Add -> transitions directly to [ - 1 + ] stepper with no "Added" flash
      const addBtn = tree.root.findByProps({
        accessibilityLabel: 'Add SVK Saffron Elixir to cart',
      });
      await act(async () => {
        await addBtn.props.onPress();
      });
      expect(onAddToCart).toHaveBeenCalledTimes(1);
      const afterAddText = extractText(tree.root);
      expect(afterAddText).not.toContain('Added');
      expect(afterAddText).toContain('1');
      expect(
        tree.root.findByProps({
          accessibilityLabel: 'Decrease quantity of SVK Saffron Elixir',
        }),
      ).toBeTruthy();

      // Click right-aligned Buy button -> proceeds cleanly to checkout callback
      const buyBtn = tree.root.findByProps({
        accessibilityLabel: 'Buy SVK Saffron Elixir now',
      });
      await act(async () => {
        await buyBtn.props.onPress();
      });
      expect(onBuyNow).toHaveBeenCalledTimes(1);

      // Check tablet viewport adaptation (960px)
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 960, height: 1024, scale: 2, fontScale: 1 },
        });
      });
      expect(extractText(tree.root)).toContain('SVK Saffron Elixir');
    } finally {
      await act(async () => {
        RN.Dimensions.set({
          window: { width: 390, height: 844, scale: 2, fontScale: 1 },
        });
        tree?.unmount();
      });
    }
  });

  it('Enforces Step-by-Step Access Control (AUTH -> ROLE -> RBAC PERMISSIONS) across frontend API flows', async () => {
    await clearCachedPermissions();
    mockStorage.delete('@user');
    await SecureStorageService.clearSession();

    // Step 1 AUTH check fails cleanly when signed out
    const unauthCheck = await authorizeClientFlow('Wishlist', 'CREATE', {
      requireAuth: true,
    });
    expect(unauthCheck.allowed).toBe(false);
    expect(unauthCheck.step).toBe('AUTH');
    expect(unauthCheck.code).toBe('AUTH_REQUIRED');

    // Authenticate Customer + return live /auth/me/permissions
    await SecureStorageService.saveAuthToken('customer.jwt.token.value.123456');
    mockStorage.set('@user', JSON.stringify({ id: 101, userType: 'Customer', roleId: 8 }));

    mockedAxios.mockImplementation(async (cfg: any) => {
      const u = String(cfg?.url || '');
      if (u.endsWith('/auth/me/permissions')) {
        return {
          status: 200,
          data: {
            success: true,
            userType: 'Customer',
            permissions: [
              {
                id: 1,
                action: 'READ',
                status: 'Active',
                menu: { id: 10, name: 'Coupons', path: '/coupons', isActive: true },
              },
              {
                id: 2,
                action: 'CREATE',
                status: 'Inactive',
                menu: { id: 11, name: 'Payments', path: '/payments', isActive: true },
              },
            ],
          },
        };
      }
      return { status: 200, data: { success: true, data: [] } };
    });

    const loaded = await fetchUserRolePermissions();
    expect(loaded.length).toBe(2);
    expect(hasMenuPermission(loaded, 'Coupons', 'READ')).toBe(true);
    expect(hasMenuPermission(loaded, 'Payments', 'CREATE')).toBe(false); // Inactive entry revoked!

    // Step 2 ROLE restriction
    const roleCheck = await authorizeClientFlow('Orders', 'CREATE', {
      allowedRoles: ['Admin'],
    });
    expect(roleCheck.allowed).toBe(false);
    expect(roleCheck.step).toBe('ROLE');
    expect(roleCheck.code).toBe('ROLE_RESTRICTED');

    // Step 3 PERMISSION gate blocks Payment refund in PaymentMethodsScreen when revoked
    jest.spyOn(mainService, 'fetchPayments').mockResolvedValue([
      { id: 901, order_id: 77, method: 'UPI', amount: 499, status: 'SUCCESS', refund_status: 'NONE' },
    ]);
    const refundSpy = jest.spyOn(mainService, 'refundPaymentById');

    let payTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        payTree = ReactTestRenderer.create(
          <ThemeProvider>
            <PaymentMethodsScreen />
          </ThemeProvider>,
        );
      });
      // Since Payments READ is also revoked (Inactive + no READ row), fetchPayments is NOT called
      const deniedPerm = await authorizeClientFlow('Payments', 'DELETE');
      expect(deniedPerm.allowed).toBe(false);
      expect(deniedPerm.step).toBe('PERMISSION');
      expect(deniedPerm.code).toBe('PERMISSION_DENIED');
      expect(refundSpy).not.toHaveBeenCalled();
    } finally {
      await act(async () => {
        payTree?.unmount();
      });
      await clearCachedPermissions();
    }
  });

  it('PaymentMethodsScreen completes Razorpay Checkout end-to-end, AttractiveProductCard guards failed cart API calls, and authService sends role_id=8 on register & uses /api/auth/refresh', async () => {
    await clearCachedPermissions();

    // 1. authService.register includes role_id=8 and refreshCustomerToken targets /api/auth/refresh
    mockedAxios.post.mockImplementation(async (url: string) => {
      if (url.includes('/api/auth/register')) {
        return { status: 201, data: { success: true, data: { id: 199 } } };
      }
      if (url.includes('/api/auth/refresh')) {
        return { status: 200, data: { success: true, accessToken: 'new_jwt_123' } };
      }
      return { status: 200, data: { success: true } };
    });

    await authService.register({
      name: 'Live User',
      email: 'liveuser@svk.com',
      password: 'Password@123',
      mobilenumber: '9876543210',
    });
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/register'),
      expect.objectContaining({ role_id: 8, userType: 'Customer' }),
      expect.any(Object),
    );

    await authService.refreshCustomerToken('refresh_tok_abc');
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/refresh'),
      expect.objectContaining({ refreshToken: 'refresh_tok_abc' }),
      expect.any(Object),
    );

    // 2. AttractiveProductCard must NOT fire onAddToCart or stick qty when POST /cart/add returns 401
    mockedAxios.mockImplementation(async (cfg: any) => {
      if (String(cfg?.url || '').endsWith('/cart/add')) {
        return { status: 401, data: { success: false, message: 'Unauthorized' } };
      }
      return { status: 200, data: { success: true, data: [] } };
    });

    const onAddSpy = jest.fn();
    let failCardTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        failCardTree = ReactTestRenderer.create(
          <ThemeProvider>
            <AttractiveProductCard
              id={2}
              title="Fresh Chicken"
              price={250}
              onAddToCart={onAddSpy}
            />
          </ThemeProvider>,
        );
      });
      const addBtn = failCardTree.root.findByProps({
        accessibilityLabel: 'Add Fresh Chicken to cart',
      });
      await act(async () => {
        await addBtn.props.onPress();
      });
      expect(onAddSpy).not.toHaveBeenCalled();
      const textAfterFail = failCardTree.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        )
        .join(' ');
      expect(textAfterFail).toContain('Add');
    } finally {
      await act(async () => {
        failCardTree?.unmount();
      });
    }

    // 3. PaymentMethodsScreen Razorpay flow creates Razorpay order, opens RazorpayCheckoutModal, and verifies signature
    await SecureStorageService.saveAuthToken('customer.jwt.token.value.123456');
    mockStorage.set('@user', JSON.stringify({ id: 101, name: 'Aarav', email: 'aarav@svk.com', userType: 'Customer', roleId: 8 }));

    const createOrderSpy = jest
      .spyOn(mainService, 'createOrderApi')
      .mockResolvedValue({ success: true, status: 201, order: { id: 888 }, data: { order: { id: 888 } }, breakdown: null, message: 'Created' });
    const fetchCartSpy = jest
      .spyOn(mainService, 'fetchApiCart')
      .mockResolvedValue([{ id: 2, product_id: 2, name: 'Fresh Chicken', price: 250, quantity: 1 }]);
    const createRzpSpy = jest
      .spyOn(mainService, 'createRazorpayOrderApi')
      .mockResolvedValue({
        success: true,
        status: 200,
        data: {},
        razorpay_order_id: 'order_rzp_live_888',
        razorpay_key_id: undefined,
        amount: 250,
        currency: 'INR',
        simulated: true,
        message: 'Initialized',
      });
    const verifyRzpSpy = jest
      .spyOn(mainService, 'verifyRazorpayPaymentApi')
      .mockResolvedValue({
        success: true,
        status: 200,
        data: { transaction_id: 'pay_svk_verified_888', status: 'SUCCESS' },
        message: 'Verified',
      });
    jest.spyOn(mainService, 'fetchPayments').mockResolvedValue([]);

    let rzpPayTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        rzpPayTree = ReactTestRenderer.create(
          <ThemeProvider>
            <PaymentMethodsScreen />
          </ThemeProvider>,
        );
      });
      const payWithRzpBtn = rzpPayTree.root.findByProps({
        accessibilityLabel: 'Pay With Razorpay',
      });
      await act(async () => {
        await payWithRzpBtn.props.onPress();
      });

      expect(fetchCartSpy).toHaveBeenCalled();
      expect(createOrderSpy).toHaveBeenCalled();
      expect(createRzpSpy).toHaveBeenCalledWith(
        expect.objectContaining({ order_id: 888, amount: 250, currency: 'INR' }),
      );

      const authRzpBtn = rzpPayTree.root.findByProps({
        accessibilityLabel: 'Authorize Razorpay Payment',
      });
      await act(async () => {
        await authRzpBtn.props.onPress();
      });

      expect(verifyRzpSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          order_id: 888,
          razorpay_order_id: 'order_rzp_live_888',
        }),
      );
    } finally {
      await act(async () => {
        rzpPayTree?.unmount();
      });
    }

    // 4. PlaceOrderScreen never displays "Checkout Error: Order created successfully" if Razorpay init returns 403/error
    const alertSpy = jest.spyOn(RN.Alert, 'alert').mockImplementation(jest.fn());
    createOrderSpy.mockResolvedValue({
      success: true,
      status: 201,
      order: { id: 901, invoice_no: 'INV-901', total: 250 },
      data: { order: { id: 901, invoice_no: 'INV-901', total: 250 } },
      breakdown: { total: 250 },
      message: 'Order created successfully',
    });
    createRzpSpy.mockResolvedValue({
      success: false,
      status: 403,
      data: null,
      razorpay_order_id: undefined,
      razorpay_key_id: undefined,
      amount: undefined,
      currency: 'INR',
      simulated: false,
      message: 'Access denied: insufficient role privileges',
    });
    jest.spyOn(mainService, 'fetchAddresses').mockResolvedValue([]);

    let poTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        poTree = ReactTestRenderer.create(
          <ThemeProvider>
            <PlaceOrderScreen
              navigation={{ goBack: jest.fn(), navigate: jest.fn() }}
              route={{ params: {} }}
            />
          </ThemeProvider>,
        );
      });
      for (let step = 0; step < 3; step++) {
        const contBtn = poTree.root.findAll(
          n => n.props?.title === 'Continue' && typeof n.props?.onPress === 'function',
        )[0];
        expect(contBtn).toBeDefined();
        await act(async () => {
          contBtn.props.onPress();
        });
      }
      const confirmBtn = poTree.root.findAll(
        n =>
          n.props?.title === 'Confirm & Place Order' &&
          typeof n.props?.onPress === 'function',
      )[0];
      expect(confirmBtn).toBeDefined();
      await act(async () => {
        await confirmBtn.props.onPress();
      });

      expect(alertSpy).toHaveBeenCalledWith(
        'Razorpay Checkout Unavailable',
        expect.stringContaining('Access denied: insufficient role privileges'),
        expect.arrayContaining([
          expect.objectContaining({ text: 'View Orders' }),
          expect.objectContaining({ text: 'Pay on Delivery' }),
        ]),
      );
      expect(alertSpy).not.toHaveBeenCalledWith(
        'Checkout Error',
        'Order created successfully',
      );
    } finally {
      alertSpy.mockRestore();
      await act(async () => {
        poTree?.unmount();
      });
    }
  });

  it('supports selective Cart checkout removal, 3D Scooter Rider stepper travel, and Checkout Google Map pin view', async () => {
    const extractText = (root: ReactTestRenderer.ReactTestInstance) =>
      root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        )
        .join(' ');

    await SecureStorageService.saveAuthToken('customer.jwt.token.value.123456');
    mockStorage.set(
      '@user',
      JSON.stringify({ id: 101, name: 'Aarav', email: 'aarav@svk.com', userType: 'Customer', roleId: 8 }),
    );

    const twoCartItems = [
      { id: 10, cartItemId: 77, product_id: 10, name: 'Fresh Chicken', price: 250, quantity: 1 },
      { id: 20, cartItemId: 88, product_id: 20, name: 'Farm Eggs', price: 120, quantity: 1 },
    ];
    mockStorage.set('@cart', JSON.stringify(twoCartItems));
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue(twoCartItems);
    const removeCartSpy = jest
      .spyOn(mainService, 'removeFromApiCart')
      .mockResolvedValue(true);

    // 1. CartScreen: uncheck one item and click Checkout (1) -> passes only selected item
    const mockNav = { navigate: jest.fn(), goBack: jest.fn(), getState: () => ({ routeNames: [] }) };
    let cartTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        cartTree = ReactTestRenderer.create(
          <ThemeProvider>
            <CartScreen navigation={mockNav} />
          </ThemeProvider>,
        );
      });
      const uncheckEggs = cartTree.root.findByProps({
        accessibilityLabel: 'Select Farm Eggs for checkout',
      });
      await act(async () => {
        uncheckEggs.props.onPress();
      });
      expect(extractText(cartTree.root)).toContain('1 of 2 selected');

      const checkoutBtn = cartTree.root.findByProps({
        accessibilityLabel: 'Proceed to Checkout',
      });
      await act(async () => {
        await checkoutBtn.props.onPress();
      });
      expect(mockNav.navigate).toHaveBeenCalledWith(
        'PlaceOrder',
        expect.objectContaining({
          cartItems: [expect.objectContaining({ cartItemId: 77, name: 'Fresh Chicken' })],
        }),
      );
    } finally {
      await act(async () => {
        cartTree?.unmount();
      });
    }

    // 2. PlaceOrderScreen: confirming order ONLY removes selected item (cartItemId: 77) and keeps Farm Eggs (88)
    jest.spyOn(mainService, 'createOrderApi').mockResolvedValue({
      success: true,
      status: 201,
      order: { id: 909, invoice_no: 'INV-909', total: 250 },
      data: { order: { id: 909, invoice_no: 'INV-909', total: 250 } },
      breakdown: { total: 250 },
      message: 'Order created successfully',
    });
    jest.spyOn(mainService, 'createManualPayment').mockResolvedValue({
      success: true,
      status: 201,
      data: { id: 55 },
      message: 'Recorded',
    });
    jest.spyOn(mainService, 'fetchAddresses').mockResolvedValue([
      { id: '12', label: 'Home', line1: '12 Residency Rd', city: 'Madurai', state: 'TN', pincode: '625214', isDefault: true },
    ]);

    let poTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        poTree = ReactTestRenderer.create(
          <ThemeProvider>
            <PlaceOrderScreen
              navigation={mockNav}
              route={{ params: { cartItems: [twoCartItems[0]], subtotal: 250, total: 250 } }}
            />
          </ThemeProvider>,
        );
      });

      // Step 1 & Step 2
      const cont1 = poTree.root.findAll(n => n.props?.title === 'Continue' && typeof n.props?.onPress === 'function')[0];
      await act(async () => { cont1.props.onPress(); });
      const cont2 = poTree.root.findAll(n => n.props?.title === 'Continue' && typeof n.props?.onPress === 'function')[0];
      await act(async () => { cont2.props.onPress(); });

      // Step 3: Select Cash on Delivery
      const cashCard = poTree.root
        .findAll(n => typeof n.props?.onPress === 'function' && n.props?.variant !== undefined)
        .find(n => extractText(n).includes('Cash / Pay on Delivery'));
      expect(cashCard).toBeDefined();
      await act(async () => { cashCard?.props.onPress(); });

      const cont3 = poTree.root.findAll(n => n.props?.title === 'Continue' && typeof n.props?.onPress === 'function')[0];
      await act(async () => { cont3.props.onPress(); });

      const confirmBtn = poTree.root.findAll(n => n.props?.title === 'Confirm & Place Order' && typeof n.props?.onPress === 'function')[0];
      await act(async () => { await confirmBtn.props.onPress(); });

      expect(removeCartSpy).toHaveBeenCalledWith(77);
      expect(removeCartSpy).not.toHaveBeenCalledWith(88);
      const remainingCart = JSON.parse(mockStorage.get('@cart') || '[]');
      expect(remainingCart).toHaveLength(1);
      expect(remainingCart[0].cartItemId).toBe(88);
    } finally {
      await act(async () => {
        poTree?.unmount();
      });
    }

    // 3. AnimatedDeliveryStepper & CheckoutDeliveryMap: rider PNG + step transitions + Google Maps pin
    jest.useFakeTimers();
    const stepsDef = [
      { id: 1, label: 'Address' },
      { id: 2, label: 'Delivery' },
      { id: 3, label: 'Payment' },
      { id: 4, label: 'Review' },
    ];
    let stepTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        stepTree = ReactTestRenderer.create(
          <ThemeProvider>
            <AnimatedDeliveryStepper steps={stepsDef} currentStep={1} />
            <CheckoutDeliveryMap addressLine="Sholavandan, Madurai" pincode="625214" />
          </ThemeProvider>,
        );
      });
      expect(
        stepTree.root.findByProps({ accessibilityLabel: 'Delivery Scooter Rider' }),
      ).toBeTruthy();
      expect(extractText(stepTree.root)).toContain('Open in Google Maps');
      expect(extractText(stepTree.root)).toContain('Ready at Delivery Pin');
      expect(extractText(stepTree.root)).toContain('📍 Pinned');

      await act(async () => {
        stepTree.update(
          <ThemeProvider>
            <AnimatedDeliveryStepper steps={stepsDef} currentStep={4} />
            <CheckoutDeliveryMap addressLine="Sholavandan, Madurai" pincode="625214" />
          </ThemeProvider>,
        );
      });
      expect(extractText(stepTree.root)).toContain('Heading to Final Review!');
      expect(extractText(stepTree.root)).toContain('💨 Zoom');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(1500);
      });
      expect(extractText(stepTree.root)).toContain('Parcel Ready · Final Stop!');
      expect(extractText(stepTree.root)).toContain('✨ Ready');
    } finally {
      jest.useRealTimers();
      await act(async () => {
        stepTree?.unmount();
      });
    }
  });

  it('AttractiveProductCard resolves default variant for variant products, allows Customer Cart/Orders when partial RBAC exists, and redirects 401 cleanly', async () => {
    await clearCachedPermissions();
    await SecureStorageService.saveAuthToken('customer.jwt.token.value.123456');
    mockStorage.set(
      '@user',
      JSON.stringify({ id: 101, userType: 'Customer', roleId: 8 }),
    );
    mockStorage.set(
      '@role_permissions',
      JSON.stringify([
        {
          id: 1,
          action: 'READ',
          status: 'Active',
          menu: { id: 10, name: 'Coupons', path: '/coupons', isActive: true },
        },
      ]),
    );

    const cartPayloads: any[] = [];
    let force401 = false;
    mockedAxios.mockImplementation(async (cfg: any) => {
      const u = String(cfg?.url || '');
      if (u.endsWith('/cart/add')) {
        if (force401) {
          return { status: 401, data: { success: false, message: 'Invalid token' } };
        }
        cartPayloads.push(cfg?.data);
        return { status: 200, data: { success: true, data: { id: 901, quantity: 1 } } };
      }
      return { status: 200, data: { success: true, data: [] } };
    });

    const onAddSpy = jest.fn();
    const onBuySpy = jest.fn();
    const onRequireLoginSpy = jest.fn();
    let variantCard!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        variantCard = ReactTestRenderer.create(
          <ThemeProvider>
            <AttractiveProductCard
              id={1}
              title="ChiCken"
              price={200}
              stock={0}
              productType="variant"
              variants={[{ Id: 11, ProductId: 1, Price: '200.00', Stock: 20 }]}
              onAddToCart={onAddSpy}
              onBuyNow={onBuySpy}
              onRequireLogin={onRequireLoginSpy}
            />
          </ThemeProvider>,
        );
      });

      const addBtn = variantCard.root.findByProps({
        accessibilityLabel: 'Add ChiCken to cart',
      });
      await act(async () => {
        await addBtn.props.onPress();
      });

      expect(onAddSpy).toHaveBeenCalledTimes(1);
      expect(cartPayloads[0]).toEqual(
        expect.objectContaining({ product_id: 1, quantity: 1, variant_id: 11 }),
      );

      const buyBtn = variantCard.root.findByProps({
        accessibilityLabel: 'Buy ChiCken now',
      });
      await act(async () => {
        await buyBtn.props.onPress();
      });
      expect(onBuySpy).toHaveBeenCalledTimes(1);

      // Simulate 401 Invalid token on another un-added card: triggers onRequireLogin cleanly without throwing
      force401 = true;
      await act(async () => {
        variantCard.update(
          <ThemeProvider>
            <AttractiveProductCard
              id={2}
              title="Fresh Chicken"
              price={250}
              stock={16}
              productType="single"
              onAddToCart={onAddSpy}
              onRequireLogin={onRequireLoginSpy}
            />
          </ThemeProvider>,
        );
      });
      const addFreshBtn = variantCard.root.findByProps({
        accessibilityLabel: 'Add Fresh Chicken to cart',
      });
      await act(async () => {
        await addFreshBtn.props.onPress();
      });
      expect(onRequireLoginSpy).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => {
        variantCard?.unmount();
      });
      await clearCachedPermissions();
    }
  });
});
