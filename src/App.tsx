import React, { useMemo } from 'react';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from '@react-navigation/native';
import 'react-native-gesture-handler';
import StackNavigator from './navigation/StackNavigator';
import { Provider } from 'react-redux';
import store from './shared/redux/store';
import Toast from 'react-native-root-toast';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { navigationRef } from './navigation/RootNavigation';
import useInAppUpdate from './shared/services/useInAppUpdate';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ThemeProvider, useTheme } from './shared/context/ThemeContext';
import { PaymentSuccessProvider } from './shared/context/PaymentSuccessContext';
import PaymentSuccessModalView from './view/elements/PaymentSuccessModal';

type ErrorBoundaryState = {
  hasError: boolean;
};

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: unknown) {
    // Error caught by root boundary; user can recover via Retry
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={ebStyles.container}>
          <View style={ebStyles.card}>
            <Text style={ebStyles.title}>Something went wrong</Text>
            <Text style={ebStyles.subtitle}>
              An unexpected display issue occurred. Tap below to restore SVK
              E-COM.
            </Text>
            <TouchableOpacity
              style={ebStyles.button}
              activeOpacity={0.85}
              onPress={this.handleRetry}
              accessibilityRole="button"
              accessibilityLabel="Reload application"
            >
              <Text style={ebStyles.buttonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

/** Inner shell — consumes ThemeContext after it is mounted */
function AppShell() {
  const { colors, isDark, tokens } = useTheme();

  const navTheme = useMemo(
    () => ({
      ...(isDark ? DarkTheme : DefaultTheme),
      dark: isDark,
      colors: {
        ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
        primary: tokens.brand.primary,
        background: tokens.surface.base,
        card: tokens.surface.card,
        text: tokens.content.primary,
        border: tokens.border.default,
        notification: tokens.brand.gold,
      },
    }),
    [isDark, tokens],
  );

  return (
    <>
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor="transparent"
        translucent={true}
      />
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <NavigationContainer ref={navigationRef} theme={navTheme}>
          <Toast />
          <StackNavigator />
        </NavigationContainer>
        <PaymentSuccessModalView />
      </SafeAreaView>
    </>
  );
}

export default function App() {
  useInAppUpdate();

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <AppErrorBoundary>
          <Provider store={store}>
            <ThemeProvider>
              <PaymentSuccessProvider>
                <AppShell />
              </PaymentSuccessProvider>
            </ThemeProvider>
          </Provider>
        </AppErrorBoundary>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const ebStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#071636',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#0E204D',
    borderWidth: 1,
    borderColor: 'rgba(147, 197, 253, 0.28)',
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#CBD5E1',
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#2563EB',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
