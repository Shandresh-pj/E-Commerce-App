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

const mockNav = {
  navigate: jest.fn(),
  replace: jest.fn(),
  goBack: jest.fn(),
  canGoBack: jest.fn(() => true),
};

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (cb: () => void) => {
    const ReactLib = require('react');
    ReactLib.useEffect(() => cb(), [cb]);
  },
  useNavigation: () => mockNav,
}));

const mockIsLocationEnabled = jest.fn(() => Promise.resolve(false));
jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    isLocationEnabled: (...args: any[]) =>
      (mockIsLocationEnabled as any)(...args),
  },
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

jest.mock('react-native-video', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: (props: any) =>
      ReactLib.createElement(View, {
        ...props,
        testID: 'MockNativeVideo',
      }),
  };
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
    Polygon: makeMock('SvgPolygon'),
    Polyline: makeMock('SvgPolyline'),
    Defs: makeMock('SvgDefs'),
    LinearGradient: makeMock('SvgLinearGradient'),
    RadialGradient: makeMock('SvgRadialGradient'),
    Stop: makeMock('SvgStop'),
  };
});

import { ThemeProvider } from '../src/shared/context/ThemeContext';
import HomeScreen from '../src/view/screens/home/Home';
import ApiProductDetailModal from '../src/view/elements/ApiProductDetailModal';
import PlaceOrderScreen from '../src/view/screens/PlaceOrder/PlaceOrder';
import OrderTrackingScreen from '../src/view/screens/OrderTracking/OrderTracking';
import * as mainService from '../src/shared/services/main-service';
import {
  EXPRESS_DELIVERY_SLOTS,
  getTrackedOrder,
} from '../src/shared/services/orderService';
import { setAsyncData } from '../src/shared/utils/storage';

const extractAllText = (root: ReactTestRenderer.ReactTestInstance) =>
  root
    .findAllByType(RN.Text)
    .map(n =>
      Array.isArray(n.props.children)
        ? n.props.children.join('')
        : String(n.props.children ?? ''),
    )
    .join(' ');

describe('Home Location Popup, Media Video + Buy Now, Real Checkout & Live Tracking Flows', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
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

  test('Home location popup shows whenever location/GPS is disabled even with saved manual address, and hides when location is enabled', async () => {
    const origOS = RN.Platform.OS;
    Object.defineProperty(RN.Platform, 'OS', {
      value: 'android',
      configurable: true,
    });

    // Save a manual address in storage — GPS disabled MUST STILL show popup
    await setAsyncData('selected_delivery_address', {
      isCurrentLocation: false,
      label: 'Home',
      line1: 'Velachery',
      city: 'Chennai',
      fullAddress: 'Velachery, Chennai',
    });

    jest.spyOn(mainService, 'fetchAllProducts').mockResolvedValue({
      items: [],
      totalPages: 1,
      totalCount: 0,
      currentPage: 1,
    });
    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchMyWishlist').mockResolvedValue([]);

    // 1. Disabled GPS -> popup MUST show
    const checkSpy = jest
      .spyOn(RN.PermissionsAndroid, 'check')
      .mockResolvedValue(true as any);
    mockIsLocationEnabled.mockResolvedValue(false);

    let tree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <HomeScreen navigation={mockNav} />
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });

      const modalsWhileDisabled = tree.root.findAllByProps({
        accessibilityLabel: 'Home Location Permission Modal',
      });
      expect(modalsWhileDisabled.length).toBeGreaterThan(0);

      // 2. Enable Location -> popup MUST hide on focus/allow
      checkSpy.mockResolvedValue(true as any);
      mockIsLocationEnabled.mockResolvedValue(true);
      const allowBtn = tree.root.findByProps({
        accessibilityLabel: 'Allow Location Access',
      });
      await act(async () => {
        await allowBtn.props.onPress();
      });

      const modalsAfterEnabled = tree.root
        .findAllByType(RN.Modal)
        .filter(m => m.props.visible === true);
      expect(modalsAfterEnabled.length).toBe(0);
    } finally {
      Object.defineProperty(RN.Platform, 'OS', {
        value: origOS,
        configurable: true,
      });
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('ApiProductDetailModal renders primary image, gallery, react-native-video player, API specs, and Add to Cart + Buy Now buttons', async () => {
    const onBuyNow = jest.fn();
    const onAdd = jest.fn();

    let tree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <ApiProductDetailModal
              visible={true}
              onClose={jest.fn()}
              loading={false}
              qty={0}
              onAdd={onAdd}
              onIncrease={jest.fn()}
              onDecrease={jest.fn()}
              onBuyNow={onBuyNow}
              onViewCart={jest.fn()}
              productDetail={{
                id: 1,
                name: 'ChiCken',
                description: 'Farm Fresh Tender Cut',
                price: '200.00',
                barcode: '90909080908070',
                image: '/uploads/images/chicken-primary.jpg',
                images: [
                  '/uploads/images/chicken-primary.jpg',
                  '/uploads/images/chicken-2.jpg',
                ],
                video: '/uploads/videos/chicken-prep.mp4',
                stock: 20,
                stock_in_hand: 20,
                base_unit: 'Kg',
                category: 'Meat',
                product_type: 'variant',
                sale_channel: 'both',
                status: 'active',
                approval_status: 'Published',
                manufacture_date: '2026-12-07',
                expiry_date: '2026-12-31',
                variants: [
                  {
                    Id: 1,
                    CompanyId: 0,
                    ProductId: 1,
                    Barcode: '90999999888888',
                    Price: '200.00',
                    Stock: 20,
                    ProductAttributeId: 2,
                    ProductAttributeValueId: 2,
                    ProductAttribute: {
                      Id: 2,
                      Name: 'Chicken 1',
                      AttributeNameCode: 'Chicken',
                    },
                    ProductAttributeValue: {
                      Id: 2,
                      Name: 'Boneless 1',
                      AttributeValueCode: 'Boneless',
                    },
                  },
                ],
                Attributes: [
                  {
                    Id: 4,
                    ProductId: 1,
                    ProductAttributeId: 2,
                    ProductAttributeValueId: 2,
                    AttributeName: 'Chicken 1',
                    AttributeValue: 'Boneless 1',
                  },
                ],
              }}
            />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const txt = extractAllText(tree.root);
      expect(txt).toContain('ChiCken');
      expect(txt).toContain('1 / 3'); // 2 unique photos + 1 video
      expect(txt).toContain('2 Photos · 1 Product Video');
      expect(txt).toContain('Boneless 1');
      expect(txt).toContain('90999999888888');
      expect(txt).toContain('Farm Fresh Tender Cut');
      expect(txt).toContain('Buy Now');
      expect(txt).toContain('Add to Cart');

      // Switch to video slide -> mounts Native Video player
      const videoThumb = tree.root.findByProps({
        accessibilityLabel: 'Select product video 3',
      });
      await act(async () => {
        videoThumb.props.onPress();
      });
      expect(tree.root.findAllByProps({ testID: 'MockNativeVideo' }).length).toBeGreaterThan(0);

      // Tap Buy Now invokes onBuyNow with product + selected variant
      const buyNowBtn = tree.root.findByProps({
        accessibilityLabel: 'Buy Now ChiCken',
      });
      await act(async () => {
        await buyNowBtn.props.onPress();
      });
      expect(onBuyNow).toHaveBeenCalledTimes(1);
      expect(onBuyNow.mock.calls[0][1]?.Barcode).toBe('90999999888888');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('Express delivery slots enforce 10 min to 60 min (1 hour) bounds, PlaceOrder integrates current address/payment/review, and OrderTracking displays live order telemetry', async () => {
    EXPRESS_DELIVERY_SLOTS.forEach(slot => {
      expect(slot.minMinutes).toBeGreaterThanOrEqual(10);
      expect(slot.maxMinutes).toBeLessThanOrEqual(60);
    });

    await setAsyncData('selected_delivery_address', {
      isCurrentLocation: true,
      label: 'Current Location',
      name: 'Karthik',
      phone: '9876543210',
      line1: '14, Anna Salai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600002',
      fullAddress: '14, Anna Salai, Chennai, Tamil Nadu, 600002',
    });

    jest.spyOn(mainService, 'fetchMyProfile').mockResolvedValue(null);
    jest.spyOn(mainService, 'getData').mockResolvedValue({ data: { data: [] } });

    const nav = {
      navigate: jest.fn(),
      replace: jest.fn(),
      goBack: jest.fn(),
    };

    let checkoutTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        checkoutTree = ReactTestRenderer.create(
          <ThemeProvider>
            <PlaceOrderScreen
              navigation={nav}
              route={{
                params: {
                  buyNowItem: {
                    id: 2,
                    name: 'Fresh Chicken',
                    price: 280,
                    quantity: 2,
                    unit: 'Kg',
                    category: 'Meat',
                    image: '/uploads/images/chicken-primary.jpg',
                  },
                },
              }}
            />
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      // Step 1 shows REAL Current Location address, never Evergreen Terrace
      const step1Txt = extractAllText(checkoutTree.root);
      expect(step1Txt).toContain('Current Location Address');
      expect(step1Txt).toContain('14, Anna Salai, Chennai, Tamil Nadu, 600002');
      expect(step1Txt).not.toContain('Evergreen Terrace');

      // Advance to Step 2 Delivery (min 10m - max 60m)
      const continueBtn = checkoutTree.root.findByProps({
        accessibilityLabel: 'Continue Checkout',
      });
      await act(async () => {
        continueBtn.props.onPress();
      });
      const step2Txt = extractAllText(checkoutTree.root);
      expect(step2Txt).toContain('10–15 mins');
      expect(step2Txt).toContain('45–60 mins');
      expect(step2Txt).not.toContain('Business Days');

      // Advance to Step 3 Payment (integrated Wallet, UPI, Cards, COD)
      await act(async () => {
        checkoutTree.root
          .findByProps({ accessibilityLabel: 'Continue Checkout' })
          .props.onPress();
      });
      const step3Txt = extractAllText(checkoutTree.root);
      expect(step3Txt).toContain('SVK Wallet Balance');
      expect(step3Txt).toContain('UPI Apps');
      expect(step3Txt).toContain('Visa');

      // Select Cash / QR on Delivery to place directly without native UPI chooser popup
      const codCard = checkoutTree.root.findByProps({
        accessibilityLabel: 'Select Cash on Delivery payment',
      });
      await act(async () => {
        codCard.props.onPress();
        await Promise.resolve();
      });

      // Advance to Step 4 Review -> Real subtotal (2 * 280 = ₹560.00), NO ₹1,167.99
      await act(async () => {
        checkoutTree.root
          .findByProps({ accessibilityLabel: 'Continue Checkout' })
          .props.onPress();
      });
      const step4Txt = extractAllText(checkoutTree.root);
      expect(step4Txt).toContain('Fresh Chicken');
      expect(step4Txt).toContain('560.00');
      expect(step4Txt).not.toContain('1,167.99');
      expect(step4Txt).toContain('14, Anna Salai');

      // Place order -> persists order & replaces with OrderTracking
      await act(async () => {
        await checkoutTree.root
          .findByProps({ accessibilityLabel: 'Confirm and Place Order' })
          .props.onPress();
      });

      expect(nav.replace).toHaveBeenCalledTimes(1);
      const [destRoute, destParams] = nav.replace.mock.calls[0];
      expect(destRoute).toBe('OrderTracking');
      expect(destParams?.order?.totalAmount).toBe(560);
      expect(destParams?.order?.address?.fullAddress).toContain('14, Anna Salai');

      // Stored active order resolves cleanly in OrderTracking
      const persisted = await getTrackedOrder();
      expect(persisted?.orderNumber).toBe(destParams.order.orderNumber);

      // Render OrderTracking with created order
      let trackTree!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        trackTree = ReactTestRenderer.create(
          <ThemeProvider>
            <OrderTrackingScreen
              navigation={nav}
              route={{ params: destParams }}
            />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const trackTxt = extractAllText(trackTree.root);
      expect(trackTxt).toContain(destParams.order.orderNumber);
      expect(trackTxt).toContain('14, Anna Salai, Chennai, Tamil Nadu, 600002');
      expect(trackTxt).toContain('560.00');
      expect(trackTxt).toContain('25–35 min window');

      // Advance stage milestone updates dynamically to Out for Delivery -> Delivered
      await act(async () => {
        await trackTree.root
          .findByProps({ accessibilityLabel: 'Update Delivery Milestone' })
          .props.onPress();
        await Promise.resolve();
      });
      expect(extractAllText(trackTree.root)).toContain('ON THE WAY');

      await act(async () => {
        trackTree?.unmount();
      });
    } finally {
      await act(async () => {
        checkoutTree?.unmount();
      });
    }
  }, 15000);
});
