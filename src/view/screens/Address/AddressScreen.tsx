import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import {
  createAddress,
  deleteAddressById,
  fetchAddresses,
  fetchMyProfile,
  getCachedAddresses,
  setDefaultAddress,
  updateAddressById,
} from '../../../shared/services/main-service';
import { MapView } from '../../elements/MapView';
import { getAsyncData, setAsyncData } from '../../../shared/utils/storage';
import { authorizeClientFlow } from '../../../shared/utils/permissionHelper';
import { getLiveCurrentLocation } from '../../../shared/utils/locationService';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { ThemeTogglePill } from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';

const getAddressTheme = (
  tokens: ReturnType<typeof useTheme>['tokens'],
  isDark: boolean,
) => {
  const accent = isDark ? tokens.brand.gold : tokens.brand.primary;
  const accentText = isDark ? '#0B1222' : '#FFFFFF';
  return {
    accent,
    accentText,
    accentSoft: isDark
      ? 'rgba(232, 196, 118, 0.14)'
      : 'rgba(30, 64, 175, 0.08)',
    accentSoftStrong: isDark
      ? 'rgba(232, 196, 118, 0.24)'
      : 'rgba(30, 64, 175, 0.14)',
    accentBorder: isDark
      ? 'rgba(232, 196, 118, 0.35)'
      : 'rgba(30, 64, 175, 0.24)',
    floatingBg: isDark ? 'rgba(13, 21, 38, 0.92)' : 'rgba(255, 255, 255, 0.95)',
    sheetBg: isDark ? 'rgba(11, 20, 36, 0.98)' : 'rgba(255, 255, 255, 0.98)',
    summaryBg: isDark ? 'rgba(20, 34, 61, 0.92)' : tokens.brand.primarySoft,
    cardBg: tokens.surface.card,
    cardActiveBg: isDark ? tokens.surface.elevated : tokens.brand.primarySoft,
    inputBg: tokens.surface.secondary,
    inputFocusBg: tokens.surface.elevated,
    iconBg: tokens.surface.elevated,
    overlayBg: isDark ? 'rgba(5, 10, 20, 0.74)' : 'rgba(15, 23, 42, 0.45)',
    border: tokens.border.default,
    borderSubtle: tokens.border.subtle,
    textPrimary: tokens.content.primary,
    textSecondary: tokens.content.secondary,
    textMuted: tokens.content.tertiary,
    dangerBg: tokens.semantic.errorSoft,
    danger: tokens.semantic.error,
  };
};

type AddressType = 'Home' | 'Work' | 'Other';

interface Address {
  id: string;
  label: AddressType;
  name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  receiverType: 'myself' | 'other';
  latitude?: number;
  longitude?: number;
}

interface FormState {
  label: AddressType;
  name: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  receiverType: 'myself' | 'other';
  latitude?: number;
  longitude?: number;
}

const emptyForm = (): FormState => ({
  label: 'Home',
  name: '',
  phone: '',
  line1: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
  receiverType: 'myself',
  latitude: undefined,
  longitude: undefined,
});

const ADDRESS_TYPES: AddressType[] = ['Home', 'Work', 'Other'];

/* -------------------------------------------------------------------------- */
/*                       SAPPHIRE GLASS FIELD COMPONENT                       */
/* -------------------------------------------------------------------------- */
const GlassField = ({
  label,
  value,
  onChange,
  placeholder,
  keyboardType,
  maxLength,
  autoComplete,
  textContentType,
}: any) => {
  const { tokens, isDark } = useTheme();
  const t = getAddressTheme(tokens, isDark);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={f.fieldWrap}>
      <Text style={[f.fieldLabel, { color: t.textMuted }]}>{label}</Text>
      <View
        style={[
          f.inputContainer,
          {
            backgroundColor: isFocused ? t.inputFocusBg : t.inputBg,
            borderColor: isFocused ? t.accent : t.border,
          },
        ]}
      >
        <TextInput
          style={[f.input, { color: t.textPrimary }]}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder ?? label}
          placeholderTextColor={t.textMuted}
          keyboardType={keyboardType ?? 'default'}
          maxLength={maxLength}
          autoComplete={autoComplete}
          textContentType={textContentType}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
      </View>
    </View>
  );
};

/* -------------------------------------------------------------------------- */
/*                       SAVED ADDRESS CARD COMPONENT                         */
/* -------------------------------------------------------------------------- */
const SavedAddressCard = ({
  address,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  onSetDefault,
}: {
  address: Address;
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault?: () => void;
}) => {
  const { tokens, isDark } = useTheme();
  const t = getAddressTheme(tokens, isDark);
  const fullAddress = [address.line1, address.city, address.pincode]
    .filter(Boolean)
    .join(', ');

  return (
    <TouchableOpacity
      style={[
        s.savedCard,
        {
          backgroundColor: isSelected ? t.cardActiveBg : t.cardBg,
          borderColor: isSelected ? t.accent : t.border,
          shadowColor: isSelected ? t.accent : '#000',
        },
      ]}
      onPress={onSelect}
      activeOpacity={0.85}
    >
      <View
        style={[
          s.savedIconBox,
          { backgroundColor: t.accentSoft, borderColor: t.accentBorder },
        ]}
      >
        {address.label === 'Home' ? (
          <SvkIcon name="home" color={t.accent} size={20} />
        ) : address.label === 'Work' ? (
          <SvkIcon name="briefcase" color={t.accent} size={20} />
        ) : (
          <SvkIcon name="mapPin" color={t.accent} size={20} />
        )}
      </View>

      <View style={s.savedInfo}>
        <View style={s.savedHeaderRow}>
          <Text style={[s.savedLabel, { color: t.textPrimary }]}>
            {address.label}
            {address.name ? ` (${address.name})` : ''}
          </Text>
          {address.isDefault && (
            <View style={[s.selectedBadge, { backgroundColor: '#10B981' }]}>
              <Text style={[s.selectedBadgeText, { color: '#FFFFFF' }]}>
                Default
              </Text>
            </View>
          )}
          {isSelected && (
            <View style={[s.selectedBadge, { backgroundColor: t.accent }]}>
              <Text style={[s.selectedBadgeText, { color: t.accentText }]}>
                ✓ Selected
              </Text>
            </View>
          )}
        </View>
        <Text
          style={[s.savedAddress, { color: t.textSecondary }]}
          numberOfLines={2}
        >
          {fullAddress}
        </Text>
        {address.phone ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              marginTop: 4,
            }}
          >
            <SvkIcon name="phone" color={t.accent} size={12} />
            <Text style={[s.savedPhoneText, { color: t.accent, marginTop: 0 }]}>
              {address.phone}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={s.actionCol}>
        {isSelected ? (
          <SvkIcon name="checkCircle" color={t.accent} size={20} />
        ) : (
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              borderWidth: 2,
              borderColor: t.textMuted,
            }}
          />
        )}
        {!address.isDefault && onSetDefault && (
          <TouchableOpacity
            style={[
              s.miniActionBtn,
              {
                backgroundColor: t.accentSoft,
                borderColor: t.accentBorder,
                width: undefined,
                paddingHorizontal: 8,
              },
            ]}
            onPress={e => {
              e.stopPropagation?.();
              onSetDefault();
            }}
            accessibilityRole="button"
            accessibilityLabel={`Set Default ${address.label}`}
            activeOpacity={0.75}
          >
            <Text style={{ fontSize: 10, fontWeight: '700', color: t.accent }}>
              Default
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            s.miniActionBtn,
            { backgroundColor: t.iconBg, borderColor: t.accentBorder },
          ]}
          onPress={e => {
            e.stopPropagation?.();
            onEdit();
          }}
          activeOpacity={0.75}
        >
          <SvkIcon name="edit" color={t.accent} size={14} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            s.miniActionBtn,
            { backgroundColor: t.iconBg, borderColor: t.dangerBg },
          ]}
          onPress={e => {
            e.stopPropagation?.();
            onDelete();
          }}
          activeOpacity={0.75}
        >
          <SvkIcon name="trash" color={t.danger} size={14} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

/* -------------------------------------------------------------------------- */
/*                               MAIN COMPONENT                               */
/* -------------------------------------------------------------------------- */
const AddressScreen = () => {
  const navigation = useNavigation<any>();
  const { tokens, isDark } = useTheme();
  const { width, height, isSmallPhone, isTablet, formMaxWidth } =
    useResponsive();
  const insets = useSafeAreaInsets();
  const t = getAddressTheme(tokens, isDark);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [_loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const modalVisibleRef = useRef(false);
  useEffect(() => {
    modalVisibleRef.current = modalVisible;
  }, [modalVisible]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);

  // Selection mode: 'current' (GPS/pin on map) or 'saved' (saved address id)
  const [selectedType, setSelectedType] = useState<'current' | 'saved'>(
    'current',
  );
  const [selectedSavedId, setSelectedSavedId] = useState<string | null>(null);

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [receiverType, setReceiverType] = useState<'myself' | 'other'>(
    'myself',
  );

  const watchIdRef = useRef<number | null>(null);
  const [coords, setCoords] = useState({ latitude: 0, longitude: 0 });
  const [mapCenter, setMapCenter] = useState({ latitude: 0, longitude: 0 });

  // GPS states
  const [isLocatingUser, setIsLocatingUser] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [gpsError, setGpsError] = useState(false);

  // Map animation states
  const [isMapMoving, setIsMapMoving] = useState(false);
  const pinTranslateY = useRef(new Animated.Value(-18)).current;

  // Reverse geocoding states
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodedAddress, setGeocodedAddress] = useState<string>('');
  const [geocodedDetails, setGeocodedDetails] = useState<any>(null);
  const geocodeTimeoutRef = useRef<any>(null);

  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchModalVisible, setSearchModalVisible] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

  const slideAnim = useRef(new Animated.Value(800)).current;

  const saveCachedLocation = async (lat: number, lng: number) => {
    try {
      await setAsyncData('last_location_coords', {
        latitude: lat,
        longitude: lng,
      } as any);
    } catch {
      if (__DEV__) {
        console.warn('Failed to save cached location');
      }
    }
  };

  const loadCachedLocation = useCallback(async () => {
    try {
      const cached = await getAsyncData('last_location_coords');
      if (cached && cached.latitude && cached.longitude) {
        setCoords({ latitude: cached.latitude, longitude: cached.longitude });
        setMapCenter({
          latitude: cached.latitude,
          longitude: cached.longitude,
        });
        return { latitude: cached.latitude, longitude: cached.longitude };
      }
    } catch {
      if (__DEV__) {
        console.warn('Error reading cached location');
      }
    }
    // Fallback: Bangalore default coords
    const fallback = { latitude: 12.9716, longitude: 77.5946 };
    setCoords(fallback);
    setMapCenter(fallback);
    return fallback;
  }, []);

  // Reverse geocoding with robust fallbacks
  const reverseGeocode = async (lat: number, lng: number) => {
    if (!lat || !lng || (lat === 0 && lng === 0)) return;
    setIsGeocoding(true);
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const controller =
        typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (controller) {
        timeoutId = setTimeout(() => controller.abort(), 5500);
      }
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
          lat,
        )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'FutureBelieveECommerceApp/1.0',
            'Accept-Language': 'en',
          },
          signal: controller?.signal,
        } as RequestInit,
      );
      const data = response?.ok ? await response.json() : null;
      if (data && (data.address || data.display_name)) {
        const a = data.address || {};
        const houseNumber = a.house_number || a.building_number || '';
        const street =
          a.road ||
          a.street ||
          a.neighbourhood ||
          a.quarter ||
          a.suburb ||
          a.residential ||
          a.amenity ||
          a.commercial ||
          a.building ||
          '';
        const line1 =
          houseNumber && street
            ? `${houseNumber}, ${street}`
            : street ||
              (data.display_name
                ? data.display_name.split(',')[0]
                : 'Current Location');
        const city =
          a.city ||
          a.town ||
          a.village ||
          a.city_district ||
          a.state_district ||
          a.county ||
          a.municipality ||
          'City';
        const state = a.state || '';
        const pincode = a.postcode || '';
        const displayName = data.display_name || `${line1}, ${city}`;

        setGeocodedAddress(displayName);
        setGeocodedDetails({
          line1,
          city,
          state,
          pincode,
          displayName,
        });
        return;
      }

      // Secondary geocode provider fallback when Nominatim returns empty/throttled
      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
          lat,
        )}&longitude=${encodeURIComponent(lng)}&localityLanguage=en`,
      );
      if (bdcRes?.ok) {
        const bdc = await bdcRes.json();
        const line1 = bdc?.locality || 'Current Location';
        const city = bdc?.city || bdc?.principalSubdivision || 'City';
        const state = bdc?.principalSubdivision || '';
        const pincode = bdc?.postcode || '';
        const displayName = [line1, city, state].filter(Boolean).join(', ');
        setGeocodedAddress(displayName || 'Selected Map Location');
        setGeocodedDetails({
          line1,
          city,
          state,
          pincode,
          displayName: displayName || 'Selected Map Location',
        });
      } else {
        setGeocodedAddress('Selected Map Location');
        setGeocodedDetails({
          line1: 'Selected Map Location',
          city: 'City',
          state: '',
          pincode: '',
          displayName: 'Selected Map Location',
        });
      }
    } catch {
      if (__DEV__) {
        console.warn('Geocoding error');
      }
      setGeocodedAddress('Location pinpointed');
      setGeocodedDetails(
        (prev: any) =>
          prev || {
            line1: 'Current Location',
            city: 'City',
            state: '',
            pincode: '',
            displayName: 'Current Location',
          },
      );
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setIsGeocoding(false);
    }
  };

  const debouncedReverseGeocode = (lat: number, lng: number) => {
    if (geocodeTimeoutRef.current) {
      clearTimeout(geocodeTimeoutRef.current);
    }
    setIsGeocoding(true);
    setGeocodedAddress('Locating...');
    geocodeTimeoutRef.current = setTimeout(() => {
      reverseGeocode(lat, lng);
    }, 600);
  };

  const debouncedReverseGeocodeRef = useRef(debouncedReverseGeocode);
  debouncedReverseGeocodeRef.current = debouncedReverseGeocode;

  // Request Location Permission, Enable GPS, and fetch coordinates
  const fetchCurrentLocation = useCallback(
    async (autoSelect = true) => {
      setIsLocatingUser(true);
      setPermissionDenied(false);
      setGpsError(false);

      try {
        const result = await getLiveCurrentLocation();

        if (result.permissionDenied) {
          setPermissionDenied(true);
          setIsLocatingUser(false);
          await loadCachedLocation();
          return;
        }

        if (!result.success || !result.coords) {
          setGpsError(true);
          setIsLocatingUser(false);
          await loadCachedLocation();
          return;
        }

        const { latitude, longitude } = result.coords;
        setCoords({ latitude, longitude });
        setMapCenter({ latitude, longitude });
        saveCachedLocation(latitude, longitude);
        setIsLocatingUser(false);
        setGpsError(false);
        setPermissionDenied(false);

        if (autoSelect) {
          setSelectedType('current');
        }
        reverseGeocode(latitude, longitude);

        // Watch GPS position in background
        if (watchIdRef.current !== null) {
          Geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        let bestWatchAcc = result.coords.accuracy ?? Infinity;
        const watchId = Geolocation.watchPosition(
          position => {
            const {
              latitude: wLat,
              longitude: wLng,
              accuracy: wAcc,
            } = position.coords;
            const numAcc = typeof wAcc === 'number' ? wAcc : Infinity;
            if (numAcc <= bestWatchAcc || numAcc <= 30) {
              bestWatchAcc = numAcc;
              setCoords({ latitude: wLat, longitude: wLng });
              setMapCenter({ latitude: wLat, longitude: wLng });
              saveCachedLocation(wLat, wLng);
              reverseGeocode(wLat, wLng);
            }
          },
          () => {
            if (__DEV__) {
              console.warn('AddressScreen watch geolocation error');
            }
          },
          {
            enableHighAccuracy: true,
            distanceFilter: 2,
            interval: 5000,
            fastestInterval: 2000,
          },
        );
        watchIdRef.current = watchId;
      } catch {
        if (__DEV__) {
          console.warn('Error starting location watch in AddressScreen');
        }
        setGpsError(true);
        setIsLocatingUser(false);
        await loadCachedLocation();
      }
    },
    [loadCachedLocation],
  );

  // Select Current Location button action
  const handleSelectCurrentLocation = () => {
    setSelectedType('current');
    fetchCurrentLocation(true);
  };

  // Initialize
  useEffect(() => {
    const init = async () => {
      const initial = await loadCachedLocation();
      if (initial && initial.latitude !== 0) {
        reverseGeocode(initial.latitude, initial.longitude);
      }
      fetchCurrentLocation(false);
    };
    init();

    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
      if (geocodeTimeoutRef.current) {
        clearTimeout(geocodeTimeoutRef.current);
      }
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [loadCachedLocation, fetchCurrentLocation]);

  // Pin bounce animations
  const handleRegionChangeStart = useCallback(() => {
    if (modalVisibleRef.current) return;
    setIsMapMoving(true);
    Animated.timing(pinTranslateY, {
      toValue: -32,
      duration: 150,
      useNativeDriver: true,
    }).start();
  }, [pinTranslateY]);

  const handleRegionChangeComplete = useCallback(
    (lat: number, lng: number) => {
      if (modalVisibleRef.current) return;
      setIsMapMoving(false);
      Animated.spring(pinTranslateY, {
        toValue: -18,
        friction: 4,
        tension: 40,
        useNativeDriver: true,
      }).start();

      setMapCenter({ latitude: lat, longitude: lng });
      debouncedReverseGeocodeRef.current(lat, lng);
    },
    [pinTranslateY],
  );

  // Search input handler
  const handleSearchInputChange = (text: string) => {
    setSearchQuery(text);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    if (text.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            text,
          )}&limit=6&addressdetails=1&countrycodes=in`,
          {
            headers: {
              'User-Agent': 'FutureBelieveECommerceApp/1.0',
            },
          },
        );
        const data = await response.json();
        setSearchResults(data || []);
      } catch {
        if (__DEV__) {
          console.warn('Location search error');
        }
      } finally {
        setIsSearching(false);
      }
    }, 600);
  };

  // Select search result
  const handleSelectSearchResult = (item: any) => {
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    setMapCenter({ latitude: lat, longitude: lon });
    setSelectedType('current');
    setSearchModalVisible(false);
    reverseGeocode(lat, lon);
  };

  // Open modal to save current pinned location as a permanent address
  const handleSaveCurrentMapLocation = () => {
    setEditingId(null);
    const currentLat = mapCenter.latitude || coords.latitude;
    const currentLng = mapCenter.longitude || coords.longitude;
    setForm({
      label: 'Home',
      name: profileName,
      phone: profilePhone,
      line1:
        geocodedDetails?.line1 ||
        (geocodedAddress ? geocodedAddress.split(',')[0] : 'Current Location'),
      city: geocodedDetails?.city || 'City',
      state: geocodedDetails?.state || '',
      pincode: geocodedDetails?.pincode || '',
      isDefault: addresses.length === 0,
      receiverType: 'myself',
      latitude: currentLat && currentLat !== 0 ? currentLat : undefined,
      longitude: currentLng && currentLng !== 0 ? currentLng : undefined,
    });
    setReceiverType('myself');

    setModalVisible(true);
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 60,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const loadAddresses = useCallback(async () => {
    const mapAddrList = (data: any[]): Address[] =>
      data.map(a => ({
        id: String(a.id),
        label: (a.label || 'Home') as AddressType,
        name: a.name || '',
        phone: a.phone || '',
        line1: a.line1 || '',
        city: a.city || '',
        state: a.state || 'N/A',
        pincode: a.pincode || '',
        isDefault: Boolean(a.isDefault ?? a.is_default),
        receiverType: (a.receiverType || a.receiver_type || 'myself') as
          | 'myself'
          | 'other',
        latitude:
          a.latitude !== undefined && a.latitude !== null
            ? Number(a.latitude)
            : undefined,
        longitude:
          a.longitude !== undefined && a.longitude !== null
            ? Number(a.longitude)
            : undefined,
      }));

    const access = await authorizeClientFlow('Addresses', 'READ', {
      requireAuth: false,
    });
    if (!access.allowed) {
      setLoading(false);
      return;
    }
    const cached = getCachedAddresses();
    if (cached.length > 0) {
      setAddresses(mapAddrList(cached));
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const data = await fetchAddresses();
      const mapped = mapAddrList(data);
      setAddresses(mapped);
      const defaultAddr = mapped.find(a => a.isDefault);
      if (defaultAddr) {
        setSelectedSavedId(prev => prev || defaultAddr.id);
      }
    } catch {
      if (__DEV__) {
        console.warn('Address fetch error');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProfile = useCallback(async () => {
    try {
      const prof = await fetchMyProfile();
      if (prof) {
        const name = prof.FirstName
          ? `${prof.FirstName}${prof.LastName ? ' ' + prof.LastName : ''}`
          : prof.name || '';
        setProfileName(name);
        setProfilePhone(
          prof.mobilenumber ||
            prof.MobileNumber ||
            prof.phone ||
            prof.Phone ||
            '',
        );
      }
    } catch {
      if (__DEV__) {
        console.warn('loadProfile error');
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAddresses();
      loadProfile();
    }, [loadAddresses, loadProfile]),
  );

  const openModal = (addr?: Address) => {
    if (addr) {
      setEditingId(addr.id);
      setForm({
        label: addr.label,
        name: addr.name,
        phone: addr.phone,
        line1: addr.line1,
        city: addr.city,
        state: addr.state,
        pincode: addr.pincode,
        isDefault: addr.isDefault,
        receiverType: addr.receiverType,
        latitude: addr.latitude,
        longitude: addr.longitude,
      });
      setReceiverType(addr.receiverType || 'myself');
    } else {
      setEditingId(null);
      const currentLat = mapCenter.latitude || coords.latitude;
      const currentLng = mapCenter.longitude || coords.longitude;
      setForm({
        ...emptyForm(),
        name: profileName,
        phone: profilePhone,
        line1: geocodedDetails?.line1 || '',
        city: geocodedDetails?.city || '',
        state: geocodedDetails?.state || '',
        pincode: geocodedDetails?.pincode || '',
        latitude: currentLat && currentLat !== 0 ? currentLat : undefined,
        longitude: currentLng && currentLng !== 0 ? currentLng : undefined,
      });
      setReceiverType('myself');
    }
    slideAnim.setValue(height);
    setModalVisible(true);
    Animated.spring(slideAnim, {
      toValue: 0,
      tension: 60,
      friction: 11,
      useNativeDriver: true,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(slideAnim, {
      toValue: height,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setModalVisible(false);
      setForm(emptyForm());
      setEditingId(null);
    });
  };

  const handleReceiverTypeChange = (type: 'myself' | 'other') => {
    setReceiverType(type);
    setForm(prev => ({
      ...prev,
      receiverType: type,
      name: type === 'myself' ? profileName : '',
      phone: type === 'myself' ? profilePhone : '',
    }));
  };

  const handleInputChange = useCallback((key: keyof FormState, val: any) => {
    setForm(prev => ({ ...prev, [key]: val }));
  }, []);

  const handleSave = async () => {
    const access = await authorizeClientFlow(
      'Addresses',
      editingId ? 'UPDATE' : 'CREATE',
      { requireAuth: false },
    );
    if (!access.allowed) {
      Alert.alert(
        'Access Restricted',
        access.reason || 'Address updates are not permitted for your role.',
      );
      return;
    }
    if (!form.line1.trim() || !form.city.trim() || !form.pincode.trim()) {
      Alert.alert(
        'Required Fields',
        'Please fill in Address Line 1, City, and Pincode.',
      );
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        label: form.label,
        name: form.name,
        phone: form.phone,
        line1: form.line1,
        city: form.city,
        state: form.state || 'N/A',
        pincode: form.pincode,
        isDefault: form.isDefault,
        receiver_type: receiverType,
        latitude:
          form.latitude !== undefined && form.latitude !== null
            ? Number(form.latitude)
            : undefined,
        longitude:
          form.longitude !== undefined && form.longitude !== null
            ? Number(form.longitude)
            : undefined,
      };

      if (editingId) {
        const res = await updateAddressById(editingId, payload);
        if (!res.success) {
          Alert.alert('Error', res.message || 'Failed to update address');
          return;
        }
      } else {
        const res = await createAddress(payload);
        if (!res.success) {
          Alert.alert('Error', res.message || 'Failed to save address');
          return;
        }
        const newId = res?.data?.id;
        if (newId) {
          setSelectedSavedId(String(newId));
          setSelectedType('saved');
        }
      }
      await loadAddresses();
      closeModal();
    } catch (e: any) {
      if (__DEV__) {
        console.warn('Save address error');
      }
      Alert.alert(
        'Error',
        e?.response?.data?.message || 'Failed to save address',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    const access = await authorizeClientFlow('Addresses', 'UPDATE', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Alert.alert(
        'Access Restricted',
        access.reason || 'Address updates are restricted.',
      );
      return;
    }
    const res = await setDefaultAddress(id);
    if (res.success) {
      setSelectedSavedId(id);
      setSelectedType('saved');
      await loadAddresses();
    } else {
      Alert.alert('Error', res.message || 'Could not update default address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const access = await authorizeClientFlow('Addresses', 'DELETE', {
      requireAuth: false,
    });
    if (!access.allowed) {
      Alert.alert(
        'Access Restricted',
        access.reason || 'Address deletion is restricted.',
      );
      return;
    }
    Alert.alert(
      'Delete Address',
      'Are you sure you want to remove this address?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAddressById(id);
              if (selectedSavedId === id) {
                setSelectedSavedId(null);
                setSelectedType('current');
              }
              loadAddresses();
            } catch {
              if (__DEV__) {
                console.warn('Delete address error');
              }
            }
          },
        },
      ],
    );
  };

  // Confirm selection and return
  const handleConfirm = async () => {
    try {
      if (selectedType === 'current') {
        const currentAddrPayload = {
          isCurrentLocation: true,
          label: 'Current Location',
          name: profileName || 'Current Location',
          phone: profilePhone || '',
          line1:
            geocodedDetails?.line1 ||
            (geocodedAddress
              ? geocodedAddress.split(',')[0]
              : 'Current Location'),
          city: geocodedDetails?.city || 'City',
          state: geocodedDetails?.state || '',
          pincode: geocodedDetails?.pincode || '',
          fullAddress: geocodedAddress || 'Current Location',
          latitude: mapCenter.latitude || coords.latitude,
          longitude: mapCenter.longitude || coords.longitude,
        };
        await setAsyncData('selected_delivery_address', currentAddrPayload);
        await setAsyncData('last_location_coords', {
          latitude: mapCenter.latitude || coords.latitude,
          longitude: mapCenter.longitude || coords.longitude,
        });
      } else {
        const chosen =
          addresses.find(a => a.id === selectedSavedId) || addresses[0];
        if (chosen) {
          if (!chosen.isDefault && chosen.id) {
            setDefaultAddress(chosen.id).catch(() => {});
          }
          await setAsyncData('selected_delivery_address', {
            ...chosen,
            isCurrentLocation: false,
            fullAddress: [chosen.line1, chosen.city, chosen.pincode]
              .filter(Boolean)
              .join(', '),
            latitude: chosen.latitude,
            longitude: chosen.longitude,
          });
          if (chosen.latitude && chosen.longitude) {
            await setAsyncData('last_location_coords', {
              latitude: Number(chosen.latitude),
              longitude: Number(chosen.longitude),
            });
          }
        }
      }
    } catch {
      if (__DEV__) {
        console.warn('Error saving selected delivery address');
      }
    }
    navigation.goBack();
  };

  const isCurrentSelected = selectedType === 'current';
  const activeSavedAddress =
    selectedType === 'saved'
      ? addresses.find(a => a.id === selectedSavedId)
      : null;

  const sheetMaxWidth = isTablet
    ? Math.min(width - 32, formMaxWidth)
    : undefined;

  return (
    <View style={[s.root, { backgroundColor: tokens.surface.base }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={tokens.surface.base}
        translucent={false}
      />

      {/* Map background */}
      <View style={[s.mapBg, { backgroundColor: tokens.surface.secondary }]}>
        {/* Leaflet Map */}
        <View style={StyleSheet.absoluteFill}>
          <MapView
            latitude={mapCenter.latitude}
            longitude={mapCenter.longitude}
            userLatitude={coords.latitude}
            userLongitude={coords.longitude}
            showRecenter={!modalVisible}
            recenterBottom={height * 0.52 + 16}
            showMapType={!modalVisible}
            mapTypeBottom={height * 0.52 + 66}
            onRegionChangeStart={
              modalVisible ? undefined : handleRegionChangeStart
            }
            onRegionChangeComplete={
              modalVisible ? undefined : handleRegionChangeComplete
            }
            onRecenter={() => fetchCurrentLocation(true)}
          />
        </View>

        {permissionDenied && (
          <View
            style={[
              s.errorBanner,
              {
                backgroundColor: t.dangerBg,
                borderColor: t.danger,
                top: insets.top + 64,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flex: 1,
                gap: 6,
              }}
            >
              <SvkIcon name="lock" color={t.danger} size={14} />
              <Text style={[s.errorBannerText, { color: t.textPrimary }]}>
                Location permission denied. Allow permission to auto-detect
                location.
              </Text>
            </View>
            <TouchableOpacity
              style={[s.errorBannerBtn, { backgroundColor: t.danger }]}
              onPress={() => fetchCurrentLocation(true)}
            >
              <Text style={s.errorBannerBtnText}>Grant</Text>
            </TouchableOpacity>
          </View>
        )}

        {gpsError && (
          <View
            style={[
              s.errorBanner,
              {
                backgroundColor: t.dangerBg,
                borderColor: t.danger,
                top: insets.top + 64,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flex: 1,
                gap: 6,
              }}
            >
              <SvkIcon name="alertCircle" color={t.danger} size={14} />
              <Text style={[s.errorBannerText, { color: t.textPrimary }]}>
                GPS signal unavailable. Pan map to select or check GPS.
              </Text>
            </View>
            <TouchableOpacity
              style={[s.errorBannerBtn, { backgroundColor: t.danger }]}
              onPress={() => fetchCurrentLocation(true)}
            >
              <Text style={s.errorBannerBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {isLocatingUser && (
          <View
            style={[
              s.mapLoader,
              {
                backgroundColor: isDark
                  ? 'rgba(7, 13, 25, 0.72)'
                  : 'rgba(247, 245, 240, 0.78)',
              },
            ]}
          >
            <SvkLoader
              variant="section"
              size="md"
              color={t.accent}
              label="Locating your position..."
            />
          </View>
        )}

        {/* Top Header */}
        <SafeAreaView edges={['top']} style={s.searchOverlay}>
          <TouchableOpacity
            style={[
              s.backBtn,
              {
                backgroundColor: t.floatingBg,
                borderColor: t.accentBorder,
              },
            ]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <SvkIcon name="back" color={t.textPrimary} size={18} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              s.searchBar,
              {
                backgroundColor: t.floatingBg,
                borderColor: t.accentBorder,
              },
            ]}
            onPress={() => setSearchModalVisible(true)}
            activeOpacity={0.8}
          >
            <SvkIcon name="search" color={t.accent} size={18} />
            <Text
              style={[s.searchPlaceholder, { color: t.textMuted }]}
              numberOfLines={1}
            >
              Search area, street, landmark...
            </Text>
          </TouchableOpacity>

          <ThemeTogglePill compact />
        </SafeAreaView>

        {/* Center marker overlay */}
        <Animated.View
          style={[
            s.pinContainer,
            { transform: [{ translateY: pinTranslateY }] },
          ]}
          pointerEvents="none"
        >
          <View
            style={[
              s.pinLabel,
              {
                backgroundColor: t.accent,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              },
            ]}
          >
            <SvkIcon name="navigationRider" color={t.accentText} size={11} />
            <Text style={[s.pinLabelText, { color: t.accentText }]}>
              Delivery Location
            </Text>
          </View>
          <SvkIcon name="mapPin" color={t.accent} size={32} />
        </Animated.View>
      </View>

      {/* Floating Bottom Sheet */}
      <View
        style={[
          s.bottomSheet,
          {
            backgroundColor: t.sheetBg,
            borderColor: tokens.surface.glassBorder,
            maxHeight: height * 0.54,
            width: sheetMaxWidth,
            alignSelf: sheetMaxWidth ? 'center' : undefined,
            paddingBottom: Math.max(12, insets.bottom),
          },
        ]}
      >
        <View style={[s.sheetHandle, { backgroundColor: t.accent }]} />

        <ScrollView
          contentContainerStyle={s.sheetScroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Quick GPS Action Bar */}
          <TouchableOpacity
            style={[
              s.gpsQuickBtn,
              {
                backgroundColor: t.accentSoft,
                borderColor: t.accentBorder,
              },
            ]}
            onPress={handleSelectCurrentLocation}
            activeOpacity={0.85}
          >
            <View style={[s.gpsIconBox, { backgroundColor: t.accent }]}>
              <SvkIcon name="location" color={t.accentText} size={18} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.gpsQuickTitle, { color: t.textPrimary }]}>
                Use My Current Location
              </Text>
              <Text style={[s.gpsQuickSubtitle, { color: t.accent }]}>
                {isLocatingUser
                  ? 'Fetching live GPS...'
                  : 'Auto-detect delivery address via GPS'}
              </Text>
            </View>
            {isLocatingUser ? (
              <SvkLoader variant="inline" size="sm" color={t.accent} />
            ) : isCurrentSelected ? (
              <SvkIcon name="checkCircle" color={t.accent} size={20} />
            ) : (
              <View
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 10,
                  borderWidth: 2,
                  borderColor: t.textMuted,
                }}
              />
            )}
          </TouchableOpacity>

          {/* Current Pin / Location Card */}
          <TouchableOpacity
            style={[
              s.currentPinCard,
              {
                backgroundColor: isCurrentSelected ? t.cardActiveBg : t.cardBg,
                borderColor: isCurrentSelected ? t.accent : t.border,
                shadowColor: isCurrentSelected ? t.accent : '#000',
              },
            ]}
            onPress={() => setSelectedType('current')}
            activeOpacity={0.9}
          >
            <View style={s.currentPinLeft}>
              <View
                style={[
                  s.locIconBox,
                  {
                    backgroundColor: isCurrentSelected
                      ? t.accentSoftStrong
                      : t.accentSoft,
                    borderColor: isCurrentSelected ? t.accent : t.accentBorder,
                  },
                ]}
              >
                <SvkIcon name="mapPin" color={t.accent} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={s.pinTitleRow}>
                  <Text style={[s.currentPinTitle, { color: t.accent }]}>
                    Pinned Delivery Location
                  </Text>
                  {isCurrentSelected && (
                    <View
                      style={[s.selectedBadge, { backgroundColor: t.accent }]}
                    >
                      <Text
                        style={[s.selectedBadgeText, { color: t.accentText }]}
                      >
                        ✓ Delivering Here
                      </Text>
                    </View>
                  )}
                </View>
                {isMapMoving ? (
                  <Text
                    style={[s.currentPinAddrText, { color: t.textSecondary }]}
                  >
                    Moving map...
                  </Text>
                ) : isGeocoding ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginTop: 4,
                    }}
                  >
                    <SvkLoader
                      variant="inline"
                      size="sm"
                      color={t.accent}
                      label="Fetching address details..."
                    />
                  </View>
                ) : geocodedAddress ? (
                  <Text
                    style={[s.currentPinAddrText, { color: t.textSecondary }]}
                    numberOfLines={2}
                  >
                    {geocodedAddress}
                  </Text>
                ) : (
                  <Text style={[s.currentPinAddrText, { color: t.danger }]}>
                    No address pinpointed. Pan map to select.
                  </Text>
                )}
              </View>
            </View>

            <View
              style={[s.currentPinActions, { borderTopColor: t.borderSubtle }]}
            >
              <TouchableOpacity
                style={[
                  s.saveAsAddressBtn,
                  {
                    backgroundColor: t.accentSoft,
                    borderColor: t.accentBorder,
                  },
                ]}
                onPress={handleSaveCurrentMapLocation}
                activeOpacity={0.8}
              >
                <Text style={[s.saveAsAddressBtnText, { color: t.accent }]}>
                  + Save to Address Book
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>

          {/* Active Selection Summary Card */}
          <View
            style={[
              s.selectedSummaryCard,
              {
                backgroundColor: t.summaryBg,
                borderColor: t.accent,
              },
            ]}
          >
            <View style={s.selectedLeft}>
              <SvkIcon
                name={isCurrentSelected ? 'mapPin' : 'home'}
                color={t.accent}
                size={20}
              />
              <View style={s.selectedInfo}>
                <Text style={[s.selectedTitle, { color: t.textPrimary }]}>
                  {isCurrentSelected
                    ? 'Delivering to Current / Pin Location'
                    : `Delivering to ${
                        activeSavedAddress?.label || 'Saved Address'
                      } ${
                        activeSavedAddress?.name
                          ? `(${activeSavedAddress.name})`
                          : ''
                      }`}
                </Text>
                <Text
                  style={[s.selectedAddress, { color: t.textSecondary }]}
                  numberOfLines={2}
                >
                  {isCurrentSelected
                    ? geocodedAddress || 'Locating...'
                    : [
                        activeSavedAddress?.line1,
                        activeSavedAddress?.city,
                        activeSavedAddress?.pincode,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                </Text>
              </View>
            </View>
            <View
              style={[
                s.etaBadge,
                {
                  backgroundColor: t.accentSoft,
                  borderColor: t.accent,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                },
              ]}
            >
              <SvkIcon name="navigationRider" color={t.accent} size={12} />
              <Text style={[s.etaText, { color: t.accent }]}>10 MIN</Text>
            </View>
          </View>

          {/* Confirm Delivery Button */}
          <TouchableOpacity
            style={[
              s.confirmBtn,
              {
                backgroundColor: t.accent,
                shadowColor: t.accent,
              },
            ]}
            onPress={handleConfirm}
            activeOpacity={0.85}
          >
            <Text style={[s.confirmBtnText, { color: t.accentText }]}>
              Confirm Delivery Location →
            </Text>
          </TouchableOpacity>

          {/* Saved Addresses Section */}
          {addresses.length > 0 && (
            <>
              <Text style={[s.sectionTitle, { color: t.textMuted }]}>
                SAVED ADDRESSES
              </Text>
              {addresses.map(addr => (
                <SavedAddressCard
                  key={addr.id}
                  address={addr}
                  isSelected={
                    selectedType === 'saved' && selectedSavedId === addr.id
                  }
                  onSelect={() => {
                    setSelectedType('saved');
                    setSelectedSavedId(addr.id);
                    if (addr.latitude && addr.longitude) {
                      setMapCenter({
                        latitude: addr.latitude,
                        longitude: addr.longitude,
                      });
                    }
                  }}
                  onEdit={() => openModal(addr)}
                  onDelete={() => handleDeleteAddress(addr.id)}
                  onSetDefault={() => handleSetDefaultAddress(addr.id)}
                />
              ))}
            </>
          )}

          {/* Add New Address Button */}
          <TouchableOpacity
            style={[
              s.addNewBtn,
              {
                backgroundColor: t.cardBg,
                borderColor: t.accentBorder,
              },
            ]}
            onPress={() => openModal()}
            activeOpacity={0.82}
          >
            <View style={[s.addNewIcon, { backgroundColor: t.accent }]}>
              <Text style={[s.addNewPlus, { color: t.accentText }]}>+</Text>
            </View>
            <Text style={[s.addNewText, { color: t.textPrimary }]}>
              Add a new address
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Add / Edit Address Modal */}
      <Modal
        transparent
        visible={modalVisible}
        animationType="none"
        onRequestClose={closeModal}
      >
        <View style={[s.overlay, { backgroundColor: t.overlayBg }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={closeModal}
            activeOpacity={1}
          />
          <Animated.View
            style={[
              s.sheet,
              {
                backgroundColor: t.sheetBg,
                borderColor: tokens.surface.glassBorder,
                maxHeight: height * 0.9,
                width: sheetMaxWidth,
                alignSelf: sheetMaxWidth ? 'center' : undefined,
                paddingBottom: Math.max(18, insets.bottom),
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <View style={[s.modalHandle, { backgroundColor: t.accent }]} />
              <View style={s.modalHeader}>
                <Text
                  style={[
                    s.modalTitle,
                    { color: t.textPrimary, fontSize: isSmallPhone ? 19 : 22 },
                  ]}
                >
                  {editingId ? 'Edit Address' : 'Add New Address'}
                </Text>
                <TouchableOpacity
                  onPress={closeModal}
                  style={[
                    s.closeBtn,
                    { backgroundColor: t.inputBg, borderColor: t.border },
                  ]}
                  activeOpacity={0.8}
                >
                  <SvkIcon name="close" color={t.textMuted} size={18} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                {/* Address Type */}
                <View style={f.fieldWrap}>
                  <Text style={[f.fieldLabel, { color: t.textMuted }]}>
                    ADDRESS TYPE
                  </Text>
                  <View style={s.typeRow}>
                    {ADDRESS_TYPES.map(typeItem => {
                      const isActive = form.label === typeItem;
                      return (
                        <TouchableOpacity
                          key={typeItem}
                          style={[
                            s.typeChip,
                            {
                              backgroundColor: isActive ? t.accent : t.inputBg,
                              borderColor: isActive ? t.accent : t.border,
                              shadowColor: isActive ? t.accent : 'transparent',
                            },
                          ]}
                          onPress={() => handleInputChange('label', typeItem)}
                          activeOpacity={0.8}
                        >
                          {typeItem === 'Home' ? (
                            <SvkIcon
                              name="home"
                              color={isActive ? t.accentText : t.accent}
                              size={16}
                            />
                          ) : typeItem === 'Work' ? (
                            <SvkIcon
                              name="briefcase"
                              color={isActive ? t.accentText : t.accent}
                              size={16}
                            />
                          ) : (
                            <SvkIcon
                              name="mapPin"
                              color={isActive ? t.accentText : t.accent}
                              size={16}
                            />
                          )}
                          <Text
                            style={[
                              s.typeChipText,
                              { color: isActive ? t.accentText : t.textMuted },
                            ]}
                          >
                            {typeItem}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Receiver Type */}
                <View style={f.fieldWrap}>
                  <Text style={[f.fieldLabel, { color: t.textMuted }]}>
                    RECEIVER
                  </Text>
                  <View style={s.typeRow}>
                    <TouchableOpacity
                      style={[
                        s.typeChip,
                        {
                          backgroundColor:
                            receiverType === 'myself' ? t.accent : t.inputBg,
                          borderColor:
                            receiverType === 'myself' ? t.accent : t.border,
                        },
                      ]}
                      onPress={() => handleReceiverTypeChange('myself')}
                      activeOpacity={0.8}
                    >
                      <SvkIcon
                        name="user"
                        color={
                          receiverType === 'myself' ? t.accentText : t.accent
                        }
                        size={16}
                      />
                      <Text
                        style={[
                          s.typeChipText,
                          {
                            color:
                              receiverType === 'myself'
                                ? t.accentText
                                : t.textMuted,
                          },
                        ]}
                      >
                        Myself
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        s.typeChip,
                        {
                          backgroundColor:
                            receiverType === 'other' ? t.accent : t.inputBg,
                          borderColor:
                            receiverType === 'other' ? t.accent : t.border,
                        },
                      ]}
                      onPress={() => handleReceiverTypeChange('other')}
                      activeOpacity={0.8}
                    >
                      <SvkIcon
                        name="users"
                        color={
                          receiverType === 'other' ? t.accentText : t.accent
                        }
                        size={16}
                      />
                      <Text
                        style={[
                          s.typeChipText,
                          {
                            color:
                              receiverType === 'other'
                                ? t.accentText
                                : t.textMuted,
                          },
                        ]}
                      >
                        Someone else
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <GlassField
                  label="RECEIVER'S NAME *"
                  value={form.name}
                  onChange={(v: string) => handleInputChange('name', v)}
                  placeholder="Full name of receiver"
                  autoComplete="name"
                  textContentType="name"
                />

                <GlassField
                  label="RECEIVER'S PHONE NUMBER *"
                  value={form.phone}
                  onChange={(v: string) =>
                    handleInputChange(
                      'phone',
                      v.replace(/\D/g, '').slice(0, 10),
                    )
                  }
                  placeholder="10-digit mobile number"
                  keyboardType="phone-pad"
                  maxLength={10}
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                />

                <GlassField
                  label="ADDRESS LINE 1 *"
                  value={form.line1}
                  onChange={(v: string) => handleInputChange('line1', v)}
                  placeholder="House / Flat / Block / Street"
                  autoComplete="street-address"
                  textContentType="streetAddressLine1"
                />

                <View style={s.rowFields}>
                  <View style={{ flex: 1, marginRight: 6 }}>
                    <GlassField
                      label="CITY *"
                      value={form.city}
                      onChange={(v: string) => handleInputChange('city', v)}
                      placeholder="City"
                      autoComplete="postal-address-locality"
                      textContentType="addressCity"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 6 }}>
                    <GlassField
                      label="PINCODE *"
                      value={form.pincode}
                      onChange={(v: string) => handleInputChange('pincode', v)}
                      placeholder="6-digit"
                      keyboardType="numeric"
                      maxLength={6}
                      autoComplete="postal-code"
                      textContentType="postalCode"
                    />
                  </View>
                </View>

                {/* Default checkbox */}
                <TouchableOpacity
                  style={s.defaultToggle}
                  onPress={() =>
                    handleInputChange('isDefault', !form.isDefault)
                  }
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      s.checkbox,
                      {
                        backgroundColor: form.isDefault ? t.accent : t.inputBg,
                        borderColor: form.isDefault ? t.accent : t.accentBorder,
                      },
                    ]}
                  >
                    {form.isDefault && (
                      <Text style={[s.checkIcon, { color: t.accentText }]}>
                        ✓
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[s.defaultToggleText, { color: t.textSecondary }]}
                  >
                    Set as default delivery address
                  </Text>
                </TouchableOpacity>

                {/* Save button */}
                <TouchableOpacity
                  style={[
                    s.saveBtn,
                    { backgroundColor: t.accent, shadowColor: t.accent },
                    saving && s.saveBtnDisabled,
                  ]}
                  onPress={handleSave}
                  activeOpacity={0.88}
                  disabled={saving}
                >
                  {saving ? (
                    <SvkLoader
                      variant="inline"
                      size="sm"
                      color={t.accentText}
                    />
                  ) : (
                    <Text style={[s.saveBtnText, { color: t.accentText }]}>
                      {editingId ? 'Update Address' : 'Save Address'}
                    </Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </KeyboardAvoidingView>
          </Animated.View>
        </View>
      </Modal>

      {/* Search autocomplete modal */}
      <Modal
        visible={searchModalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setSearchModalVisible(false)}
      >
        <SafeAreaView
          style={[s.searchContainer, { backgroundColor: tokens.surface.base }]}
        >
          <View style={[s.searchHeader, { borderBottomColor: t.borderSubtle }]}>
            <TouchableOpacity
              style={[
                s.searchBackBtn,
                { backgroundColor: t.inputBg, borderColor: t.border },
              ]}
              onPress={() => setSearchModalVisible(false)}
              activeOpacity={0.8}
            >
              <SvkIcon name="back" color={t.accent} size={18} />
            </TouchableOpacity>
            <View
              style={[
                s.searchInputWrapper,
                { backgroundColor: t.inputBg, borderColor: t.border },
              ]}
            >
              <TextInput
                style={[s.searchInput, { color: t.textPrimary }]}
                value={searchQuery}
                onChangeText={handleSearchInputChange}
                placeholder="Search area, street, landmark..."
                placeholderTextColor={t.textMuted}
                autoFocus
                clearButtonMode="while-editing"
              />
            </View>
          </View>

          {isSearching ? (
            <View style={s.searchLoaderWrapper}>
              <SvkLoader
                variant="section"
                size="md"
                color={t.accent}
                label="Searching places..."
              />
            </View>
          ) : searchResults.length > 0 ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={s.searchResultsList}
            >
              {searchResults.map((item, index) => (
                <TouchableOpacity
                  key={item.place_id || index}
                  style={[
                    s.searchResultItem,
                    { borderBottomColor: t.borderSubtle },
                  ]}
                  onPress={() => handleSelectSearchResult(item)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      s.searchResultIcon,
                      { backgroundColor: t.accentSoft },
                    ]}
                  >
                    <SvkIcon name="mapPin" color={t.accent} size={18} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[s.resultName, { color: t.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.display_name.split(',')[0]}
                    </Text>
                    <Text
                      style={[s.resultAddress, { color: t.textMuted }]}
                      numberOfLines={2}
                    >
                      {item.display_name}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : searchQuery.trim().length >= 3 ? (
            <View style={s.searchEmptyWrapper}>
              <Text style={[s.searchEmptyText, { color: t.textMuted }]}>
                No locations found
              </Text>
            </View>
          ) : (
            <View style={s.searchEmptyWrapper}>
              <Text style={[s.searchEmptyText, { color: t.textMuted }]}>
                Type at least 3 characters to search
              </Text>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </View>
  );
};

/* -------------------------------------------------------------------------- */
/*                               STYLES                                       */
/* -------------------------------------------------------------------------- */
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#071224' },

  mapBg: {
    flex: 1,
    backgroundColor: '#0A1A34',
  },

  searchOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? 12 : 8,
    gap: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    backgroundColor: 'rgba(11, 27, 54, 0.92)',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  searchBar: {
    flex: 1,
    height: 46,
    backgroundColor: 'rgba(11, 27, 54, 0.92)',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  searchPlaceholder: {
    fontFamily: 'DMSans-Medium',
    fontSize: 13.5,
    color: '#829AB8',
  },

  pinContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinLabel: {
    backgroundColor: '#FBBF24',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 6,
  },
  pinLabelText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 11.5,
    color: '#0B1B36',
  },

  bottomSheet: {
    backgroundColor: 'rgba(11, 27, 54, 0.98)',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    maxHeight: '56%',
    shadowColor: '#002B66',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
    elevation: 20,
  },
  sheetHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FBBF24',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
    opacity: 0.8,
  },
  sheetScroll: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },

  /* GPS QUICK BUTTON */
  gpsQuickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.45)',
    padding: 12,
    marginBottom: 12,
    gap: 12,
  },
  gpsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FBBF24',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gpsQuickTitle: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  gpsQuickSubtitle: {
    fontFamily: 'DMSans-Regular',
    fontSize: 11,
    color: '#FBBF24',
  },

  /* PIN CARD */
  currentPinCard: {
    backgroundColor: '#162C50',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#264878',
    padding: 14,
    marginBottom: 12,
  },
  currentPinCardActive: {
    borderColor: '#FBBF24',
    backgroundColor: '#1A335E',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  currentPinLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  locIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
  },
  locIconBoxActive: {
    backgroundColor: 'rgba(251, 191, 36, 0.25)',
    borderColor: '#FBBF24',
  },
  pinTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  currentPinTitle: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FBBF24',
  },
  selectedBadge: {
    backgroundColor: '#FBBF24',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  selectedBadgeText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 10,
    color: '#0B1B36',
  },
  currentPinAddrText: {
    fontFamily: 'DMSans-Regular',
    fontSize: 12,
    color: '#94A3B8',
    lineHeight: 17,
  },
  currentPinActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    paddingTop: 8,
  },
  saveAsAddressBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  saveAsAddressBtnText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 12,
    color: '#FBBF24',
  },

  /* SELECTED SUMMARY CARD */
  selectedSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F2242',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FBBF24',
    padding: 14,
    marginBottom: 12,
  },
  selectedLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  selectedInfo: { flex: 1 },
  selectedTitle: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
    marginBottom: 3,
  },
  selectedAddress: {
    fontFamily: 'DMSans-Regular',
    fontSize: 11.5,
    color: '#94A3B8',
    lineHeight: 16,
  },
  etaBadge: {
    backgroundColor: 'rgba(251, 191, 36, 0.15)',
    borderWidth: 1,
    borderColor: '#FBBF24',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  etaText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 10.5,
    color: '#FBBF24',
  },

  /* CONFIRM BUTTON */
  confirmBtn: {
    backgroundColor: '#FBBF24',
    borderRadius: 16,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  confirmBtnText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 15,
    color: '#0B1B36',
  },

  sectionTitle: {
    fontFamily: 'DMSans-Bold',
    fontSize: 11,
    color: '#829AB8',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 10,
  },

  /* SAVED CARD */
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#162C50',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#264878',
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  savedCardActive: {
    borderColor: '#FBBF24',
    backgroundColor: '#1A335E',
  },
  savedIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  savedInfo: { flex: 1 },
  savedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  savedLabel: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  savedAddress: {
    fontFamily: 'DMSans-Regular',
    fontSize: 11.5,
    color: '#94A3B8',
    lineHeight: 16,
  },
  savedPhoneText: {
    fontSize: 11,
    color: '#FBBF24',
    marginTop: 2,
    fontFamily: 'DMSans-Medium',
  },

  actionCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#18345C',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  addNewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    backgroundColor: '#162C50',
    padding: 12,
    marginTop: 4,
    gap: 12,
  },
  addNewIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FBBF24',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addNewPlus: {
    fontFamily: 'DMSans-Bold',
    fontSize: 18,
    color: '#0B1B36',
  },
  addNewText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FFFFFF',
  },

  /* MODAL STYLES */
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(7, 18, 36, 0.75)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: 'rgba(10, 25, 55, 0.98)',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.35)',
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'android' ? 16 : 24,
    maxHeight: '90%',
    shadowColor: '#002B66',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
    elevation: 20,
  },
  modalHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FBBF24',
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
    opacity: 0.8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  modalTitle: {
    flex: 1,
    fontSize: 22,
    fontFamily: 'DMSans-Bold',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#162C50',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  typeRow: { flexDirection: 'row', gap: 8 },
  typeChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#264878',
    backgroundColor: '#162C50',
  },
  typeChipActive: {
    backgroundColor: '#FBBF24',
    borderColor: '#FBBF24',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  typeChipText: {
    fontSize: 13,
    fontFamily: 'DMSans-Bold',
    color: '#829AB8',
  },
  typeChipTextActive: {
    color: '#0B1B36',
  },

  rowFields: { flexDirection: 'row' },

  defaultToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    marginBottom: 18,
    paddingHorizontal: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: 'rgba(251, 191, 36, 0.4)',
    backgroundColor: '#162C50',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#FBBF24',
    borderColor: '#FBBF24',
  },
  checkIcon: {
    fontSize: 12,
    color: '#0B1B36',
    fontFamily: 'DMSans-Bold',
  },
  defaultToggleText: {
    fontSize: 13.5,
    fontFamily: 'DMSans-Medium',
    color: '#E2E8F0',
  },

  saveBtn: {
    backgroundColor: '#FBBF24',
    borderRadius: 16,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FBBF24',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  saveBtnDisabled: { opacity: 0.65 },
  saveBtnText: {
    color: '#0B1B36',
    fontSize: 16,
    fontFamily: 'DMSans-Bold',
    letterSpacing: 0.3,
  },

  errorBanner: {
    position: 'absolute',
    top: Platform.OS === 'android' ? 70 : 100,
    left: 16,
    right: 16,
    backgroundColor: '#7F1D1D',
    borderColor: '#EF4444',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 15,
  },
  errorBannerText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 11.5,
    color: '#FCA5A5',
    flex: 1,
    marginRight: 10,
  },
  errorBannerBtn: {
    backgroundColor: '#EF4444',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  errorBannerBtnText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  mapLoader: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(7, 18, 36, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
  mapLoaderText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FBBF24',
    marginTop: 10,
  },
  searchContainer: {
    flex: 1,
    backgroundColor: '#071224',
  },
  searchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
    gap: 12,
  },
  searchBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#162C50',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  searchBackBtnText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 18,
    color: '#FBBF24',
  },
  searchInputWrapper: {
    flex: 1,
    height: 44,
    backgroundColor: '#162C50',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#264878',
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  searchInput: {
    fontFamily: 'DMSans-Medium',
    fontSize: 14.5,
    color: '#FFFFFF',
    height: '100%',
  },
  searchLoaderWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  searchLoaderText: {
    fontFamily: 'DMSans-Bold',
    fontSize: 13.5,
    color: '#FBBF24',
  },
  searchResultsList: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#162C50',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#264878',
    padding: 14,
    marginBottom: 10,
  },
  searchResultIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultName: {
    fontFamily: 'DMSans-Bold',
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 2,
  },
  resultAddress: {
    fontFamily: 'DMSans-Regular',
    fontSize: 11.5,
    color: '#829AB8',
    lineHeight: 16,
  },
  searchEmptyWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  searchEmptyText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 14,
    color: '#829AB8',
    textAlign: 'center',
  },
});

const f = StyleSheet.create({
  fieldWrap: { marginBottom: 12 },
  fieldLabel: {
    fontSize: 11,
    fontFamily: 'DMSans-Bold',
    color: '#829AB8',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  inputContainer: {
    backgroundColor: '#162C50',
    borderWidth: 1.5,
    borderColor: '#264878',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
    justifyContent: 'center',
  },
  inputContainerFocused: {
    borderColor: '#FBBF24',
    backgroundColor: '#1E3A68',
  },
  input: {
    fontSize: 14,
    fontFamily: 'DMSans-Medium',
    color: '#FFFFFF',
    height: '100%',
  },
});

export default AddressScreen;
