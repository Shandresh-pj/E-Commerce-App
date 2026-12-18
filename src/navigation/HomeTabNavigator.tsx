import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useIsFocused } from '@react-navigation/native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { TabBarProvider, useTabBar } from '../shared/context/TabBarContext';
import PremiumTabBar from './PremiumTabBar';
import {
  fetchUserRolePermissions,
  getCachedPermissions,
  hasAuthenticatedSession,
  hasMenuPermission,
  PermissionEntry,
  subscribePermissionUpdates,
} from '../shared/utils/permissionHelper';
import { getAsyncData } from '../shared/utils/storage';
import Toast from 'react-native-root-toast';

import homeContainer from '../view/screens/home';
import CategoryScreen from '../view/screens/Categories/CategoryScreen';
import myordersContainer from '../view/screens/Myorders';
import CartContainer from '../view/screens/Cart';
import ProfileContainer from '../view/screens/Account';

const Tab = createBottomTabNavigator();

const TabSlideTransitionWrapper: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const isFocused = useIsFocused();
  const hasMountedRef = React.useRef(false);
  const progress = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      progress.value = isFocused ? 1 : 0;
      return;
    }
    let active = true;
    if (isFocused) {
      AccessibilityInfo.isReduceMotionEnabled()
        .then(reduced => {
          if (!active) return;
          if (reduced) {
            progress.value = 1;
            return;
          }
          progress.value = 0;
          progress.value = withTiming(1, {
            duration: 240,
            easing: Easing.out(Easing.cubic),
          });
        })
        .catch(() => {
          if (active) progress.value = 1;
        });
    } else {
      progress.value = 0;
    }
    return () => {
      active = false;
    };
  }, [isFocused, progress]);

  const animStyle = useAnimatedStyle(() => ({
    flex: 1,
    opacity: 0.72 + progress.value * 0.28,
    transform: [
      { translateX: (1 - progress.value) * 16 },
      { scale: 0.99 + progress.value * 0.01 },
    ],
  }));

  return <Reanimated.View style={animStyle}>{children}</Reanimated.View>;
};

const withTabSlide = <P extends object>(Component: React.ComponentType<P>) => {
  const WrappedTabScreen: React.FC<P> = props => (
    <TabSlideTransitionWrapper>
      <Component {...props} />
    </TabSlideTransitionWrapper>
  );
  return WrappedTabScreen;
};

const AnimatedHomeTab = withTabSlide(homeContainer);
const AnimatedCategoriesTab = withTabSlide(CategoryScreen);
const AnimatedOrdersTab = withTabSlide(myordersContainer);
const AnimatedCartTab = withTabSlide(CartContainer);
const AnimatedAccountTab = withTabSlide(ProfileContainer);

const AnimatedTabBarWrapper = (props: any) => {
  const { translateY } = useTabBar();

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        elevation: 100,
        transform: [{ translateY }],
      }}
    >
      <PremiumTabBar {...props} />
    </Animated.View>
  );
};

const renderAnimatedTabBar = (props: any) => (
  <AnimatedTabBarWrapper {...props} />
);

const HomeBottomTabNavigatorContent = () => {
  const [permissions, setPermissions] = useState<PermissionEntry[]>(() =>
    getCachedPermissions(),
  );

  useEffect(() => {
    let mounted = true;
    const unsub = subscribePermissionUpdates(nextPerms => {
      if (mounted) setPermissions(Array.isArray(nextPerms) ? nextPerms : []);
    });
    Promise.all([getAsyncData('authToken'), getAsyncData('role_permissions')])
      .then(([tok, cached]) => {
        if (!mounted) return;
        if (Array.isArray(cached) && cached.length > 0) {
          setPermissions(cached);
        }
        if (tok) {
          fetchUserRolePermissions()
            .then(live => {
              if (mounted && Array.isArray(live)) setPermissions(live);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const canCategories = hasMenuPermission(permissions, 'Categories', 'READ');
  const canOrders = hasMenuPermission(permissions, 'Orders', 'READ');
  const canCart = hasMenuPermission(permissions, 'Cart', 'READ');

  const createAuthTabListener =
    (tabLabel: string) =>
    ({ navigation, route }: any) => ({
      tabPress: async (e: any) => {
        const loggedIn = await hasAuthenticatedSession();
        if (!loggedIn) {
          e.preventDefault();
          Toast.show(`Please sign in to access ${tabLabel}.`, {
            duration: Toast.durations.SHORT,
          });
          navigation.navigate('Login', {
            redirectTo: 'Home',
            redirectTab: route.name,
          });
        }
      },
    });

  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      tabBar={renderAnimatedTabBar}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={AnimatedHomeTab}
        options={{ tabBarLabel: 'Home' }}
      />

      {canCategories && (
        <Tab.Screen
          name="ProductList"
          component={AnimatedCategoriesTab}
          options={{ tabBarLabel: 'Category' }}
          listeners={createAuthTabListener('Categories')}
        />
      )}

      {canOrders && (
        <Tab.Screen
          name="MyOrders"
          component={AnimatedOrdersTab}
          options={{ tabBarLabel: 'Orders' }}
          listeners={createAuthTabListener('Orders')}
        />
      )}

      {canCart && (
        <Tab.Screen
          name="Cart"
          component={AnimatedCartTab}
          options={{ tabBarLabel: 'Cart' }}
          listeners={createAuthTabListener('Cart')}
        />
      )}

      <Tab.Screen
        name="AccountTab"
        component={AnimatedAccountTab}
        options={{ tabBarLabel: 'Account' }}
        listeners={createAuthTabListener('Profile')}
      />
    </Tab.Navigator>
  );
};

const HomeBottomTabNavigator = () => (
  <TabBarProvider>
    <HomeBottomTabNavigatorContent />
  </TabBarProvider>
);

export default HomeBottomTabNavigator;
