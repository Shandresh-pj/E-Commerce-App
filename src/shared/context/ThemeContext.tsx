/**
 * Theme Context for dark / light mode management.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme, Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getThemeColors, AppColors } from '../../constants/theme';
import {
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
  ThemeColors,
} from '../../design-system/tokens/colors';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeContextType {
  isDark: boolean;
  isThemeReady: boolean;
  colors: AppColors;
  tokens: ThemeColors;
  themeMode: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const STORAGE_KEY = '@app_theme_mode';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isThemeReady, setIsThemeReady] = useState(false);

  const isDark =
    themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');

  const colors = useMemo(() => getThemeColors(isDark), [isDark]);
  const tokens = useMemo(
    () => (isDark ? DARK_THEME_COLORS : LIGHT_THEME_COLORS),
    [isDark],
  );

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(stored => {
        if (!mounted) return;
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setThemeModeState(stored as ThemeMode);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsThemeReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  const value = useMemo(
    () => ({
      isDark,
      isThemeReady,
      colors,
      tokens,
      themeMode,
      toggleTheme,
      setTheme,
    }),
    [isDark, isThemeReady, colors, tokens, themeMode, toggleTheme, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    const systemScheme = Appearance.getColorScheme();
    const isDark = systemScheme === 'dark';
    return {
      isDark,
      isThemeReady: true,
      colors: getThemeColors(isDark),
      tokens: isDark ? DARK_THEME_COLORS : LIGHT_THEME_COLORS,
      themeMode: 'system',
      toggleTheme: () => {},
      setTheme: () => {},
    };
  }
  return ctx;
};
