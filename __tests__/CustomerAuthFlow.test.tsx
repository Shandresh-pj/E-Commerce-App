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
    getCurrentPosition: jest.fn(),
    requestAuthorization: jest.fn(),
  },
}));

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {
    isLocationEnabled: jest.fn(() => Promise.resolve(true)),
  },
}));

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
import {
  clearCustomerSession,
  CUSTOMER_USER_TYPE,
  extractAuthPayload,
  getStoredAuthToken,
  isCustomerUser,
  isStoredCustomerSession,
  persistCustomerSession,
} from '../src/shared/services/customerSession';
import { authHeaderNew } from '../src/shared/services/auth-header';
import authService from '../src/shared/services/auth.service';
import '../src/shared/services/main-service';
import { ThemeProvider } from '../src/shared/context/ThemeContext';
import { Login } from '../src/view/screens/login/login';
import { LOGIN_SUCCESS } from '../src/shared/redux/constants/types';

describe('Customer Auth Policy, Email Check, Token Generation & Manual Logout', () => {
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

  test('enforces manual-logout-only policy for Customer tokens while allowing auto-clear for Employee', async () => {
    expect(isCustomerUser({ userType: 'Customer', email: 'c@svk.com' })).toBe(
      true,
    );
    expect(isCustomerUser({ userType: 'Employee', email: 'e@svk.com' })).toBe(
      false,
    );

    await persistCustomerSession({
      user: {
        id: 42,
        name: 'Asha',
        email: 'asha@svk.com',
        userType: CUSTOMER_USER_TYPE,
      },
      accessToken: 'jwt-customer-access-999',
      refreshToken: 'jwt-customer-refresh-999',
    });

    expect(await isStoredCustomerSession()).toBe(true);
    expect(await getStoredAuthToken()).toBe('jwt-customer-access-999');
    expect(await authHeaderNew()).toEqual({
      Authorization: 'Bearer jwt-customer-access-999',
    });

    // Automatic logout triggers MUST preserve Customer tokens
    const autoCleared = await clearCustomerSession({ reason: 'auto' });
    expect(autoCleared).toBe(false);
    expect(await getStoredAuthToken()).toBe('jwt-customer-access-999');

    const serviceAutoCleared = await authService.logout('auto');
    expect(serviceAutoCleared).toBe(false);
    expect(await getStoredAuthToken()).toBe('jwt-customer-access-999');

    // Explicit manual logout MUST clear Customer tokens
    const manualCleared = await authService.manualLogout();
    expect(manualCleared).toBe(true);
    expect(await getStoredAuthToken()).toBeNull();
    expect(await authHeaderNew()).toEqual({ Authorization: '' });

    // Non-customer (Employee) CAN be auto-cleared
    await persistCustomerSession({
      user: { id: 7, name: 'Emp', email: 'emp@svk.com', userType: 'Employee' },
      accessToken: 'jwt-emp-token',
    });
    expect(await isStoredCustomerSession()).toBe(false);
    expect(await clearCustomerSession({ reason: 'auto' })).toBe(true);
    expect(await getStoredAuthToken()).toBeNull();
  });

  test('checkCustomerEmail verifies registered status and extracts generated tokens', async () => {
    const postSpy = jest.spyOn(axios, 'post').mockResolvedValueOnce({
      status: 200,
      data: {
        registered: true,
        message: 'Registered Customer verified',
        token: 'tok-abc-1234567890',
        refreshToken: 'ref-xyz-098765',
        user: {
          id: 10,
          name: 'Maya',
          email: 'maya@svk.com',
          userType: 'Customer',
        },
      },
    } as any);

    const res = await authService.checkCustomerEmail(
      'maya@svk.com',
      CUSTOMER_USER_TYPE,
    );
    expect(postSpy).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/check-email'),
      { email: 'maya@svk.com', userType: 'Customer' },
      expect.any(Object),
    );
    expect(res.foundEndpoint).toBe(true);
    expect(res.registered).toBe(true);
    expect(res.accessToken).toBe('tok-abc-1234567890');
    expect(res.refreshToken).toBe('ref-xyz-098765');
    expect(res.userType).toBe('Customer');

    const extracted = extractAuthPayload(
      { status: 200, data: res.rawData },
      'maya@svk.com',
    );
    expect(extracted.accessToken).toBe('tok-abc-1234567890');
    expect(extracted.user?.userType).toBe('Customer');
  });

  test('Login screen checks customer email safely without bypassing auth or exposing tokens', async () => {
    jest.spyOn(authService, 'checkCustomerEmail').mockResolvedValueOnce({
      foundEndpoint: true,
      registered: true,
      exists: true,
      userType: 'Customer',
      message: 'Registered Customer — Verification required.',
      user: {
        id: 88,
        name: 'Meera',
        email: 'meera@svk.com',
        userType: 'Customer',
      },
      accessToken: 'svk_live_token_alpha_beta_gamma_123456',
      refreshToken: 'svk_refresh_token_9876543210',
      expiresIn: '30d',
      status: 200,
      rawData: {
        registered: true,
        userType: 'Customer',
        token: 'svk_live_token_alpha_beta_gamma_123456',
      },
    });

    const navigation = {
      navigate: jest.fn(),
      replace: jest.fn(),
      canGoBack: () => false,
    };
    const dispatch = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <Login navigation={navigation} dispatch={dispatch} />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const emailInput = tree.root.findByProps({
        placeholder: 'alex.morgan@domain.com',
      });
      await act(async () => {
        emailInput.props.onChangeText('meera@svk.com');
      });

      const checkBtn = tree.root.findByProps({
        accessibilityLabel: 'Check Email Registration',
      });
      await act(async () => {
        await checkBtn.props.onPress();
      });

      expect(authService.checkCustomerEmail).toHaveBeenCalledWith(
        'meera@svk.com',
        'Customer',
      );
      // Security: checking email status MUST NEVER authenticate or issue tokens without credentials
      expect(dispatch).not.toHaveBeenCalled();
      expect(navigation.replace).not.toHaveBeenCalled();
      expect(await getStoredAuthToken()).toBeNull();

      const texts = tree.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        );
      const combined = texts.join(' ');
      expect(combined).toContain('✓ Registered');
      expect(combined).not.toContain('GENERATED ACCESS TOKEN');
      expect(combined).not.toContain('Show Server Response');
      expect(combined).not.toContain('svk_live_token_alpha_beta_gamma_123456');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('Register flow submits Customer registration, stores token securely without UI exposure, and routes directly to Home', async () => {
    jest.spyOn(authService, 'checkCustomerEmail').mockResolvedValue({
      foundEndpoint: true,
      registered: false,
      exists: false,
      userType: 'Customer',
      message: 'New customer email available',
      user: null,
      accessToken: null,
      refreshToken: null,
      expiresIn: null,
      status: 200,
      rawData: { registered: false },
    });

    jest.spyOn(authService, 'register').mockResolvedValueOnce({
      status: 201,
      data: {
        success: true,
        message: 'Customer registered and tokens generated',
        token: 'svk_reg_token_9988776655443322',
        refreshToken: 'svk_reg_refresh_11223344',
        user: {
          id: 105,
          name: 'Arjun',
          email: 'arjun@svk.com',
          userType: 'Customer',
        },
      },
    } as any);

    const navigation = {
      navigate: jest.fn(),
      replace: jest.fn(),
      canGoBack: () => false,
    };
    const dispatch = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <Login navigation={navigation} dispatch={dispatch} />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      // Switch to Create Account tab
      const signupTab = tree.root.findByProps({
        accessibilityLabel: 'Create Account Tab',
      });
      await act(async () => {
        signupTab.props.onPress();
      });

      const inputs = tree.root.findAllByType(RN.TextInput);
      expect(inputs.length).toBeGreaterThanOrEqual(5);

      await act(async () => {
        inputs[0].props.onChangeText('Arjun Kumar');
        inputs[1].props.onChangeText('arjun@svk.com');
        inputs[2].props.onChangeText('9876543210');
        inputs[3].props.onChangeText('Secret123');
        inputs[4].props.onChangeText('Secret123');
      });

      const submitBtn = tree.root.findByProps({
        accessibilityLabel: 'Create Account',
      });
      await act(async () => {
        await submitBtn.props.onPress();
      });

      expect(authService.register).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'arjun@svk.com',
          userType: 'Customer',
        }),
      );
      expect(await getStoredAuthToken()).toBe('svk_reg_token_9988776655443322');
      expect(dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ type: LOGIN_SUCCESS }),
      );
      expect(navigation.replace).toHaveBeenCalledWith('Home');

      const texts = tree.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        );
      const combined = texts.join(' ');
      expect(combined).not.toContain('GENERATED ACCESS TOKEN');
      expect(combined).not.toContain('Show Server Response');
      expect(combined).not.toContain('svk_reg_token_9988776655443322');
    } finally {
      if (tree) {
        await act(async () => {
          tree.unmount();
        });
      }
    }
  }, 15000);

  test('OTP verify stores tokens securely, hides token/debug content, and navigates directly to Home', async () => {
    jest.spyOn(authService, 'checkCustomerEmail').mockResolvedValue({
      foundEndpoint: true,
      registered: true,
      exists: true,
      userType: 'Customer',
      message: 'Registered Customer',
      user: {
        id: 44,
        name: 'Ananya',
        email: 'ananya@svk.com',
        userType: 'Customer',
      },
      accessToken: null,
      refreshToken: null,
      expiresIn: null,
      status: 200,
      rawData: { registered: true },
    });

    jest.spyOn(authService, 'sendOtp').mockResolvedValueOnce({
      status: 200,
      data: { success: true, message: 'OTP sent' },
    } as any);

    jest.spyOn(authService, 'verifyOtp').mockResolvedValueOnce({
      status: 200,
      data: {
        success: true,
        token: 'svk_otp_secret_token_77665544',
        refreshToken: 'svk_otp_refresh_1122',
        user: {
          id: 44,
          name: 'Ananya',
          email: 'ananya@svk.com',
          userType: 'Customer',
        },
      },
    } as any);

    const navigation = {
      navigate: jest.fn(),
      replace: jest.fn(),
      canGoBack: () => false,
    };
    const dispatch = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await act(async () => {
        tree = ReactTestRenderer.create(
          <ThemeProvider>
            <Login navigation={navigation} dispatch={dispatch} />
          </ThemeProvider>,
        );
        await Promise.resolve();
      });

      const emailInput = tree.root.findByProps({
        placeholder: 'alex.morgan@domain.com',
      });
      await act(async () => {
        emailInput.props.onChangeText('ananya@svk.com');
      });

      const sendOtpBtn = tree.root.findByProps({
        accessibilityLabel: 'Send Verification Code',
      });
      await act(async () => {
        await sendOtpBtn.props.onPress();
      });

      expect(authService.sendOtp).toHaveBeenCalledWith(
        'ananya@svk.com',
        'Customer',
      );

      const otpInputs = tree.root
        .findAllByType(RN.TextInput)
        .filter(
          inp =>
            inp.props.maxLength === 1 ||
            inp.props.keyboardType === 'number-pad',
        );
      expect(otpInputs.length).toBe(6);

      const digits = ['1', '2', '3', '4', '5', '6'];
      for (let i = 0; i < digits.length; i++) {
        await act(async () => {
          const currentInputs = tree.root
            .findAllByType(RN.TextInput)
            .filter(
              inp =>
                inp.props.maxLength === 1 ||
                inp.props.keyboardType === 'number-pad',
            );
          currentInputs[i].props.onChangeText(digits[i]);
        });
      }

      if ((authService.verifyOtp as jest.Mock).mock.calls.length === 0) {
        const verifyBtn = tree.root.findByProps({
          accessibilityLabel: 'Verify & Continue',
        });
        await act(async () => {
          await verifyBtn.props.onPress();
        });
      }

      expect(authService.verifyOtp).toHaveBeenCalledWith(
        'ananya@svk.com',
        '123456',
        'Customer',
      );
      expect(await getStoredAuthToken()).toBe('svk_otp_secret_token_77665544');
      expect(navigation.replace).toHaveBeenCalledWith('Home');

      const texts = tree.root
        .findAllByType(RN.Text)
        .map(n =>
          Array.isArray(n.props.children)
            ? n.props.children.join('')
            : String(n.props.children ?? ''),
        );
      const combined = texts.join(' ');
      expect(combined).not.toContain(
        'OTP Verified & Customer Tokens Generated',
      );
      expect(combined).not.toContain('GENERATED ACCESS TOKEN');
      expect(combined).not.toContain('Continue to SVK E-COM');
    } finally {
      await act(async () => {
        tree?.unmount();
      });
    }
  }, 15000);

  test('axios interceptor preserves Customer session on 401/token errors but auto-logs out Employee', async () => {
    const alertSpy = jest
      .spyOn(RN.Alert, 'alert')
      .mockImplementation(jest.fn());
    const handlers: any[] = (axios.interceptors.response as any).handlers || [];
    const latestHandler = handlers[handlers.length - 1];
    expect(latestHandler).toBeTruthy();

    // 1. Customer active: 401 response MUST NOT trigger logout or Session expired alert
    await persistCustomerSession({
      user: {
        id: 12,
        name: 'Kavi',
        email: 'kavi@svk.com',
        userType: 'Customer',
      },
      accessToken: 'customer-persistent-token',
    });

    const tokenMsgResponse = await latestHandler.fulfilled({
      config: { url: '/api/cart' },
      data: { message: 'Invalid token' },
    });
    expect(tokenMsgResponse?.data?.message).toBe('Invalid token');
    expect(await getStoredAuthToken()).toBe('customer-persistent-token');
    expect(alertSpy).not.toHaveBeenCalled();

    await expect(
      latestHandler.rejected({
        config: { url: '/api/wishlist' },
        response: { status: 401 },
      }),
    ).rejects.toBeDefined();
    expect(await getStoredAuthToken()).toBe('customer-persistent-token');
    expect(alertSpy).not.toHaveBeenCalled();

    // 2. Non-customer (Employee): 401 response DOES clear session and trigger Session expired alert
    await persistCustomerSession({
      user: {
        id: 99,
        name: 'Staff',
        email: 'staff@svk.com',
        userType: 'Employee',
      },
      accessToken: 'employee-temp-token',
    });
    await expect(
      latestHandler.rejected({
        config: { url: '/api/orders' },
        response: { status: 401 },
      }),
    ).rejects.toBeDefined();
    expect(await getStoredAuthToken()).toBeNull();
    expect(alertSpy).toHaveBeenCalledWith(
      'Session expired',
      expect.any(String),
      expect.any(Array),
    );
  });
});
