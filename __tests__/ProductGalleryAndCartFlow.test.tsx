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

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    isLocationEnabled: jest.fn(() => Promise.resolve(true)),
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
import { ThemeProvider } from '../src/shared/context/ThemeContext';
import { AddToCartButton } from '../src/design-system/components/AddToCartButton';
import HomeScreen from '../src/view/screens/home/Home';
import ApiProductDetailModal from '../src/view/elements/ApiProductDetailModal';
import WishListScreen from '../src/view/screens/WishList/WishList';
import {
  buildImageGallery,
  getFallbackImage,
} from '../src/shared/utils/imageHelper';
import * as mainService from '../src/shared/services/main-service';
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

describe('Product Primary & Gallery Images and Common Animated Add-to-Cart Flow', () => {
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

  test('extractImageGallery prioritizes primary image across primary_image, is_primary, and nested ProductImages.Images without fallback pollution', () => {
    // 1. Nested ProductImages with IsPrimary on second entry
    const nestedGallery = mainService.extractImageGallery(
      {
        id: 1,
        name: 'Artisan Coffee',
        ProductImages: [
          { Id: 1, IsPrimary: false, Images: { ImageName: '/uploads/side.jpg' } },
          { Id: 2, IsPrimary: true, Images: { ImageName: '/uploads/hero.jpg' } },
          { Id: 3, IsPrimary: false, Images: { ImageName: '/uploads/back.jpg' } },
        ],
      },
      'product',
    );
    expect(nestedGallery).toEqual([
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/hero.jpg',
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/side.jpg',
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/back.jpg',
    ]);

    // 2. primary_image + gallery_images + CDN URL with commas
    const cdnPrimary =
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_600/v1/primary.jpg';
    const cdnGallery = mainService.extractImageGallery(
      {
        id: 2,
        name: 'Silk Tea',
        primary_image: cdnPrimary,
        gallery_images: ['/uploads/tea-2.jpg', cdnPrimary],
      },
      'product',
    );
    expect(cdnGallery).toEqual([
      cdnPrimary,
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/tea-2.jpg',
    ]);

    // 3. Merging synthetic fallback with real image drops the fallback completely
    const fallback = getFallbackImage('Silk Tea', 'product', 'Beverages');
    const merged = buildImageGallery(
      [fallback, '/uploads/real-primary.jpg', '/uploads/real-2.jpg'],
      'Silk Tea',
      'product',
      'Beverages',
    );
    expect(merged).toEqual([
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/real-primary.jpg',
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/real-2.jpg',
    ]);
  });

  test('Common AddToCartButton renders card, compact, and detail variants with animated transitions & stepper', async () => {
    const onAdd = jest.fn();
    const onIncrement = jest.fn();
    const onDecrement = jest.fn();
    const onViewCart = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <AddToCartButton
              variant="card"
              quantity={0}
              onAdd={onAdd}
              addAccessibilityLabel="Card Add"
            />
            <AddToCartButton
              variant="detail"
              quantity={2}
              onAdd={onAdd}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
              onViewCart={onViewCart}
              addAccessibilityLabel="Detail Add"
              decrementAccessibilityLabel="Detail Dec"
              viewCartAccessibilityLabel="Detail View Cart"
            />
            <AddToCartButton
              variant="compact"
              inStock={false}
              quantity={0}
              onAdd={onAdd}
            />
          </ThemeProvider>,
        );
      });

      const txt = extractAllText(tree.root);
      expect(txt).toContain('Add');
      expect(txt).toContain('2');
      expect(txt).toContain('View Cart');
      expect(txt).toContain('Out of Stock');

      const cardAddBtn = tree.root.findByProps({ accessibilityLabel: 'Card Add' });
      await act(async () => {
        cardAddBtn.props.onPress();
      });
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect(extractAllText(tree.root)).toContain('Added');

      const detailInc = tree.root.findByProps({ accessibilityLabel: 'Detail Add' });
      const detailDec = tree.root.findByProps({ accessibilityLabel: 'Detail Dec' });
      const detailCart = tree.root.findByProps({
        accessibilityLabel: 'Detail View Cart',
      });
      await act(async () => {
        detailInc.props.onPress();
        detailDec.props.onPress();
        detailCart.props.onPress();
      });
      expect(onIncrement).toHaveBeenCalledTimes(1);
      expect(onDecrement).toHaveBeenCalledTimes(1);
      expect(onViewCart).toHaveBeenCalledTimes(1);
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('HomeScreen shows product primary image, clicking product displays primary + gallery images, and Add to Cart updates optimistically', async () => {
    await setAsyncData('selected_delivery_address', {
      isCurrentLocation: false,
      label: 'Home',
      city: 'Chennai',
      line1: 'Adyar',
    });

    const primaryUrl =
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/espresso-primary.jpg';
    const gallery2Url =
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/espresso-side.jpg';
    const gallery3Url =
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/espresso-box.jpg';

    jest.spyOn(mainService, 'fetchAllProducts').mockResolvedValue({
      items: [
        {
          id: 901,
          name: 'Royal Espresso Maker',
          price: 2499,
          compare_at_price: 2999,
          category: 'Appliances',
          image: primaryUrl,
          images: [primaryUrl, gallery2Url, gallery3Url],
        },
      ],
      totalPages: 1,
      totalCount: 1,
      currentPage: 1,
      ok: true,
    });
    jest.spyOn(mainService, 'fetchCategories').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchApiCart').mockResolvedValue([]);
    jest.spyOn(mainService, 'fetchMyWishlist').mockResolvedValue([]);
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

      // Home card shows primary image as initial RN.Image uri
      const homeImageUris = tree.root
        .findAllByType(RN.Image)
        .map(img => img.props.source?.uri)
        .filter(Boolean);
      expect(homeImageUris).toContain(primaryUrl);

      // Click Add to Cart on Home card
      const addBtn = tree.root.findByProps({
        accessibilityLabel: 'Add Royal Espresso Maker to cart',
      });
      await act(async () => {
        await addBtn.props.onPress();
        await Promise.resolve();
      });
      expect(addCartSpy).toHaveBeenCalledTimes(1);
      expect(extractAllText(tree.root)).toContain('Royal Espresso Maker added to Cart');

      // Click the product card to open detail modal showing primary + gallery images
      const productCardBtn = tree.root.findByProps({
        accessibilityLabel: 'Royal Espresso Maker',
      });
      await act(async () => {
        productCardBtn.props.onPress();
        await Promise.resolve();
      });

      const modal = tree.root.findByType(ApiProductDetailModal);
      expect(modal.props.visible).toBe(true);
      expect(modal.props.productDetail?.image).toBe(primaryUrl);
      expect(modal.props.productDetail?.images).toEqual([
        primaryUrl,
        gallery2Url,
        gallery3Url,
      ]);
      expect(extractAllText(tree.root)).toContain('1 / 3');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('addToApiCart persists optimistically on fresh storage without server wipe, and WishList removeItem updates state', async () => {
    // 1. Simulate failed/unauthorized backend cart add + empty server GET /cart
    const origAdapter = axios.defaults.adapter;
    axios.defaults.adapter = async (config: any) => {
      if (String(config.method).toUpperCase() === 'POST') {
        return {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config,
          data: { message: 'Unauthorized' },
        };
      }
      return {
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
        data: [],
      };
    };

    try {
      await mainService.addToApiCart(404, 1, {
        name: 'Fresh Mango',
        price: 120,
        image: '/uploads/mango.jpg',
      });

      const cartAfterAdd = await mainService.fetchApiCart();
      expect(cartAfterAdd).toHaveLength(1);
      expect(cartAfterAdd[0]).toEqual(
        expect.objectContaining({
          id: 404,
          name: 'Fresh Mango',
          quantity: 1,
          image:
            'https://new-e-commerce-backend-xt4w.onrender.com/uploads/mango.jpg',
        }),
      );
    } finally {
      axios.defaults.adapter = origAdapter;
    }

    // 2. WishList remove button removes item cleanly (toggleWishlist returns false when removed)
    jest.spyOn(mainService, 'fetchMyWishlist').mockResolvedValue([
      {
        id: 88,
        name: 'Saffron Honey',
        price: 499,
        image: '/uploads/honey.jpg',
      },
    ]);
    jest.spyOn(mainService, 'toggleWishlist').mockResolvedValue(false);

    let wishTree!: ReactTestRenderer.ReactTestRenderer;
    try {
      await act(async () => {
        wishTree = ReactTestRenderer.create(
          <ThemeProvider>
            <WishListScreen />
          </ThemeProvider>,
        );
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(extractAllText(wishTree.root)).toContain('Saffron Honey');

      const touchables = wishTree.root.findAllByType(RN.TouchableOpacity);
      const heartRemoveBtn = touchables.find(
        t => typeof t.props.onPress === 'function' && t.props.hitSlop?.top === 8,
      );
      expect(heartRemoveBtn).toBeTruthy();
      await act(async () => {
        await heartRemoveBtn!.props.onPress();
      });
      expect(extractAllText(wishTree.root)).not.toContain('Saffron Honey');
    } finally {
      await act(async () => {
        wishTree?.unmount();
      });
    }
  }, 15000);
});
