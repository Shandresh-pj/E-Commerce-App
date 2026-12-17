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

jest.mock('react-native-video', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: (props: any) =>
      ReactLib.createElement(View, {
        ...props,
        testID: props.testID || 'ProductVideoPlayer',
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

jest.mock('axios', () => {
  const mockAxios: any = jest.fn(async () => ({
    status: 200,
    data: { data: [] },
  }));
  mockAxios.get = jest.fn();
  mockAxios.post = jest.fn();
  mockAxios.interceptors = {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  };
  return {
    __esModule: true,
    default: mockAxios,
  };
});

import {
  buildImageGallery,
  buildVideoUrl,
  getFallbackImage,
  getUniqueProductImages,
} from '../src/shared/utils/imageHelper';
import {
  addToApiCart,
  clearRuntimeCaches,
  extractImageGallery,
  extractVideoList,
  fetchAllProducts,
  getLastCartError,
} from '../src/shared/services/main-service';
import {
  formatProductDate,
  getExpiryInfo,
  resolveProductPricing,
  resolveProductRating,
  resolveProductStock,
} from '../src/shared/utils/productUtils';
import { ThemeProvider } from '../src/shared/context/ThemeContext';
import ApiProductDetailModal, {
  ApiProductDetail,
} from '../src/view/elements/ApiProductDetailModal';

const extractText = (node: ReactTestRenderer.ReactTestInstance): string =>
  node
    .findAllByType(RN.Text)
    .map(t => (Array.isArray(t.props.children) ? t.props.children.join('') : String(t.props.children ?? '')))
    .join(' ');

describe('Product page image, images & video listing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.clear();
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

  it('buildVideoUrl rejects invalid tokens and resolves valid video paths', () => {
    expect(buildVideoUrl(null)).toBeNull();
    expect(buildVideoUrl(undefined)).toBeNull();
    expect(buildVideoUrl('')).toBeNull();
    expect(buildVideoUrl('null')).toBeNull();
    expect(buildVideoUrl('undefined')).toBeNull();
    expect(buildVideoUrl({})).toBeNull();

    expect(buildVideoUrl('/uploads/videos/mango.mp4')).toBe(
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/videos/mango.mp4',
    );
    expect(buildVideoUrl('http://cdn.example.com/demo.mp4')).toBe(
      'https://cdn.example.com/demo.mp4',
    );
  });

  it('separates image, images, and video cleanly without mixing video URLs or placeholders', () => {
    const fallback = getFallbackImage('Mango', 'product', 'Fruits');
    const gallery = buildImageGallery(
      [
        '/uploads/images/mango-main.jpg',
        ['/uploads/images/mango-2.jpg', '/uploads/videos/mango.mp4'],
        'https://res.cloudinary.com/demo/image/upload/w_500,q_auto/mango.jpg',
        fallback,
      ],
      'Mango',
      'product',
      'Fruits',
    );

    expect(gallery).toEqual([
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/mango-main.jpg',
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/mango-2.jpg',
      'https://res.cloudinary.com/demo/image/upload/w_500,q_auto/mango.jpg',
    ]);

    const sampleProduct = {
      id: 4,
      name: 'Mango',
      category: 'Fruits',
      image: '/uploads/images/mango-main.jpg',
      images: [
        '/uploads/images/mango-main.jpg',
        '/uploads/images/mango-2.jpg',
        '/uploads/videos/mango-reel.mp4',
      ],
      video: '/uploads/videos/mango.mp4',
    };

    expect(extractImageGallery(sampleProduct, 'product')).toEqual([
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/mango-main.jpg',
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/images/mango-2.jpg',
    ]);
    expect(extractVideoList(sampleProduct)).toEqual([
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/videos/mango.mp4',
      'https://new-e-commerce-backend-xt4w.onrender.com/uploads/videos/mango-reel.mp4',
    ]);
  });

  it('ApiProductDetailModal lists all unique images + video, renders video player on tap, and ignores "null" videos', async () => {
    const productWithMedia: ApiProductDetail = {
      id: 4,
      name: 'Mango',
      description: 'Fresh Alphonso Mangoes',
      price: '399.00',
      barcode: '11112222333344',
      image: '/uploads/images/mango-1.jpg',
      images: [
        '/uploads/images/mango-1.jpg',
        '/uploads/images/mango-2.jpg',
        '/uploads/images/mango-3.jpg',
      ],
      video: '/uploads/videos/mango-preview.mp4',
      category: 'Fruits',
      product_type: 'single',
      stock_in_hand: 30,
      status: 'active',
      variants: [],
    };

    let tree: ReactTestRenderer.ReactTestRenderer | null = null;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <ApiProductDetailModal
              visible
              onClose={jest.fn()}
              productDetail={productWithMedia}
              loading={false}
              qty={0}
              onAdd={jest.fn()}
              onIncrease={jest.fn()}
              onDecrease={jest.fn()}
            />
          </ThemeProvider>,
        );
      });

      const txt = extractText(tree!.root);
      // 3 unique images + 1 video = 4 media slides
      expect(txt).toContain('1 / 4');
      expect(txt).toContain('Tap to Watch Video');
      expect(txt).toContain('VIDEO');

      // Thumbnails: 3 image thumbnails + 1 video thumbnail
      const imageThumbs = tree!.root.findAll(
        n =>
          n.type === RN.TouchableOpacity &&
          typeof n.props?.accessibilityLabel === 'string' &&
          n.props.accessibilityLabel.startsWith('Product image thumbnail'),
      );
      const videoThumbs = tree!.root.findAll(
        n =>
          n.type === RN.TouchableOpacity &&
          typeof n.props?.accessibilityLabel === 'string' &&
          n.props.accessibilityLabel.startsWith('Product video thumbnail'),
      );
      expect(imageThumbs).toHaveLength(3);
      expect(videoThumbs).toHaveLength(1);

      // Video thumbnail should NOT pass the .mp4 URI to Image
      const allImages = tree!.root.findAllByType(RN.Image);
      for (const imgNode of allImages) {
        const uri = imgNode.props?.source?.uri || '';
        expect(uri).not.toContain('.mp4');
      }

      // Select video thumbnail (index 3) and tap Play product video
      await act(async () => {
        videoThumbs[0].props.onPress();
      });
      expect(extractText(tree!.root)).toContain('4 / 4');

      const playBtn = tree!.root.find(
        n =>
          n.type === RN.TouchableOpacity &&
          n.props?.accessibilityLabel === 'Play product video',
      );
      await act(async () => {
        playBtn.props.onPress();
      });

      const player = tree!.root.findByProps({
        testID: 'ProductVideoPlayer',
      });
      expect(player.props.source).toEqual({
        uri: 'https://new-e-commerce-backend-xt4w.onrender.com/uploads/videos/mango-preview.mp4',
      });
      expect(player.props.paused).toBe(false);

      // Switching back to an image thumbnail pauses/hides playback
      await act(async () => {
        imageThumbs[0].props.onPress();
      });
      expect(extractText(tree!.root)).toContain('1 / 4');
      expect(
        tree!.root.findAllByProps({ testID: 'ProductVideoPlayer' }),
      ).toHaveLength(0);

      // Updating productDetail with string "null" video must not show any video slide
      await act(async () => {
        tree!.update(
          <ThemeProvider>
            <ApiProductDetailModal
              visible
              onClose={jest.fn()}
              productDetail={{
                ...productWithMedia,
                id: 5,
                video: 'null',
              }}
              loading={false}
              qty={0}
              onAdd={jest.fn()}
              onIncrease={jest.fn()}
              onDecrease={jest.fn()}
            />
          </ThemeProvider>,
        );
      });
      expect(extractText(tree!.root)).toContain('1 / 3');
      expect(extractText(tree!.root)).not.toContain('Tap to Watch Video');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  it('validates all 4 API product fixtures for unique images, retail pricing, stock thresholds, dates, and actual-only ratings', () => {
    const fixtures = [
      {
        id: 4,
        name: 'Mango',
        price: '399.00',
        purchase_cost: '140.00',
        retail_price: '399.00',
        barcode: '11112222333344',
        image: '/uploads/images/mango-1.jpg',
        images: ['/uploads/images/mango-2.jpg', '/uploads/images/mango-3.jpg'],
        video: null,
        stock: 30,
        stock_in_hand: 30,
        low_stock_threshold: 5,
        critical_stock_threshold: 2,
        base_unit: 'Kg',
        category: 'Fruits',
        product_type: 'single',
        manufacture_date: '2026-12-17',
        expiry_date: '2027-01-31',
      },
      {
        id: 3,
        name: 'Strawberry',
        price: '199.00',
        purchase_cost: '80.00',
        retail_price: '199.00',
        barcode: '11110000424242',
        image: '/uploads/images/straw-1.jpg',
        images: ['/uploads/images/straw-1.jpg', '/uploads/images/straw-2.jpg'],
        video: null,
        stock: 20,
        stock_in_hand: 20,
        low_stock_threshold: 5,
        critical_stock_threshold: 2,
        base_unit: 'Kg',
        category: 'Fruits',
        product_type: 'single',
        manufacture_date: '2026-12-17',
        expiry_date: '2026-12-31',
      },
      {
        id: 2,
        name: 'Fresh Chicken',
        price: '280.00',
        purchase_cost: '100.00',
        retail_price: '250.00',
        barcode: '55555557777755',
        image: '/uploads/images/fc-1.jpg',
        images: [
          '/uploads/images/fc-2.jpg',
          '/uploads/images/fc-3.jpg',
          '/uploads/images/fc-4.jpg',
        ],
        video: null,
        stock: 16,
        stock_in_hand: 16,
        low_stock_threshold: 5,
        critical_stock_threshold: 2,
        base_unit: 'Kg',
        category: 'Meat',
        product_type: 'single',
        manufacture_date: '2026-12-14',
        expiry_date: '2026-12-31',
      },
      {
        id: 1,
        name: 'ChiCken',
        price: '200.00',
        purchase_cost: '100.00',
        retail_price: '200.00',
        barcode: '90909080908070',
        image: '/uploads/images/c-1.jpg',
        images: [
          '/uploads/images/c-1.jpg',
          '/uploads/images/c-2.jpg',
          '/uploads/images/c-3.jpg',
        ],
        video: null,
        stock: 16,
        stock_in_hand: 16,
        low_stock_threshold: 5,
        critical_stock_threshold: 2,
        base_unit: 'Kg',
        category: 'Meat',
        product_type: 'variant',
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
            ProductAttribute: { Id: 2, Name: 'Chicken 1' },
            ProductAttributeValue: { Id: 2, Name: 'Boneless 1' },
          },
        ],
      },
    ];

    expect(getUniqueProductImages(fixtures[0])).toHaveLength(3);
    expect(getUniqueProductImages(fixtures[1])).toHaveLength(2);
    expect(getUniqueProductImages(fixtures[2])).toHaveLength(4);
    expect(getUniqueProductImages(fixtures[3])).toHaveLength(3);

    // Pricing: Fresh Chicken uses retail_price 250 with 280 compare-at; Mango has no fake MRP
    const fcPricing = resolveProductPricing(fixtures[2]);
    expect(fcPricing.sellingPrice).toBe(250);
    expect(fcPricing.originalPrice).toBe(280);
    expect(fcPricing.discountPercent).toBe(11);

    const mangoPricing = resolveProductPricing(fixtures[0]);
    expect(mangoPricing.sellingPrice).toBe(399);
    expect(mangoPricing.originalPrice).toBeNull();
    expect(mangoPricing.discountPercent).toBe(0);

    // Stock: threshold checks and variant stock NOT summed with product stock
    expect(resolveProductStock(fixtures[0]).formattedQty).toBe('30 Kg');
    expect(resolveProductStock(fixtures[0]).status).toBe('in_stock');
    expect(
      resolveProductStock({ ...fixtures[0], stock_in_hand: 4 }).status,
    ).toBe('low_stock');
    expect(
      resolveProductStock({ ...fixtures[0], stock_in_hand: 2 }).status,
    ).toBe('critical_stock');
    expect(
      resolveProductStock({ ...fixtures[0], stock_in_hand: 0 }).canPurchase,
    ).toBe(false);
    expect(
      resolveProductStock(fixtures[3], fixtures[3].variants[0]).quantity,
    ).toBe(20); // NOT 16 + 20

    // Dates: timezone-safe DD Mon YYYY, expired & expiring soon detection
    expect(formatProductDate(fixtures[0].manufacture_date)).toBe('17 Dec 2026');
    expect(formatProductDate(fixtures[0].expiry_date)).toBe('31 Jan 2027');
    expect(formatProductDate(fixtures[2].manufacture_date)).toBe('14 Dec 2026');
    expect(formatProductDate(fixtures[3].manufacture_date)).toBe('07 Dec 2026');
    expect(formatProductDate(null)).toBeNull();
    expect(formatProductDate('invalid-date')).toBeNull();

    const refToday = new Date(2026, 11, 20); // 20 Dec 2026
    expect(getExpiryInfo('2026-12-31', refToday).status).toBe('expiring_soon');
    expect(getExpiryInfo('2026-12-10', refToday).status).toBe('expired');
    expect(getExpiryInfo('2027-01-31', refToday).status).toBe('valid');

    // Rating: null when not provided by backend
    expect(resolveProductRating(fixtures[0])).toBeNull();
    expect(resolveProductRating({ ...fixtures[0], avg_rating: '4.6' })).toEqual(
      { value: 4.6, formatted: '4.6', reviewCount: null },
    );
  });

  it('ApiProductDetailModal renders retail price, stock, dates, variants, and blocks out-of-stock/excess cart adds', async () => {
    const onAdd = jest.fn();
    const variantProduct: ApiProductDetail = {
      id: 1,
      name: 'ChiCken',
      description: 'Fresh dressed poultry',
      price: '280.00',
      retail_price: '250.00',
      barcode: '90909080908070',
      image: '/uploads/images/c-1.jpg',
      images: ['/uploads/images/c-1.jpg', '/uploads/images/c-2.jpg'],
      video: null,
      category: 'Meat',
      base_unit: 'Kg',
      product_type: 'variant',
      stock: 16,
      stock_in_hand: 16,
      low_stock_threshold: 5,
      critical_stock_threshold: 2,
      manufacture_date: '2026-12-07',
      expiry_date: '2026-12-31',
      status: 'active',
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
          ProductAttribute: { Id: 2, Name: 'Chicken 1', AttributeNameCode: 'Chicken' },
          ProductAttributeValue: { Id: 2, Name: 'Boneless 1', AttributeValueCode: 'Boneless' },
        },
        {
          Id: 2,
          CompanyId: 0,
          ProductId: 1,
          Barcode: '90999999888899',
          Price: '240.00',
          Stock: 0,
          ProductAttributeId: 2,
          ProductAttributeValueId: 3,
          ProductAttribute: { Id: 2, Name: 'Chicken 1', AttributeNameCode: 'Chicken' },
          ProductAttributeValue: { Id: 3, Name: 'Curry Cut', AttributeValueCode: 'CurryCut' },
        },
      ],
    };

    let tree: ReactTestRenderer.ReactTestRenderer | null = null;
    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <ApiProductDetailModal
              visible
              onClose={jest.fn()}
              productDetail={variantProduct}
              loading={false}
              qty={0}
              onAdd={onAdd}
              onIncrease={jest.fn()}
              onDecrease={jest.fn()}
            />
          </ThemeProvider>,
        );
      });

      const txt = extractText(tree!.root);
      expect(txt).toContain('In Stock · 20 Kg available');
      expect(txt).toContain('₹200.00');
      expect(txt).toContain('90999999888888');
      expect(txt).toContain('07 Dec 2026');
      expect(txt).toContain('31 Dec 2026');
      expect(txt).toContain('Variant');
      expect(txt).toContain('Chicken 1: Boneless 1');
      // No fabricated 4.8 rating when backend doesn't return one
      expect(txt).not.toContain('4.8');

      // Out-of-stock variant is disabled
      const disabledVariantBtn = tree!.root.find(
        n =>
          n.type === RN.TouchableOpacity &&
          n.props?.accessibilityLabel === 'Variant Chicken 1: Curry Cut',
      );
      expect(disabledVariantBtn.props.disabled).toBe(true);

      // Add to Cart forwards product id + selected variant
      const addBtn = tree!.root.find(
        n =>
          n.type === RN.TouchableOpacity &&
          n.props?.accessibilityLabel === 'Add to Cart',
      );
      await act(async () => {
        addBtn.props.onPress();
      });
      expect(onAdd).toHaveBeenCalledWith(1, variantProduct.variants[0]);

      // Out of stock product disables Add to Cart
      clearRuntimeCaches();
      const oosOk = await addToApiCart(99, 1, {
        id: 99,
        name: 'Sold Out Item',
        price: 100,
        stock_in_hand: 0,
        stock: 0,
      });
      expect(oosOk).toBe(false);
      expect(getLastCartError()?.message).toContain('out of stock');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  it('fetchAllProducts handles HTTP/API errors gracefully without crashing', async () => {
    clearRuntimeCaches();
    const axios = require('axios').default;
    axios.mockImplementation(async () => ({
      status: 500,
      data: { success: false, message: 'Internal Server Error' },
    }));

    const result = await fetchAllProducts(1, 50);
    expect(result.ok).toBe(false);
    expect(result.items).toEqual([]);
    expect(result.error).toBeTruthy();

    axios.mockImplementation(async () => ({
      status: 200,
      data: { data: [] },
    }));
  });
});
