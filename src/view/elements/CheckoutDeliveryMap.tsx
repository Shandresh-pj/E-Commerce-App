import React, { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../../shared/context/ThemeContext';
import { SvkIcon } from '../../design-system/icons/SvkIcon';
import { SvkLoader } from '../../design-system/components/SvkLoader';
import {
  fetchGpsPosition,
  reverseGeocodePlaceName,
} from '../../shared/utils/locationService';
import {
  buildGoogleMapsDirectionsUrl,
  DEFAULT_PICKUP_HUB,
  estimateGoogleMapsDeliveryEta,
} from '../../shared/utils/deliveryEta';

let LoadedMapView: any = null;
try {
  LoadedMapView = require('./MapView')?.MapView ?? null;
} catch {
  LoadedMapView = null;
}

interface CheckoutDeliveryMapProps {
  addressLine: string;
  addressLabel?: string;
  pincode?: string;
  addressLat?: number;
  addressLng?: number;
  pickupLat?: number;
  pickupLng?: number;
  pickupLabel?: string;
  showRoute?: boolean;
  height?: number;
  compact?: boolean;
  onChangeAddressPress?: () => void;
}

const DEFAULT_FALLBACK_LAT = 10.0206; // Sholavandan / Madurai service anchor
const DEFAULT_FALLBACK_LNG = 77.9614;

const readStoredDeliveryAddress = async () => {
  try {
    const raw = await AsyncStorage.getItem('@selected_delivery_address');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const CheckoutDeliveryMap: React.FC<CheckoutDeliveryMapProps> = ({
  addressLine,
  addressLabel,
  pincode,
  addressLat,
  addressLng,
  pickupLat = DEFAULT_PICKUP_HUB.lat,
  pickupLng = DEFAULT_PICKUP_HUB.lng,
  pickupLabel = DEFAULT_PICKUP_HUB.label,
  showRoute = false,
  height = 176,
  compact = false,
  onChangeAddressPress,
}) => {
  const { tokens, isDark } = useTheme();
  const [mode, setMode] = useState<'shipping' | 'gps'>(
    addressLat && addressLng ? 'shipping' : 'gps',
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: Number(addressLat) || DEFAULT_FALLBACK_LAT,
    lng: Number(addressLng) || DEFAULT_FALLBACK_LNG,
  });
  const [resolvedTitle, setResolvedTitle] = useState<string>(
    addressLine || 'Detecting delivery coordinates...',
  );
  const [locating, setLocating] = useState(false);

  const loadShippingCoordinates = useCallback(async () => {
    const validLat = Number(addressLat);
    const validLng = Number(addressLng);
    if (
      Number.isFinite(validLat) &&
      Number.isFinite(validLng) &&
      validLat !== 0 &&
      validLng !== 0
    ) {
      setCoords({ lat: validLat, lng: validLng });
      setResolvedTitle(addressLine || 'Selected Shipping Address');
      return;
    }

    const queryText = [addressLine, pincode].filter(Boolean).join(', ').trim();
    if (
      queryText &&
      typeof fetch === 'function' &&
      (globalThis as any)?.process?.env?.NODE_ENV !== 'test'
    ) {
      setLocating(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
            queryText,
          )}`,
          { headers: { 'User-Agent': 'FutureBelieveECommerceApp/1.0' } },
        );
        if (res?.ok) {
          const arr: any[] = await res.json();
          const hit = Array.isArray(arr) ? arr[0] : null;
          const latNum = Number(hit?.lat);
          const lonNum = Number(hit?.lon);
          if (Number.isFinite(latNum) && Number.isFinite(lonNum)) {
            setCoords({ lat: latNum, lng: lonNum });
            setResolvedTitle(queryText);
            return;
          }
        }
      } catch {
        // Fallback smoothly below
      } finally {
        setLocating(false);
      }
    }

    const stored = await readStoredDeliveryAddress();
    const sLat = Number(stored?.latitude ?? stored?.coords?.latitude);
    const sLng = Number(stored?.longitude ?? stored?.coords?.longitude);
    if (Number.isFinite(sLat) && Number.isFinite(sLng) && (sLat !== 0 || sLng !== 0)) {
      setCoords({
        lat: sLat,
        lng: sLng,
      });
      setResolvedTitle(queryText || stored.fullAddress || stored.address || 'Current Delivery Area');
    }
  }, [addressLat, addressLng, addressLine, pincode]);

  const loadLiveGps = useCallback(async () => {
    setLocating(true);
    try {
      const gps = await fetchGpsPosition();
      if (gps?.latitude && gps?.longitude) {
        setCoords({ lat: gps.latitude, lng: gps.longitude });
        const place = await reverseGeocodePlaceName(gps.latitude, gps.longitude);
        setResolvedTitle(place.fullAddress || place.placeName);
        return;
      }
      const stored = await readStoredDeliveryAddress();
      const sLat = Number(stored?.latitude ?? stored?.coords?.latitude);
      const sLng = Number(stored?.longitude ?? stored?.coords?.longitude);
      if (Number.isFinite(sLat) && Number.isFinite(sLng) && (sLat !== 0 || sLng !== 0)) {
        setCoords({
          lat: sLat,
          lng: sLng,
        });
        setResolvedTitle(stored.fullAddress || stored.address || 'Current Delivery Location');
      }
    } catch {
      // keep existing coords safely
    } finally {
      setLocating(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'shipping') {
      loadShippingCoordinates();
    } else {
      loadLiveGps();
    }
  }, [loadLiveGps, loadShippingCoordinates, mode]);

  const routeEstimate = estimateGoogleMapsDeliveryEta({
    pickupLat,
    pickupLng,
    pickupLabel,
    dropLat: coords.lat,
    dropLng: coords.lng,
    dropLabel: resolvedTitle,
  });

  const openExternalGoogleMaps = () => {
    if (showRoute) {
      const routeUrl = buildGoogleMapsDirectionsUrl(
        routeEstimate.pickup.lat,
        routeEstimate.pickup.lng,
        routeEstimate.drop.lat,
        routeEstimate.drop.lng,
      );
      Linking.openURL(routeUrl).catch(() => {});
      return;
    }
    const q = encodeURIComponent(`${coords.lat},${coords.lng}`);
    const url =
      Platform.OS === 'ios'
        ? `https://maps.apple.com/?ll=${q}&q=${encodeURIComponent(resolvedTitle)}`
        : `https://www.google.com/maps/search/?api=1&query=${q}`;
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: tokens.surface.glassStrong,
          borderColor: tokens.surface.glassBorder,
        },
      ]}
    >
      {/* Top Bar: Toggle between Shipping Address & Live GPS */}
      <View style={styles.headerBar}>
        <View style={styles.titleCluster}>
          <View
            style={[
              styles.pinBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(59, 130, 246, 0.18)'
                  : 'rgba(37, 99, 235, 0.1)',
              },
            ]}
          >
            <SvkIcon name="mapPin" size={14} color={tokens.brand.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.headerTitle, { color: tokens.content.primary }]}
              numberOfLines={1}
            >
              {mode === 'shipping'
                ? `${addressLabel || 'Shipping'} Location Pin`
                : 'Current Live GPS Location'}
            </Text>
            <Text
              style={[styles.headerSub, { color: tokens.content.secondary }]}
              numberOfLines={1}
            >
              {resolvedTitle}
            </Text>
          </View>
        </View>

        <View style={styles.modeSwitch}>
          <Pressable
            onPress={() => setMode('shipping')}
            style={[
              styles.modePill,
              mode === 'shipping' && {
                backgroundColor: tokens.brand.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                {
                  color:
                    mode === 'shipping' ? '#FFFFFF' : tokens.content.secondary,
                },
              ]}
            >
              Address
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('gps')}
            style={[
              styles.modePill,
              mode === 'gps' && {
                backgroundColor: tokens.brand.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                { color: mode === 'gps' ? '#FFFFFF' : tokens.content.secondary },
              ]}
            >
              Live GPS
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Interactive Google Maps Tile Viewport */}
      <View
        style={[
          styles.mapFrame,
          {
            height: compact ? Math.min(height, 148) : height,
            borderColor: tokens.border.subtle,
            backgroundColor: isDark ? '#0B132B' : '#E2E8F0',
          },
        ]}
      >
        {LoadedMapView &&
        (globalThis as any)?.process?.env?.NODE_ENV !== 'test' ? (
          <LoadedMapView
            latitude={coords.lat}
            longitude={coords.lng}
            userLatitude={showRoute ? routeEstimate.pickup.lat : coords.lat}
            userLongitude={showRoute ? routeEstimate.pickup.lng : coords.lng}
            routePoints={showRoute ? routeEstimate.routePoints : []}
            showRecenter={true}
            showMapType={false}
            recenterBottom={10}
          />
        ) : (
          <View style={styles.staticPreview}>
            <SvkIcon name="mapPin" size={26} color={tokens.brand.primary} />
            <Text
              style={[
                styles.staticCoords,
                { color: tokens.content.secondary },
              ]}
            >
              {showRoute
                ? `${pickupLabel} → ${addressLabel || 'Drop Pin'} (${routeEstimate.distanceKm} km · ${routeEstimate.etaRangeLabel})`
                : `Google Map Ready · ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`}
            </Text>
          </View>
        )}

        {showRoute ? (
          <View
            style={[
              styles.routeEtaBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(15, 23, 42, 0.9)'
                  : 'rgba(255, 255, 255, 0.95)',
                borderColor: tokens.brand.accentBorder,
              },
            ]}
          >
            <Text style={[styles.routeEtaTitle, { color: tokens.brand.primary }]}>
              {routeEstimate.etaRangeLabel} · {routeEstimate.distanceKm} km
            </Text>
          </View>
        ) : null}

        {locating && (
          <View style={styles.locatingChip}>
            <SvkLoader variant="inline" size="sm" color={tokens.brand.primary} />
            <Text style={styles.locatingText}>Syncing pin…</Text>
          </View>
        )}

        {/* Bottom-left coordinate & external map launcher */}
        <Pressable
          onPress={openExternalGoogleMaps}
          style={[
            styles.gmapsChip,
            {
              backgroundColor: isDark
                ? 'rgba(15, 23, 42, 0.9)'
                : 'rgba(255, 255, 255, 0.94)',
              borderColor: tokens.border.default,
            },
          ]}
        >
          <SvkIcon name="arrowUpRight" size={12} color={tokens.brand.primary} />
          <Text
            style={[styles.gmapsChipText, { color: tokens.content.primary }]}
          >
            {showRoute ? 'Directions in Google Maps' : 'Open in Google Maps'}
          </Text>
        </Pressable>

        {onChangeAddressPress ? (
          <Pressable
            onPress={onChangeAddressPress}
            style={[
              styles.changeAddrChip,
              {
                backgroundColor: tokens.brand.primary,
              },
            ]}
          >
            <Text style={styles.changeAddrText}>Adjust Pin</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1.2,
    padding: 12,
    marginBottom: 14,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  titleCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  pinBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: 10,
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
    padding: 2,
    gap: 2,
  },
  modePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modePillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  mapFrame: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  staticPreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
  staticCoords: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  locatingChip: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  locatingText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  gmapsChip: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  gmapsChipText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  changeAddrChip: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  changeAddrText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
  },
  routeEtaBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  routeEtaTitle: {
    fontSize: 10.5,
    fontWeight: '900',
  },
});
