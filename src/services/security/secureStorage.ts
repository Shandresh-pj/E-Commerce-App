import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@svk_auth_token';
const REFRESH_TOKEN_KEY = '@svk_refresh_token';
const USER_KEY = '@svk_user_session';

export const SecureStorageService = {
  async saveAuthToken(token: string): Promise<void> {
    if (!token || typeof token !== 'string') return;
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token.trim());
    } catch {
      if (__DEV__) {
        console.warn('Failed to store auth token');
      }
    }
  },

  async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async saveRefreshToken(refreshToken: string): Promise<void> {
    if (!refreshToken || typeof refreshToken !== 'string') return;
    try {
      await AsyncStorage.setItem(REFRESH_TOKEN_KEY, refreshToken.trim());
    } catch {
      if (__DEV__) {
        console.warn('Failed to store refresh token');
      }
    }
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async clearSession(): Promise<void> {
    try {
      await Promise.all([
        AsyncStorage.removeItem(TOKEN_KEY),
        AsyncStorage.removeItem(REFRESH_TOKEN_KEY),
        AsyncStorage.removeItem(USER_KEY),
      ]);
    } catch {
      if (__DEV__) {
        console.warn('Failed to clear secure session');
      }
    }
  },
};
