import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import {
  FadeInSlideView,
  PulseAuraDot,
  ScalePressable,
} from '../../../design-system/components/AnimatedPrimitives';
import { SvkLoader } from '../../../design-system/components/SvkLoader';
import { ErrorState } from '../../../design-system/components/ErrorState';
import { getData, patchData } from '../../../shared/services/main-service';

type Notif = {
  id: string;
  icon: SvkIconName;
  title: string;
  body: string;
  time: string;
  group: 'Today' | 'Earlier';
  unread?: boolean;
  action?: string;
};

const resolveNotifIcon = (type?: string): SvkIconName => {
  const t = String(type || '').toLowerCase();
  if (t.includes('order') || t.includes('deliver') || t.includes('ship')) {
    return 'truck';
  }
  if (t.includes('coupon') || t.includes('offer') || t.includes('promo')) {
    return 'tag';
  }
  if (t.includes('payment') || t.includes('confirm')) {
    return 'checkCircle';
  }
  return 'bell';
};

const normalizeNotification = (raw: any): Notif => {
  const createdRaw = raw?.created_at ?? raw?.createdAt ?? raw?.date ?? null;
  const createdDate = createdRaw ? new Date(createdRaw) : null;
  const isToday =
    createdDate && !Number.isNaN(createdDate.getTime())
      ? createdDate.toDateString() === new Date().toDateString()
      : false;
  const timeLabel =
    createdDate && !Number.isNaN(createdDate.getTime())
      ? isToday
        ? createdDate.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          })
        : createdDate.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
          })
      : '';
  return {
    id: String(raw?.id ?? raw?._id ?? ''),
    icon: resolveNotifIcon(raw?.type ?? raw?.category),
    title: String(raw?.title ?? raw?.subject ?? 'Notification'),
    body: String(raw?.body ?? raw?.message ?? raw?.description ?? ''),
    time: timeLabel,
    group: isToday ? 'Today' : 'Earlier',
    unread: raw?.is_read === false || raw?.unread === true || raw?.read === false,
    action: raw?.action_route ?? raw?.route ?? undefined,
  };
};

const NotificationsScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { maxContentWidth, contentPadding } = useResponsive();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await getData('/notifications');
      if (!res) {
        setItems([]);
        setError('Unable to load notifications. Please check your connection.');
        return;
      }
      if (res.status === 404) {
        setItems([]);
        return;
      }
      if (res.status >= 200 && res.status < 300) {
        const raw =
          res.data?.data ?? res.data?.notifications ?? res.data ?? [];
        const list = Array.isArray(raw) ? raw.map(normalizeNotification) : [];
        setItems(list);
      } else if (res.status === 401 || res.status === 403) {
        setItems([]);
        setError('Please sign in to view your notifications.');
      } else {
        setItems([]);
        setError(res.data?.message || 'Could not load notifications.');
      }
    } catch {
      setItems([]);
      setError('Unable to load notifications right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications(false);
  }, [loadNotifications]);

  const markAllRead = () => {
    setItems(prev => prev.map(n => ({ ...n, unread: false })));
    patchData('/notifications/read-all', {}).catch(() => {});
  };

  const open = (n: Notif) => {
    setItems(prev =>
      prev.map(x => (x.id === n.id ? { ...x, unread: false } : x)),
    );
    if (n.id) {
      patchData(`/notifications/${encodeURIComponent(n.id)}/read`, {}).catch(
        () => {},
      );
    }
    if (n.action) navigation.navigate(n.action);
  };

  const groups: Notif['group'][] = ['Today', 'Earlier'];
  const hasUnread = items.some(n => n.unread);

  return (
    <MovingBackground style={s.root}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      <AppHeader
        title="Notifications"
        right={
          hasUnread ? (
            <TouchableOpacity onPress={markAllRead}>
              <Text style={[s.markAll, { color: tokens.content.brand }]}>
                Mark read
              </Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      {loading && items.length === 0 ? (
        <SvkLoader variant="section" size="md" label="Loading notifications..." />
      ) : error && items.length === 0 ? (
        <ErrorState
          title="Notifications unavailable"
          message={error}
          onRetry={() => loadNotifications(false)}
        />
      ) : items.length === 0 ? (
        <View style={s.empty}>
          <View
            style={[s.emptyIcon, { backgroundColor: tokens.brand.primarySoft }]}
          >
            <SvkIcon name="bell" size={38} color={tokens.brand.primary} />
          </View>
          <Text style={[s.emptyTitle, { color: tokens.content.primary }]}>
            You're all caught up
          </Text>
          <Text style={[s.emptySub, { color: tokens.content.secondary }]}>
            Order updates and curated offers will appear here.
          </Text>
        </View>
      ) : (
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications(true)}
              tintColor={tokens.brand.primary}
            />
          }
          contentContainerStyle={[
            s.scroll,
            {
              paddingHorizontal: contentPadding,
              paddingBottom: insets.bottom + 32,
              maxWidth: maxContentWidth,
              alignSelf: 'center',
              width: '100%',
            },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {groups.map((g, gIdx) => {
            const rows = items.filter(n => n.group === g);
            if (!rows.length) return null;
            return (
              <FadeInSlideView key={g} delay={gIdx * 70}>
                <Text
                  style={[s.sectionLabel, { color: tokens.content.secondary }]}
                >
                  {g.toUpperCase()}
                </Text>
                <View
                  style={[
                    s.card,
                    {
                      backgroundColor: tokens.surface.glassStrong,
                      borderColor: tokens.surface.glassBorder,
                    },
                  ]}
                >
                  {rows.map((n, i) => (
                    <ScalePressable
                      key={n.id}
                      scaleTo={0.985}
                      onPress={() => open(n)}
                      style={[
                        s.row,
                        i < rows.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: tokens.border.subtle,
                        },
                      ]}
                    >
                      <View
                        style={[
                          s.rowIcon,
                          {
                            backgroundColor: n.unread
                              ? tokens.brand.goldSoft
                              : tokens.brand.primarySoft,
                          },
                        ]}
                      >
                        <SvkIcon
                          name={n.icon}
                          size={19}
                          color={
                            n.unread
                              ? tokens.content.gold
                              : tokens.brand.primary
                          }
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={s.titleRow}>
                          <Text
                            style={[
                              s.rowTitle,
                              { color: tokens.content.primary },
                            ]}
                            numberOfLines={1}
                          >
                            {n.title}
                          </Text>
                          <Text
                            style={[
                              s.rowTime,
                              { color: tokens.content.tertiary },
                            ]}
                          >
                            {n.time}
                          </Text>
                        </View>
                        <Text
                          style={[
                            s.rowBody,
                            { color: tokens.content.secondary },
                          ]}
                          numberOfLines={2}
                        >
                          {n.body}
                        </Text>
                      </View>
                      {n.unread && (
                        <PulseAuraDot size={8} color={tokens.brand.primary} />
                      )}
                    </ScalePressable>
                  ))}
                </View>
              </FadeInSlideView>
            );
          })}
        </ScrollView>
      )}
    </MovingBackground>
  );
};

const s = StyleSheet.create({
  root: { flex: 1 },
  markAll: { fontSize: 12.5, fontWeight: '800', paddingHorizontal: 4 },
  scroll: { paddingTop: 4 },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 18,
    marginBottom: 10,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTitle: { flex: 1, fontSize: 14.5, fontWeight: '800' },
  rowTime: { fontSize: 11.5, fontWeight: '600' },
  rowBody: { fontSize: 12.5, marginTop: 3, lineHeight: 17 },
  unreadDot: { width: 8, height: 8, borderRadius: 4 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyIcon: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 19, fontWeight: '800', marginTop: 18 },
  emptySub: { fontSize: 13.5, textAlign: 'center', marginTop: 6 },
});

export default NotificationsScreen;
