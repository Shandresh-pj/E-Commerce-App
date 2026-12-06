import {
  Platform,
  PermissionsAndroid,
  NativeModules,
  Linking,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import DeviceInfo from 'react-native-device-info';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocationCoords {
  latitude: number;
  longitude: number;
}

export interface ResolvedPlaceInfo {
  placeName: string;
  line1: string;
  city: string;
  fullAddress: string;
}

const RAW_COORD_STRING_RE =
  /^\s*(?:GPS\s*\(\s*)?-?\d{1,3}\.\d+\s*,\s*-?\d{1,3}\.\d+\s*\)?\s*$/i;

export const stripCoordinateText = (value?: string | null): string | null => {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (
    !trimmed ||
    trimmed === 'Location Enabled' ||
    trimmed === 'Location Disabled' ||
    trimmed === 'Live GPS Active' ||
    RAW_COORD_STRING_RE.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
};

export const reverseGeocodePlaceName = async (
  latitude: number,
  longitude: number,
): Promise<ResolvedPlaceInfo> => {
  const fallback: ResolvedPlaceInfo = {
    placeName: 'Current Delivery Area',
    line1: 'Current Area',
    city: 'Current Delivery Area',
    fullAddress: 'Current Delivery Area',
  };

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    (latitude === 0 && longitude === 0) ||
    typeof fetch !== 'function'
  ) {
    return fallback;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), 3500);
    }

    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
        latitude,
      )}&lon=${encodeURIComponent(longitude)}&zoom=18&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'FutureBelieveECommerceApp/1.0',
          'Accept-Language': 'en',
        },
        signal: controller?.signal,
      } as RequestInit,
    );

    if (!res?.ok) return fallback;
    const data: any = await res.json();
    const addr = data?.address || {};
    const area =
      addr.neighbourhood ||
      addr.suburb ||
      addr.residential ||
      addr.road ||
      addr.city_district ||
      addr.village ||
      '';
    const city =
      addr.city ||
      addr.town ||
      addr.village ||
      addr.state_district ||
      addr.county ||
      '';

    const cleanArea = stripCoordinateText(area);
    const cleanCity = stripCoordinateText(city);
    const firstDisplay = stripCoordinateText(
      typeof data?.display_name === 'string'
        ? data.display_name.split(',')[0]
        : '',
    );

    if (cleanArea && cleanCity && cleanArea !== cleanCity) {
      const combined = `${cleanArea}, ${cleanCity}`;
      return {
        placeName: combined,
        line1: cleanArea,
        city: cleanCity,
        fullAddress: combined,
      };
    }

    const resolvedName = cleanArea || cleanCity || firstDisplay;
    if (resolvedName) {
      return {
        placeName: resolvedName,
        line1: resolvedName,
        city: cleanCity || resolvedName,
        fullAddress: resolvedName,
      };
    }
    return fallback;
  } catch {
    return fallback;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};

export type LocationChoice = 'unset' | 'allowed' | 'denied';

export interface LocationAndPushStatus {
  locationPermissionGranted: boolean;
  gpsEnabled: boolean;
  pushEnabled: boolean;
  readyForHome: boolean;
}

const PUSH_ENABLED_KEY = '@svk_push_notifications_enabled';
const LOCATION_PUSH_READY_KEY = '@svk_location_push_ready';
const LOCATION_CHOICE_KEY = '@svk_location_choice';

export const getLocationChoice = async (): Promise<LocationChoice> => {
  try {
    const val = await AsyncStorage.getItem(LOCATION_CHOICE_KEY);
    if (val === 'allowed' || val === 'denied') return val;
    return 'unset';
  } catch {
    return 'unset';
  }
};

export const setLocationChoice = async (
  choice: LocationChoice,
): Promise<void> => {
  try {
    await AsyncStorage.setItem(LOCATION_CHOICE_KEY, choice);
  } catch {}
};

// Ensure RN Geolocation config
try {
  Geolocation.setRNConfiguration({
    skipPermissionRequests: false,
    authorizationLevel: 'whenInUse',
    locationProvider: 'auto',
  });
} catch {
  // Geolocation configuration fallback
}

/**
 * 1. Request Android/iOS location permissions (Fine & Coarse)
 */
export const requestLocationPermission = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'android') {
      const fineGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
      const coarseGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      );

      if (fineGranted || coarseGranted) {
        return true;
      }

      const status = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      ]);

      const fg = status[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
      const cg = status[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];

      return (
        fg === PermissionsAndroid.RESULTS.GRANTED ||
        cg === PermissionsAndroid.RESULTS.GRANTED
      );
    } else if (Platform.OS === 'ios') {
      if (typeof Geolocation.requestAuthorization === 'function') {
        Geolocation.requestAuthorization();
      }
      return true;
    }
    return true;
  } catch {
    return false;
  }
};

/**
 * 2. Ensure device GPS / Location settings are turned on
 */
export const ensureLocationEnabled = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'android') {
      const isEnabled = await DeviceInfo.isLocationEnabled();
      if (!isEnabled) {
        const { LocationEnabler } = NativeModules;
        if (
          LocationEnabler &&
          typeof LocationEnabler.showLocationSettings === 'function'
        ) {
          try {
            await LocationEnabler.showLocationSettings();
            return await DeviceInfo.isLocationEnabled();
          } catch {
            return false;
          }
        }
        return false;
      }
      return true;
    }
    return await DeviceInfo.isLocationEnabled();
  } catch {
    return false;
  }
};

export const openLocationDeviceSettings = async (): Promise<void> => {
  try {
    if (Platform.OS === 'android' && typeof Linking.sendIntent === 'function') {
      await Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
      return;
    }
  } catch {}
  try {
    await Linking.openSettings();
  } catch {}
};

/**
 * Request Push Notification permission (Android 13+ POST_NOTIFICATIONS or stored notification opt-in)
 */
export const requestPushNotificationPermission = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'android') {
      const apiLevel =
        typeof Platform.Version === 'number'
          ? Platform.Version
          : Number(Platform.Version) || 0;
      const postNotifPerm =
        (PermissionsAndroid.PERMISSIONS as any)?.POST_NOTIFICATIONS ||
        'android.permission.POST_NOTIFICATIONS';

      if (apiLevel >= 33 && postNotifPerm) {
        const alreadyGranted = await PermissionsAndroid.check(
          postNotifPerm as any,
        );
        if (alreadyGranted) {
          await AsyncStorage.setItem(PUSH_ENABLED_KEY, 'true');
          return true;
        }
        const res = await PermissionsAndroid.request(postNotifPerm as any);
        const granted = res === PermissionsAndroid.RESULTS.GRANTED;
        if (granted) {
          await AsyncStorage.setItem(PUSH_ENABLED_KEY, 'true');
        }
        return granted;
      }
    }

    await AsyncStorage.setItem(PUSH_ENABLED_KEY, 'true');
    return true;
  } catch {
    return false;
  }
};

export const checkPushNotificationStatus = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'android') {
      const apiLevel =
        typeof Platform.Version === 'number'
          ? Platform.Version
          : Number(Platform.Version) || 0;
      const postNotifPerm =
        (PermissionsAndroid.PERMISSIONS as any)?.POST_NOTIFICATIONS ||
        'android.permission.POST_NOTIFICATIONS';
      if (apiLevel >= 33 && postNotifPerm) {
        const runtimeGranted = await PermissionsAndroid.check(
          postNotifPerm as any,
        );
        if (runtimeGranted) {
          await AsyncStorage.setItem(PUSH_ENABLED_KEY, 'true');
          return true;
        }
        return false;
      }
    }
    const stored = await AsyncStorage.getItem(PUSH_ENABLED_KEY);
    return stored === 'true';
  } catch {
    return false;
  }
};

/**
 * Evaluate full readiness for entering Home (Location Permission + Device Location ON + Push Enabled)
 */
export const checkLocationAndPushStatus =
  async (): Promise<LocationAndPushStatus> => {
    let locationPermissionGranted = false;
    let gpsEnabled = false;
    let pushEnabled = false;

    try {
      if (Platform.OS === 'android') {
        const fine = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        const coarse = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        );
        locationPermissionGranted = Boolean(fine || coarse);
      } else {
        locationPermissionGranted =
          (await AsyncStorage.getItem(LOCATION_PUSH_READY_KEY)) === 'true';
      }
    } catch {
      locationPermissionGranted = false;
    }

    try {
      gpsEnabled = Boolean(await DeviceInfo.isLocationEnabled());
    } catch {
      gpsEnabled = false;
    }

    pushEnabled = await checkPushNotificationStatus();

    const readyForHome = locationPermissionGranted && gpsEnabled && pushEnabled;
    if (readyForHome) {
      AsyncStorage.setItem(LOCATION_PUSH_READY_KEY, 'true').catch(() => {});
    }

    return {
      locationPermissionGranted,
      gpsEnabled,
      pushEnabled,
      readyForHome,
    };
  };

/**
 * 3. Retrieve accurate GPS coordinates with low-accuracy fallback
 */
export const fetchGpsPosition = (): Promise<LocationCoords> => {
  return new Promise((resolve, reject) => {
    let resolved = false;

    const timeoutTimer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error('GPS request timed out'));
      }
    }, 12000);

    Geolocation.getCurrentPosition(
      position => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeoutTimer);
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        }
      },
      highAccError => {
        if (__DEV__) {
          console.warn(
            'High accuracy location failed, attempting low accuracy...',
            highAccError,
          );
        }
        Geolocation.getCurrentPosition(
          fallbackPos => {
            if (!resolved) {
              resolved = true;
              clearTimeout(timeoutTimer);
              resolve({
                latitude: fallbackPos.coords.latitude,
                longitude: fallbackPos.coords.longitude,
              });
            }
          },
          lowAccError => {
            if (!resolved) {
              resolved = true;
              clearTimeout(timeoutTimer);
              reject(lowAccError);
            }
          },
          {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 30000,
          },
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 7000,
        maximumAge: 5000,
      },
    );
  });
};

/**
 * Unified Home entry activator: ensures Location permission, GPS enabled, and Push notifications
 */
export const requestRequiredLocationAndPush = async (): Promise<{
  status: LocationAndPushStatus;
  coords?: LocationCoords;
  error?: string;
}> => {
  const locPerm = await requestLocationPermission();
  const gpsOn = locPerm ? await ensureLocationEnabled() : false;
  const pushOn = await requestPushNotificationPermission();

  const status: LocationAndPushStatus = {
    locationPermissionGranted: locPerm,
    gpsEnabled: gpsOn,
    pushEnabled: pushOn,
    readyForHome: locPerm && gpsOn && pushOn,
  };

  if (!locPerm) {
    return {
      status,
      error: 'Location permission is required before entering SVK Home.',
    };
  }
  if (!gpsOn) {
    return {
      status,
      error: 'Please turn on device Location / GPS services to continue.',
    };
  }
  if (!pushOn) {
    return {
      status,
      error:
        'Push notification permission is required for live delivery alerts.',
    };
  }

  await AsyncStorage.setItem(LOCATION_PUSH_READY_KEY, 'true').catch(() => {});

  let coords: LocationCoords | undefined;
  try {
    coords = await fetchGpsPosition();
    const resolved = await reverseGeocodePlaceName(
      coords.latitude,
      coords.longitude,
    );
    await AsyncStorage.setItem(
      '@selected_delivery_address',
      JSON.stringify({
        isCurrentLocation: true,
        line1: resolved.line1,
        city: resolved.city,
        fullAddress: resolved.fullAddress,
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
    ).catch(() => {});
  } catch {}

  return { status, coords };
};

export const enableLocationAccess = async (): Promise<{
  enabled: boolean;
  permissionGranted: boolean;
  gpsEnabled: boolean;
  pushEnabled: boolean;
  coords?: LocationCoords;
  error?: string;
}> => {
  const permissionGranted = await requestLocationPermission();
  const gpsEnabled = permissionGranted ? await ensureLocationEnabled() : false;
  const pushEnabled = await requestPushNotificationPermission();

  if (!permissionGranted) {
    return {
      enabled: false,
      permissionGranted: false,
      gpsEnabled: false,
      pushEnabled,
      error:
        'Location permission was denied. Enable it in device Settings to use live location.',
    };
  }

  if (!gpsEnabled) {
    return {
      enabled: false,
      permissionGranted: true,
      gpsEnabled: false,
      pushEnabled,
      error:
        'Please turn ON device GPS / Location services to enable location.',
    };
  }

  await setLocationChoice('allowed');
  if (pushEnabled) {
    await AsyncStorage.setItem(LOCATION_PUSH_READY_KEY, 'true').catch(() => {});
  }

  let coords: LocationCoords | undefined;
  try {
    coords = await fetchGpsPosition();
    const resolved = await reverseGeocodePlaceName(
      coords.latitude,
      coords.longitude,
    );
    await AsyncStorage.setItem(
      '@selected_delivery_address',
      JSON.stringify({
        isCurrentLocation: true,
        locationDisabled: false,
        line1: resolved.line1,
        city: resolved.city,
        fullAddress: resolved.fullAddress,
        latitude: coords.latitude,
        longitude: coords.longitude,
      }),
    ).catch(() => {});
  } catch {
    await AsyncStorage.setItem(
      '@selected_delivery_address',
      JSON.stringify({
        isCurrentLocation: true,
        locationDisabled: false,
        line1: 'Current Area',
        city: 'Current Delivery Area',
        fullAddress: 'Current Delivery Area',
      }),
    ).catch(() => {});
  }

  return {
    enabled: true,
    permissionGranted: true,
    gpsEnabled: true,
    pushEnabled,
    coords,
  };
};

export const disableLocationAccess = async (): Promise<{
  enabled: false;
  deniedByUser: true;
}> => {
  await setLocationChoice('denied');
  await AsyncStorage.removeItem(LOCATION_PUSH_READY_KEY).catch(() => {});
  await AsyncStorage.setItem(
    '@selected_delivery_address',
    JSON.stringify({
      isCurrentLocation: false,
      locationDisabled: true,
      city: 'Location Disabled',
      fullAddress: 'Location Disabled',
    }),
  ).catch(() => {});

  return {
    enabled: false,
    deniedByUser: true,
  };
};

/**
 * Combined all-in-one location acquirer:
 * 1. Requests permission
 * 2. Prompts to enable GPS if turned off
 * 3. Fetches live GPS coordinates
 */
export const getLiveCurrentLocation = async (): Promise<{
  success: boolean;
  coords?: LocationCoords;
  permissionDenied?: boolean;
  gpsDisabled?: boolean;
  error?: string;
}> => {
  const hasPermission = await requestLocationPermission();
  if (!hasPermission) {
    return {
      success: false,
      permissionDenied: true,
      error: 'Location permission was denied by user',
    };
  }

  const gpsActive = await ensureLocationEnabled();
  if (!gpsActive) {
    return {
      success: false,
      gpsDisabled: true,
      error: 'Device GPS location services are turned off',
    };
  }

  try {
    const coords = await fetchGpsPosition();
    return {
      success: true,
      coords,
    };
  } catch (err: any) {
    return {
      success: false,
      gpsDisabled: true,
      error: err?.message || 'Unable to retrieve GPS coordinates',
    };
  }
};
