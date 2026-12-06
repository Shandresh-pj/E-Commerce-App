import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { SvkLoader } from './SvkLoader';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useTheme } from '../../hooks/useTheme';
import { RADIUS } from '../tokens/radius';
import { TYPOGRAPHY } from '../tokens/typography';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'gold' | 'rose' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = true,
  style,
  textStyle,
}) => {
  const { tokens } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const getVariantStyles = () => {
    switch (variant) {
      case 'gold':
        return {
          bg: tokens.brand.gold,
          text: tokens.brand.onGold,
          border: 'transparent',
        };
      case 'rose':
        return {
          bg: tokens.brand.rose,
          text: tokens.brand.onPrimary,
          border: 'transparent',
        };
      case 'outline':
        return {
          bg: 'transparent',
          text: tokens.content.primary,
          border: tokens.border.strong,
        };
      case 'ghost':
        return {
          bg: 'transparent',
          text: tokens.content.brand,
          border: 'transparent',
        };
      case 'danger':
        return {
          bg: tokens.semantic.error,
          text: tokens.brand.onPrimary,
          border: 'transparent',
        };
      case 'primary':
      default:
        return {
          bg: tokens.brand.primary,
          text: tokens.brand.onPrimary,
          border: 'transparent',
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          paddingVertical: 9,
          paddingHorizontal: 14,
          typography: TYPOGRAPHY.label,
        };
      case 'lg':
        return {
          paddingVertical: 15,
          paddingHorizontal: 24,
          typography: TYPOGRAPHY.headingS,
        };
      case 'md':
      default:
        return {
          paddingVertical: 12,
          paddingHorizontal: 20,
          typography: TYPOGRAPHY.title,
        };
    }
  };

  const variantStyle = getVariantStyles();
  const sizeStyle = getSizeStyles();

  return (
    <Animated.View
      style={[animStyle, fullWidth ? { width: '100%' } : undefined]}
    >
      <Pressable
        onPress={onPress}
        disabled={disabled || loading}
        onPressIn={() => {
          scale.value = withSpring(0.97, { damping: 16, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 14, stiffness: 220 });
        }}
        style={[
          styles.base,
          {
            backgroundColor: variantStyle.bg,
            borderColor: variantStyle.border,
            borderWidth: variant === 'outline' ? 1.5 : 0,
            paddingVertical: sizeStyle.paddingVertical,
            paddingHorizontal: sizeStyle.paddingHorizontal,
            borderRadius: RADIUS.lg,
            width: fullWidth ? '100%' : 'auto',
            opacity: disabled ? 0.5 : 1,
          },
          style,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || loading }}
      >
        {loading ? (
          <SvkLoader variant="inline" size="sm" color={variantStyle.text} />
        ) : (
          <>
            {leftIcon}
            <Text
              style={[
                sizeStyle.typography,
                {
                  color: variantStyle.text,
                  fontWeight: '700',
                  textAlign: 'center',
                },
                leftIcon ? { marginLeft: 8 } : undefined,
                rightIcon ? { marginRight: 8 } : undefined,
                textStyle,
              ]}
            >
              {title}
            </Text>
            {rightIcon}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
