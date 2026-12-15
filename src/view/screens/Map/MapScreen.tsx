import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  PermissionsAndroid,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import AppHeader from '../../elements/AppHeader';
import MovingBackground from '../../elements/MovingBackground';
import { MapView, RoutePoint } from '../../elements/MapView';
import { BackgroundLocationDisclosureModal } from '../../elements/BackgroundLocationDisclosureModal';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { ThemeTogglePill } from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { SvkIcon } from '../../../design-system/icons/SvkIcon';
import { getData } from '../../../shared/services/main-service';
import {
  fetchGpsPosition,
  reverseGeocodePlaceName,
} from '../../../shared/utils/locationService';
import Geolocation from '@react-native-community/geolocation';

const MapScreen = () => {
  const { tokens, isDark } = useTheme();
  const { width, isTablet, formMaxWidth } = useResponsive();
  const watchIdRef = useRef<number | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [stats, setStats] = useState({
    latitude: 0,
    longitude: 0,
    accuracy: 0,
    speed: 0,
    altitude: 0,
    provider: 'n/a',
  });
  const [showBgLocationDisclosure, setShowBgLocationDisclosure] =
    useState(false);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [placeName, setPlaceName] = useState<string>(
    'Detecting location place...',
  );
  const hasFetchedTodayData = useRef(false);

  // Records state
  const [recordCount, setRecordCount] = useState<string>('10');
  const [isFetchingN, setIsFetchingN] = useState(false);
  const [fetchNError, setFetchNError] = useState<string | null>(null);
  const [lastFetchedCount, setLastFetchedCount] = useState<number | null>(null);

  const fetchRoutePoints = useCallback(
    async (lat?: number, lng?: number) => {
      const queryLat = lat ?? stats.latitude;
      const queryLng = lng ?? stats.longitude;
      if (queryLat === 0 && queryLng === 0) {
        return;
      }
      try {
        setIsLoadingRoute(true);
        const url = `/EmployeeDailyRoutePoint/All?latitude=${queryLat}&longitude=${queryLng}`;

        const res: any = await getData(url);

        let data = res?.data?.data?.data || res?.data?.data || res?.data || [];
        if (!Array.isArray(data)) {
          data = [];
        }

        const mappedPoints: RoutePoint[] = data
          .map((item: any) => {
            const itemLat =
              item.Latitude ?? item.latitude ?? item.Lat ?? item.lat ?? 0;
            const itemLng =
              item.Longitude ?? item.longitude ?? item.Lng ?? item.lng ?? 0;
            const accuracy = item.Accuracy ?? item.accuracy ?? 0;
            const recordedAt =
              item.CreatedOn ??
              item.createdOn ??
              item.RecordedAt ??
              item.recordedAt ??
              item.Time ??
              item.time;
            return {
              latitude: Number(itemLat),
              longitude: Number(itemLng),
              accuracy: Number(accuracy),
              recordedAt: recordedAt ? String(recordedAt) : undefined,
            };
          })
          .filter((p: RoutePoint) => p.latitude !== 0 && p.longitude !== 0)
          .filter((p: RoutePoint) => {
            if (!p.recordedAt) return false;

            // Filter by today
            const getLocalDateString = () => {
              const d = new Date();
              const year = d.getFullYear();
              const month = String(d.getMonth() + 1).padStart(2, '0');
              const day = String(d.getDate()).padStart(2, '0');
              return `${year}-${month}-${day}`;
            };
            const todayStr = getLocalDateString();
            return p.recordedAt.includes(todayStr);
          });

        setRoutePoints(mappedPoints);
      } catch {
        // Route load failure handled gracefully
      } finally {
        setIsLoadingRoute(false);
      }
    },
    [stats.latitude, stats.longitude],
  );

  const fetchLastNRecords = async () => {
    // Validation
    const trimmed = recordCount.trim();
    const parsed = parseInt(trimmed, 10);

    if (!trimmed || isNaN(parsed)) {
      setFetchNError('Please enter a valid number.');
      return;
    }
    if (parsed < 1) {
      setFetchNError('Number must be at least 1.');
      return;
    }
    if (parsed > 10000) {
      setFetchNError('Number cannot exceed 10 000.');
      return;
    }
    setFetchNError(null);

    // API call
    try {
      setIsFetchingN(true);

      const queryLat = stats.latitude;
      const queryLng = stats.longitude;
      const url = `/EmployeeDailyRoutePoint/All?latitude=${queryLat}&longitude=${queryLng}`;
      const res: any = await getData(url);

      // Parse response data
      let data: any =
        res?.data?.data?.data ?? res?.data?.data ?? res?.data ?? [];

      // Handle response error
      const httpStatus =
        res?.status ?? res?.data?.StatusCode ?? res?.data?.statusCode;
      if (httpStatus && httpStatus >= 400) {
        const msg =
          res?.data?.Message ??
          res?.data?.message ??
          `Server error (${httpStatus})`;
        setFetchNError(msg);
        return;
      }

      if (!Array.isArray(data)) {
        const inner: any =
          data?.records ??
          data?.items ??
          data?.Results ??
          data?.results ??
          null;
        data = Array.isArray(inner) ? inner : [];
      }

      const allPoints = data
        .map((item: any) => {
          const itemLat =
            item.Latitude ?? item.latitude ?? item.Lat ?? item.lat ?? 0;
          const itemLng =
            item.Longitude ?? item.longitude ?? item.Lng ?? item.lng ?? 0;
          const accuracy = item.Accuracy ?? item.accuracy ?? 0;
          const recordedAt =
            item.CreatedOn ??
            item.createdOn ??
            item.RecordedAt ??
            item.recordedAt ??
            item.Time ??
            item.time;
          const id = item.Id ?? item.id ?? item.ID ?? null;
          return {
            id: id !== null ? Number(id) : null,
            latitude: Number(itemLat),
            longitude: Number(itemLng),
            accuracy: Number(accuracy),
            recordedAt: recordedAt ? String(recordedAt) : undefined,
          };
        })
        .filter((p: any) => p.latitude !== 0 && p.longitude !== 0);

      // Sort by ID descending
      const sorted = [...allPoints].sort((a: any, b: any) => {
        if (a.id !== null && b.id !== null) {
          return b.id - a.id;
        }
        const tA = a.recordedAt ? new Date(a.recordedAt).getTime() : 0;
        const tB = b.recordedAt ? new Date(b.recordedAt).getTime() : 0;
        return tB - tA;
      });

      const lastN = sorted.slice(0, parsed);
      const sliced = [...lastN].reverse();

      if (sliced.length === 0) {
        setFetchNError(
          data.length === 0
            ? 'No location records exist yet.'
            : `Found ${data.length} total records but all had zero coordinates.`,
        );
      } else {
        setLastFetchedCount(sliced.length);
        setRoutePoints(sliced);
        setFetchNError(null);
      }
    } catch (error: any) {
      setFetchNError(
        error?.message || 'Failed to fetch records. Check your connection.',
      );
    } finally {
      setIsFetchingN(false);
    }
  };

  const calculateRouteDuration = (points: RoutePoint[]) => {
    if (points.length < 2) return '—';
    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    if (!firstPoint.recordedAt || !lastPoint.recordedAt) return '—';
    try {
      const start = new Date(firstPoint.recordedAt);
      const end = new Date(lastPoint.recordedAt);
      const diffMs = Math.abs(end.getTime() - start.getTime());
      const diffHrs = Math.floor(diffMs / 3600000);
      const diffMins = Math.floor((diffMs % 3600000) / 60000);
      if (diffHrs > 0) {
        return `${diffHrs}h ${diffMins}m`;
      }
      return `${diffMins}m`;
    } catch {
      return '—';
    }
  };

  // Fetch live high-accuracy GPS coordinates
  useEffect(() => {
    let active = true;
    const fetchInitialLocation = async () => {
      try {
        const coords = await fetchGpsPosition();
        if (!active) return;
        setStats(prev => ({
          ...prev,
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracy: coords.accuracy ?? prev.accuracy,
          provider: 'gps-refined',
        }));
      } catch {
        // Fallback single read without fabricating unrelated default coordinates
        try {
          Geolocation.getCurrentPosition(
            position => {
              if (!active) return;
              const { latitude, longitude, accuracy, speed, altitude } =
                position.coords;
              setStats({
                latitude,
                longitude,
                accuracy: accuracy ?? 0,
                speed: speed ?? 0,
                altitude: altitude ?? 0,
                provider: 'geolocation',
              });
            },
            error => {
              if (__DEV__) {
                console.warn('getCurrentPosition error:', error);
              }
              if (active) {
                setPlaceName('Unable to detect current GPS location');
              }
            },
            { enableHighAccuracy: false, timeout: 10000, maximumAge: 5000 },
          );
        } catch {}
      }
    };
    fetchInitialLocation();

    return () => {
      active = false;
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Fetch route points & resolve human-readable place name (never show raw lat/lng)
  useEffect(() => {
    if (stats.latitude === 0 && stats.longitude === 0) return;

    if (!hasFetchedTodayData.current) {
      hasFetchedTodayData.current = true;
      fetchRoutePoints(stats.latitude, stats.longitude);
    }

    let active = true;
    reverseGeocodePlaceName(stats.latitude, stats.longitude).then(res => {
      if (active) {
        setPlaceName(res.fullAddress);
      }
    });
    return () => {
      active = false;
    };
  }, [stats.latitude, stats.longitude, fetchRoutePoints]);

  const trackingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );

  const clearTrackingInterval = useCallback(() => {
    if (trackingIntervalRef.current) {
      clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isTracking) {
      trackingIntervalRef.current = setInterval(() => {
        fetchRoutePoints();
      }, 10000);
    } else {
      clearTrackingInterval();
    }
    return () => clearTrackingInterval();
  }, [isTracking, fetchRoutePoints, clearTrackingInterval]);

  // Pause polling on blur
  useFocusEffect(
    useCallback(() => {
      return () => {
        clearTrackingInterval();
      };
    }, [clearTrackingInterval]),
  );

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    setIsTracking(watchIdRef.current !== null);
  };

  const executeStartTracking = async () => {
    try {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
      }
      const watchId = Geolocation.watchPosition(
        position => {
          const { latitude, longitude, accuracy, speed, altitude } =
            position.coords;
          setStats({
            latitude,
            longitude,
            accuracy: accuracy ?? 0,
            speed: speed ?? 0,
            altitude: altitude ?? 0,
            provider: 'geolocation',
          });
        },
        error => {
          console.warn('watchPosition error:', error);
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 2,
          interval: 5000,
          fastestInterval: 2000,
        },
      );
      watchIdRef.current = watchId;
      setIsTracking(true);
    } catch (e: any) {
      console.error('executeStartTracking error:', e);
      Alert.alert('Error', e.message || 'Failed to start tracking');
    }
  };

  const handleAgreeBgLocation = async () => {
    setShowBgLocationDisclosure(false);
    try {
      if (Platform.OS === 'android') {
        const fineGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        const coarseGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        );
        if (!fineGranted && !coarseGranted) {
          const foreground = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          ]);
          const fg =
            foreground[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
          const cg =
            foreground[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];
          if (
            fg !== PermissionsAndroid.RESULTS.GRANTED &&
            cg !== PermissionsAndroid.RESULTS.GRANTED
          ) {
            Alert.alert(
              'Permission Denied',
              'Location permission is required to view live coordinates.',
            );
            return;
          }
        }

        if (Platform.Version >= 29) {
          await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
          );
        }
      }
    } catch (err) {
      console.warn('Permission request error:', err);
    }
    await executeStartTracking();
  };

  const handleDenyBgLocation = async () => {
    setShowBgLocationDisclosure(false);
    await executeStartTracking();
  };

  const requestPermissions = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const fineGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );
        const coarseGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        );

        if (!fineGranted && !coarseGranted) {
          setShowBgLocationDisclosure(true);
          return false;
        }

        if (Platform.Version >= 29) {
          const bgGranted = await PermissionsAndroid.check(
            PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION,
          );
          if (!bgGranted) {
            setShowBgLocationDisclosure(true);
            return false;
          }
        }

        return true;
      } catch (err) {
        console.warn('Permission request exception:', err);
        return false;
      }
    }
    return true;
  };

  const startTracking = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (hasPermission) {
        await executeStartTracking();
      }
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const stopTracking = () => {
    try {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setIsTracking(false);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    }
  };

  const hasValidCoordinates = stats.latitude !== 0 || stats.longitude !== 0;
  const accent = isDark ? tokens.brand.gold : tokens.brand.primary;
  const pillBg = isDark
    ? 'rgba(13, 21, 38, 0.92)'
    : 'rgba(255, 255, 255, 0.95)';
  const cardBg = isDark
    ? 'rgba(13, 21, 38, 0.94)'
    : 'rgba(255, 255, 255, 0.96)';

  return (
    <MovingBackground theme="auto">
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={[styles.container, { backgroundColor: 'transparent' }]}
      >
        <AppHeader
          title="Route Map"
          leftIcon="back"
          right={<ThemeTogglePill compact />}
        />

        <View style={styles.mapContainer}>
          <MapView
            latitude={stats.latitude}
            longitude={stats.longitude}
            userLatitude={stats.latitude}
            userLongitude={stats.longitude}
            accuracy={stats.accuracy}
            routePoints={routePoints}
          />

          {/* Status pill */}
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: pillBg,
                borderWidth: 1,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isTracking
                    ? tokens.semantic.success
                    : tokens.semantic.error,
                },
              ]}
            />
            <Text
              style={[styles.statusText, { color: tokens.content.primary }]}
            >
              {isTracking ? 'Tracking Active' : 'Tracking Inactive'}
            </Text>
          </View>

          {/* Refresh route pill */}
          <TouchableOpacity
            style={[
              styles.refreshPill,
              {
                backgroundColor: pillBg,
                borderWidth: 1,
                borderColor: tokens.surface.glassBorder,
              },
            ]}
            onPress={() => fetchRoutePoints()}
            disabled={isLoadingRoute}
            activeOpacity={0.8}
          >
            {isLoadingRoute ? (
              <SvkLoader
                variant="inline"
                size="sm"
                color={accent}
                style={{ marginRight: 6 }}
              />
            ) : (
              <SvkIcon
                name="refreshCw"
                size={14}
                color={accent}
                style={{ marginRight: 6 }}
              />
            )}
            <Text
              style={[styles.statusText, { color: tokens.content.primary }]}
            >
              {isLoadingRoute ? 'Loading...' : 'Refresh Route'}
            </Text>
          </TouchableOpacity>

          {/* Stats card overlay */}
          <View
            style={[
              styles.overlayCard,
              {
                backgroundColor: cardBg,
                borderColor: tokens.surface.glassBorder,
                width: isTablet
                  ? Math.min(width - 32, formMaxWidth)
                  : undefined,
                left: isTablet ? undefined : 16,
                right: isTablet ? undefined : 16,
                alignSelf: isTablet ? 'center' : undefined,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: tokens.content.primary }]}>
              Current Location
            </Text>

            <View style={styles.statsGrid}>
              <View style={styles.gridItem}>
                <Text
                  style={[
                    styles.statLabel,
                    { color: tokens.content.secondary },
                  ]}
                >
                  Place
                </Text>
                <Text
                  style={[styles.statValue, { color: tokens.content.primary }]}
                  numberOfLines={2}
                >
                  {hasValidCoordinates ? placeName : '—'}
                </Text>
              </View>
            </View>

            <View style={[styles.statsGrid, { marginTop: 12 }]}>
              <View style={styles.gridItem}>
                <Text
                  style={[
                    styles.statLabel,
                    { color: tokens.content.secondary },
                  ]}
                >
                  Accuracy
                </Text>
                <Text
                  style={[styles.statValue, { color: tokens.content.primary }]}
                >
                  {hasValidCoordinates ? `${stats.accuracy.toFixed(1)} m` : '—'}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text
                  style={[
                    styles.statLabel,
                    { color: tokens.content.secondary },
                  ]}
                >
                  Speed
                </Text>
                <Text
                  style={[styles.statValue, { color: tokens.content.primary }]}
                >
                  {hasValidCoordinates ? `${stats.speed.toFixed(1)} m/s` : '—'}
                </Text>
              </View>
            </View>

            {routePoints.length > 0 && (
              <View
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: tokens.border.subtle,
                }}
              >
                <Text
                  style={[
                    styles.cardSubTitle,
                    { color: tokens.content.primary },
                  ]}
                >
                  Route Info
                </Text>
                <View style={styles.statsGrid}>
                  <View style={styles.gridItem}>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: tokens.content.secondary },
                      ]}
                    >
                      Route Points
                    </Text>
                    <Text
                      style={[
                        styles.statValue,
                        { color: tokens.content.primary },
                      ]}
                    >
                      {routePoints.length}
                    </Text>
                  </View>
                  <View style={styles.gridItem}>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: tokens.content.secondary },
                      ]}
                    >
                      Duration
                    </Text>
                    <Text
                      style={[
                        styles.statValue,
                        { color: tokens.content.primary },
                      ]}
                    >
                      {calculateRouteDuration(routePoints)}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Records panel */}
            <View
              style={[
                styles.fetchNPanel,
                { borderTopColor: tokens.border.subtle },
              ]}
            >
              <Text
                style={[styles.fetchNTitle, { color: tokens.content.primary }]}
              >
                Fetch Last N Records
              </Text>
              <View style={styles.fetchNRow}>
                <TextInput
                  style={[
                    styles.fetchNInput,
                    {
                      backgroundColor: tokens.surface.secondary,
                      borderColor: fetchNError
                        ? tokens.semantic.error
                        : tokens.border.default,
                      color: tokens.content.primary,
                    },
                    fetchNError
                      ? { backgroundColor: tokens.semantic.errorSoft }
                      : null,
                  ]}
                  value={recordCount}
                  onChangeText={text => {
                    setFetchNError(null);
                    setLastFetchedCount(null);
                    if (/^\d*$/.test(text)) setRecordCount(text);
                  }}
                  keyboardType="number-pad"
                  placeholder="e.g. 50"
                  placeholderTextColor={tokens.content.tertiary}
                  maxLength={5}
                  returnKeyType="done"
                  onSubmitEditing={fetchLastNRecords}
                />
                <TouchableOpacity
                  style={[
                    styles.fetchNButton,
                    { backgroundColor: tokens.brand.primary },
                    isFetchingN && styles.fetchNButtonDisabled,
                  ]}
                  onPress={fetchLastNRecords}
                  disabled={isFetchingN}
                  activeOpacity={0.8}
                >
                  {isFetchingN ? (
                    <SvkLoader variant="inline" size="sm" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.fetchNButtonText}>Fetch</Text>
                  )}
                </TouchableOpacity>
              </View>
              {fetchNError ? (
                <Text
                  style={[styles.fetchNError, { color: tokens.semantic.error }]}
                >
                  {fetchNError}
                </Text>
              ) : lastFetchedCount !== null ? (
                <Text
                  style={[
                    styles.fetchNSuccess,
                    { color: tokens.semantic.success },
                  ]}
                >
                  ✓ {lastFetchedCount} records loaded
                </Text>
              ) : null}
            </View>

            {/* Action button */}
            <TouchableOpacity
              style={[
                styles.controlButton,
                {
                  backgroundColor: isTracking
                    ? tokens.semantic.error
                    : tokens.brand.primary,
                },
              ]}
              onPress={isTracking ? stopTracking : startTracking}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>
                {isTracking ? 'Stop Live Tracking' : 'Start Live Tracking'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <BackgroundLocationDisclosureModal
          visible={showBgLocationDisclosure}
          onAgree={handleAgreeBgLocation}
          onDeny={handleDenyBgLocation}
        />
      </SafeAreaView>
    </MovingBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  statusPill: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    zIndex: 4,
  },
  refreshPill: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    zIndex: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'DMSans-Bold',
  },
  overlayCard: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    zIndex: 4,
    borderWidth: 1,
    borderColor: 'rgba(26, 115, 232, 0.08)',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'DMSans-Bold',
    marginBottom: 12,
  },
  cardSubTitle: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'DMSans-Bold',
    marginBottom: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: 'DMSans-Regular',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: 'DMSans-Medium',
  },
  controlButton: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'DMSans-Bold',
  },
  fetchNPanel: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.07)',
  },
  fetchNTitle: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'DMSans-Bold',
    marginBottom: 10,
  },
  fetchNRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fetchNInput: {
    flex: 1,
    height: 42,
    borderWidth: 1.5,
    borderColor: 'rgba(26, 115, 232, 0.3)',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    fontFamily: 'DMSans-Medium',
    backgroundColor: '#F8FAFF',
  },
  fetchNButton: {
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  fetchNButtonDisabled: {
    opacity: 0.6,
  },
  fetchNButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'DMSans-Bold',
  },
  fetchNError: {
    marginTop: 6,
    fontSize: 12,
    fontFamily: 'DMSans-Regular',
  },
  fetchNSuccess: {
    marginTop: 6,
    fontSize: 12,
    fontFamily: 'DMSans-Medium',
  },
});

export default MapScreen;
