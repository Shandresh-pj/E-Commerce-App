import AsyncStorage from '@react-native-async-storage/async-storage';

export const setAsyncData = async (key: string, value: any) => {
  try {
    await AsyncStorage.setItem(
      '@' + key,
      typeof value === 'string' ? value : JSON.stringify(value),
    );
  } catch {
    if (__DEV__) {
      console.warn(`Storage write failed for key: ${key}`);
    }
  }
};

export const getAsyncData = async (key: string) => {
  try {
    const jsonValue = await AsyncStorage.getItem('@' + key);
    if (jsonValue == null) return {};
    try {
      return JSON.parse(jsonValue);
    } catch {
      return jsonValue;
    }
  } catch {
    if (__DEV__) {
      console.warn(`Storage read failed for key: ${key}`);
    }
    return null;
  }
};

export const removeAsyncDataKey = async (key: string) => {
  try {
    await AsyncStorage.removeItem('@' + key);
  } catch {
    if (__DEV__) {
      console.warn(`Storage remove failed for key: ${key}`);
    }
  }
};
