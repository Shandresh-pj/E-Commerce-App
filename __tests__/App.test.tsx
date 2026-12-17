/**
 * @format
 */

import fs from 'fs';
import path from 'path';
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(() => Promise.resolve(null)),
  setItem: jest.fn(() => Promise.resolve()),
  removeItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: ({ children }: any) => children,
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

jest.mock('react-native-root-toast', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const Toast = () => ReactLib.createElement(View, null);
  (Toast as any).show = jest.fn();
  (Toast as any).durations = { SHORT: 1500 };
  return { __esModule: true, default: Toast };
});

jest.mock('sp-react-native-in-app-updates', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    checkNeedsUpdate: jest.fn(() => Promise.resolve({ shouldUpdate: false })),
    startUpdate: jest.fn(),
  })),
  IAUUpdateKind: { IMMEDIATE: 1 },
}));

jest.mock('@react-navigation/native', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    NavigationContainer: ({ children }: any) =>
      ReactLib.createElement(View, null, children),
    DefaultTheme: { colors: {} },
    DarkTheme: { colors: {} },
    createNavigationContainerRef: () => ({
      isReady: () => false,
      navigate: jest.fn(),
      reset: jest.fn(),
    }),
  };
});

jest.mock('react-redux', () => ({
  Provider: ({ children }: any) => children,
  connect: () => (Comp: any) => Comp,
}));

jest.mock('../src/shared/redux/store', () => ({}));

jest.mock('react-native-reanimated', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: {
      View: ({ children, ...props }: any) =>
        ReactLib.createElement(View, props, children),
      createAnimatedComponent: (c: any) => c,
    },
    useSharedValue: (v: any) => ({ value: v }),
    useAnimatedStyle: (fn: () => any) => {
      try {
        return fn();
      } catch {
        return {};
      }
    },
    withTiming: (v: any) => v,
    withSpring: (v: any) => v,
    withRepeat: (v: any) => v,
    withSequence: (...v: any[]) => v[0],
    withDelay: (_d: number, v: any) => v,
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

jest.mock('../src/navigation/StackNavigator', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return () => ReactLib.createElement(View, { testID: 'mock-stack' });
});

import App, { AppErrorBoundary } from '../src/App';

test('renders root SVK App shell correctly', async () => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  expect(tree.toJSON()).toBeTruthy();
  await ReactTestRenderer.act(async () => {
    tree.unmount();
  });
});

test('AppErrorBoundary catches render errors and recovers on Try Again', async () => {
  const { Text } = require('react-native');
  let shouldThrow = true;
  const FlakyChild = () => {
    if (shouldThrow) {
      throw new Error('Synthetic render failure');
    }
    return React.createElement(Text, { testID: 'recovered-ok' }, 'Recovered');
  };

  const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  let tree!: ReactTestRenderer.ReactTestRenderer;
  try {
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <AppErrorBoundary>
          <FlakyChild />
        </AppErrorBoundary>,
      );
    });

    const fallbackText = tree.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' ');
    expect(fallbackText).toContain('Something went wrong');
    expect(fallbackText).toContain('Try Again');

    shouldThrow = false;
    const retryBtn = tree.root.findByProps({
      accessibilityLabel: 'Reload application',
    });
    await ReactTestRenderer.act(async () => {
      retryBtn.props.onPress();
    });

    const recovered = tree.root.findByProps({ testID: 'recovered-ok' });
    expect(recovered.props.children).toBe('Recovered');
  } finally {
    errSpy.mockRestore();
    if (tree) {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  }
}, 15000);

test('app.json registered component name matches Android MainActivity and iOS AppDelegate', () => {
  const rootDir = path.resolve(__dirname, '..');
  const appJson = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'app.json'), 'utf8'),
  );
  const mainActivity = fs.readFileSync(
    path.join(
      rootDir,
      'android/app/src/main/java/com/futurebelieve/MainActivity.kt',
    ),
    'utf8',
  );
  const appDelegate = fs.readFileSync(
    path.join(rootDir, 'ios/FutureBelieve/AppDelegate.swift'),
    'utf8',
  );

  const androidMatch = mainActivity.match(
    /getMainComponentName\(\)\s*:\s*String\s*=\s*"([^"]+)"/,
  );
  const iosMatch = appDelegate.match(/withModuleName:\s*"([^"]+)"/);

  expect(appJson.name).toBe('SVKMART');
  expect(androidMatch?.[1]).toBe(appJson.name);
  expect(iosMatch?.[1]).toBe(appJson.name);
});
