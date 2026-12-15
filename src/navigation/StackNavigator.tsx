import React, { useEffect, useMemo, useState } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { LOGIN_SUCCESS } from '../shared/redux/constants/types';
import { connect } from 'react-redux';
import {
  Animated as RNAnimated,
  Easing as RNEasing,
  StatusBar,
  View,
  StyleSheet,
  Text,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAsyncData } from '../shared/utils/storage';
import { StackCardStyleInterpolator } from '@react-navigation/stack';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import splashContainer from '../view/screens/splash';
import OnboardingScreen from '../view/screens/onboarding/OnboardingScreen';
import loginContainer from '../view/screens/login';
import LocationPermissionContainer from '../view/screens/LocationPermission';
import ProfileContainer from '../view/screens/Account';
import HomeBottomTabNavigator from './HomeTabNavigator';
import myordersContainer from '../view/screens/Myorders';
import ViewOrderScreen from '../view/screens/Myorders/Vieworders';
import EditProfileScreen from '../view/screens/Account/EditProfile';
import WishListContainer from '../view/screens/WishList';
import CartContainer from '../view/screens/Cart';
import PlaceOrderScreen from '../view/screens/PlaceOrder/PlaceOrder';
import ContactUsContainer from '../view/screens/ContactUs';
import AddressScreen from '../view/screens/Address/AddressScreen';
import CategoryScreen from '../view/screens/Categories/CategoryScreen';
import SearchScreen from '../view/screens/Search/SearchScreen';
import OrderTrackingScreen from '../view/screens/OrderTracking/OrderTracking';
import PaymentMethodsScreen from '../view/screens/Payment/PaymentMethods';
import CouponsScreen from '../view/screens/Coupons/Coupons';
import NotificationsScreen from '../view/screens/Notifications/Notifications';
import LanguageScreen from '../view/screens/Language/Language';
import MapViewScreen from '../view/screens/Map';
import WalletScreen from '../view/screens/Wallet/WalletScreen';
import LegalScreen from '../view/screens/Legal/LegalScreen';
import SetPasswordScreen from '../view/screens/Password/SetPasswordScreen';
import ChangePasswordScreen from '../view/screens/Password/ChangePasswordScreen';
import AppLogo from '../view/elements/AppLogo';
import { MovingBackground } from '../view/elements/MovingBackground';
import { useTheme } from '../shared/context/ThemeContext';
import { SvkLoader } from '../design-system/components/SvkLoader';
import {
  fetchAllProducts,
  fetchCategories,
} from '../shared/services/main-service';

const Stack = createStackNavigator();

const SplashLoader = () => {
  const { isDark, tokens } = useTheme();
  const pulseScale = useSharedValue(0.95);
  const pulseOpacity = useSharedValue(0.45);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.95, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.85, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.35, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      true,
    );
  }, [pulseOpacity, pulseScale]);

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  return (
    <MovingBackground style={loadingStyles.container}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent={true}
      />
      <View style={loadingStyles.centerBox}>
        <Animated.View
          style={[
            loadingStyles.haloRing,
            {
              borderColor: tokens.border.gold,
              backgroundColor: tokens.brand.primarySoft,
            },
            haloStyle,
          ]}
        />
        <AppLogo size="lg" showText={true} theme="auto" animated={true} />
        <Text
          style={[loadingStyles.tagline, { color: tokens.content.secondary }]}
        >
          Curated Luxury, Effortlessly Yours
        </Text>
        <SvkLoader
          variant="section"
          size="md"
          label="Curating your store..."
          style={{ marginTop: 12 }}
        />
      </View>
    </MovingBackground>
  );
};

const silkTransitionSpec = {
  animation: 'timing' as const,
  config: {
    duration: 380,
    easing: RNEasing.bezier(0.22, 1, 0.36, 1),
  },
};

const luxuryParallaxInterpolator: StackCardStyleInterpolator = ({
  current,
  next,
  layouts: { screen },
}) => {
  const translateFocused = current.progress.interpolate({
    inputRange: [0, 1],
    outputRange: [screen.width, 0],
    extrapolate: 'clamp',
  });
  const translateUnfocused = next
    ? next.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, screen.width * -0.24],
        extrapolate: 'clamp',
      })
    : 0;
  const scaleUnfocused = next
    ? next.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0.96],
        extrapolate: 'clamp',
      })
    : 1;
  const overlayOpacity = current.progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.16],
    extrapolate: 'clamp',
  });
  return {
    cardStyle: {
      transform: [
        {
          translateX: RNAnimated.add(translateFocused, translateUnfocused),
        },
        { scale: scaleUnfocused },
      ],
    },
    overlayStyle: { opacity: overlayOpacity },
  };
};

const silkFadeScaleInterpolator: StackCardStyleInterpolator = ({
  current,
}) => ({
  cardStyle: {
    opacity: current.progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        scale: current.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.95, 1],
          extrapolate: 'clamp',
        }),
      },
      {
        translateY: current.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [18, 0],
          extrapolate: 'clamp',
        }),
      },
    ],
  },
});

const modalSlideRiseInterpolator: StackCardStyleInterpolator = ({
  current,
  layouts: { screen },
}) => ({
  cardStyle: {
    opacity: current.progress.interpolate({
      inputRange: [0, 0.25, 1],
      outputRange: [0, 0.92, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        translateY: current.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [screen.height * 0.22, 0],
          extrapolate: 'clamp',
        }),
      },
      {
        scale: current.progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0.97, 1],
          extrapolate: 'clamp',
        }),
      },
    ],
  },
  overlayStyle: {
    opacity: current.progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 0.28],
      extrapolate: 'clamp',
    }),
  },
});

const MainStackNavigator = (props: any) => {
  const { dispatch } = props;
  const { tokens } = useTheme();
  const [initialRouteName, setInitialRouteName] = useState('Splash');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    let bootTimer: ReturnType<typeof setTimeout> | null = null;

    const getInitialRouteName = async () => {
      try {
        let parsedUser = await getAsyncData('user');
        if (
          !parsedUser ||
          (typeof parsedUser === 'object' &&
            Object.keys(parsedUser).length === 0)
        ) {
          const rawUser = await AsyncStorage.getItem('user');
          if (rawUser) {
            try {
              parsedUser = JSON.parse(rawUser);
            } catch {}
          }
        }

        const hasUser =
          parsedUser &&
          typeof parsedUser === 'object' &&
          Object.keys(parsedUser).length > 0;

        if (!isMounted) return;

        if (hasUser) {
          setInitialRouteName('Home');
          dispatch({
            type: LOGIN_SUCCESS,
            payload: { user: parsedUser, noRedirect: true },
          });
          // Pre-warm catalog & categories during splash delay so cold starts render immediately
          if ((globalThis as any)?.process?.env?.NODE_ENV !== 'test') {
            fetchAllProducts(1, 50).catch(() => {});
            fetchCategories().catch(() => {});
          }
        } else {
          setInitialRouteName('Splash');
        }
      } catch {
        if (isMounted) setInitialRouteName('Splash');
      } finally {
        bootTimer = setTimeout(() => {
          if (isMounted) setIsLoading(false);
        }, 950);
      }
    };
    getInitialRouteName();

    return () => {
      isMounted = false;
      if (bootTimer) clearTimeout(bootTimer);
    };
  }, [dispatch]);

  const baseBackground = tokens.surface.base;
  const defaultScreenOptions = useMemo(
    () => ({
      headerShown: false,
      gestureEnabled: true,
      cardOverlayEnabled: true,
      cardStyle: { backgroundColor: baseBackground },
      transitionSpec: {
        open: silkTransitionSpec,
        close: silkTransitionSpec,
      },
      cardStyleInterpolator: luxuryParallaxInterpolator,
    }),
    [baseBackground],
  );

  if (isLoading) {
    return <SplashLoader />;
  }

  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={defaultScreenOptions}
    >
      <Stack.Screen
        name="Splash"
        component={splashContainer}
        options={{
          cardStyleInterpolator: silkFadeScaleInterpolator,
        }}
      />
      <Stack.Screen
        name="Onboarding"
        component={OnboardingScreen}
        options={{
          cardStyleInterpolator: silkFadeScaleInterpolator,
        }}
      />
      <Stack.Screen
        name="Login"
        component={loginContainer}
        options={{
          cardStyleInterpolator: silkFadeScaleInterpolator,
        }}
      />
      <Stack.Screen
        name="LocationPermission"
        component={LocationPermissionContainer}
      />
      <Stack.Screen
        name="Home"
        component={HomeBottomTabNavigator}
        options={{
          cardStyleInterpolator: silkFadeScaleInterpolator,
        }}
      />
      <Stack.Screen name="Profile" component={ProfileContainer} />
      <Stack.Screen name="MyOrders" component={myordersContainer} />
      <Stack.Screen name="ViewOrder" component={ViewOrderScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="WishList" component={WishListContainer} />
      <Stack.Screen name="Cart" component={CartContainer} />
      <Stack.Screen
        name="Wallet"
        component={WalletScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
      <Stack.Screen
        name="PlaceOrder"
        component={PlaceOrderScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
      <Stack.Screen name="ContactUs" component={ContactUsContainer} />
      <Stack.Screen
        name="Addresses"
        component={AddressScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
      <Stack.Screen name="Categories" component={CategoryScreen} />
      <Stack.Screen
        name="OrderTracking"
        component={OrderTrackingScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
      <Stack.Screen name="PaymentMethods" component={PaymentMethodsScreen} />
      <Stack.Screen name="Coupons" component={CouponsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Language" component={LanguageScreen} />
      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
      <Stack.Screen name="MapView" component={MapViewScreen} />
      <Stack.Screen name="Legal" component={LegalScreen} />
      <Stack.Screen
        name="SetPassword"
        component={SetPasswordScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
      <Stack.Screen
        name="ChangePassword"
        component={ChangePasswordScreen}
        options={{ cardStyleInterpolator: modalSlideRiseInterpolator }}
      />
    </Stack.Navigator>
  );
};

const mapStateToProps = (state: any) => {
  const { isLoggedIn } = state.auth;
  const { user } = state?.auth;
  const { messages, otherData } = state;
  return {
    isLoggedIn,
    messages,
    otherData,
    user,
  };
};

const mapDispatchToProps = (dispatch: any) => ({
  dispatch,
});
export default connect(mapStateToProps, mapDispatchToProps)(MainStackNavigator);

const loadingStyles = StyleSheet.create({
  container: { flex: 1 },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  haloRing: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    borderWidth: 1,
  },
  tagline: {
    fontSize: 12.5,
    fontWeight: '600',
    letterSpacing: 0.6,
    marginTop: 14,
  },
});

export const UnAuthrizedStack = () => {
  return (
    <Stack.Navigator
      initialRouteName={'Splash'}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="Splash" component={splashContainer} />
      <Stack.Screen name="Login" component={loginContainer} />
    </Stack.Navigator>
  );
};
