import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../../shared/context/ThemeContext';
import { useResponsive } from '../../hooks/useResponsive';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { BRAND_COLORS } from '../../design-system/tokens/colors';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

interface HeaderIconButtonProps {
  onPress: () => void;
  badge?: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const HeaderIconButton = ({
  onPress,
  badge,
  children,
  style,
  accessibilityLabel,
}: HeaderIconButtonProps) => {
  const { colors, tokens } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedTouchable
      style={[animatedStyle]}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.92, { damping: 14, stiffness: 260 });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { damping: 14, stiffness: 200 });
      }}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <LinearGradient
        colors={tokens.gradients.cardGlass}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          s.iconBtn,
          {
            borderColor: tokens.surface.glassBorder,
          },
          style,
        ]}
      >
        {children}
        {badge !== undefined && badge > 0 && (
          <View
            style={[
              s.badge,
              {
                backgroundColor: colors.accent,
                borderColor: tokens.brand.onPrimary,
              },
            ]}
          >
            <Text style={[s.badgeText, { color: tokens.brand.onGold }]}>
              {badge > 99 ? '99+' : badge}
            </Text>
          </View>
        )}
      </LinearGradient>
    </AnimatedTouchable>
  );
};

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  leftIcon?: 'back' | 'menu';
  onLeftPress?: () => void;
  right?: React.ReactNode;
  respectSafeTop?: boolean;
  showLeft?: boolean;
}

export const AppHeader = ({
  title,
  subtitle,
  leftIcon = 'back',
  onLeftPress,
  right,
  respectSafeTop = true,
  showLeft = true,
}: AppHeaderProps) => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { colors, isDark, tokens } = useTheme();
  const { fs, contentPadding } = useResponsive();

  const handleLeft = () => {
    if (onLeftPress) return onLeftPress();
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation.navigate?.('HomeTab');
    }
  };

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent={true}
      />
      <View
        style={[
          s.headerWrapper,
          {
            marginTop: respectSafeTop ? Math.max(insets.top + 6, 12) : 8,
            marginHorizontal: contentPadding,
            borderColor: tokens.surface.glassBorder,
          },
        ]}
      >
        <LinearGradient
          colors={tokens.gradients.cardGlass}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.header}
        >
          <View style={s.left}>
            {showLeft && (
              <HeaderIconButton
                onPress={handleLeft}
                accessibilityLabel={leftIcon === 'menu' ? 'Open menu' : 'Go back'}
              >
                <SvkIcon
                  name={leftIcon === 'menu' ? 'menu' : 'back'}
                  size={19}
                  color={colors.textPrimary}
                />
              </HeaderIconButton>
            )}
            <View style={{ flex: 1, marginLeft: showLeft ? 12 : 2 }}>
              <Text
                style={[
                  s.title,
                  { color: colors.textPrimary, fontSize: fs(17) },
                ]}
                numberOfLines={1}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    s.subtitle,
                    { color: colors.textSecondary, fontSize: fs(11.5) },
                  ]}
                  numberOfLines={1}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>
          {right ? <View style={s.right}>{right}</View> : null}
        </LinearGradient>
      </View>
    </>
  );
};

const s = StyleSheet.create({
  headerWrapper: {
    borderRadius: 22,
    marginBottom: 6,
    overflow: 'hidden',
    borderWidth: 1.2,
    elevation: 8,
    shadowColor: BRAND_COLORS.primaryDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  left: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  title: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontWeight: '500',
    marginTop: 1,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: { color: '#050816', fontSize: 9, fontWeight: '800' },
});

export default AppHeader;
