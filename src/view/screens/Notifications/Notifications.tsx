import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../../shared/context/ThemeContext';
import { useResponsive } from '../../../hooks/useResponsive';
import { MovingBackground } from '../../elements/MovingBackground';
import AppHeader from '../../elements/AppHeader';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import { FadeInSlideView } from '../../../design-system/components/AnimatedPrimitives';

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

const DATA: Notif[] = [
  {
    id: '1',
    icon: 'truck',
    title: 'Order on the way',
    body: 'Aman is arriving in 8 minutes with your curated parcel.',
    time: '2m',
    group: 'Today',
    unread: true,
    action: 'MyOrders',
  },
  {
    id: '2',
    icon: 'checkCircle',
    title: 'Order confirmed',
    body: 'Your order #SVK348086 has been carefully packed.',
    time: '12m',
    group: 'Today',
    unread: true,
    action: 'MyOrders',
  },
  {
    id: '3',
    icon: 'tag',
    title: 'New privilege unlocked',
    body: 'Use VIP100 for ₹100 off on orders above ₹599.',
    time: '3h',
    group: 'Today',
    action: 'Coupons',
  },
  {
    id: '4',
    icon: 'sparkles',
    title: 'Complimentary delivery week',
    body: 'Enjoy free express delivery on all orders till Sunday.',
    time: '1d',
    group: 'Earlier',
  },
  {
    id: '5',
    icon: 'gift',
    title: 'Delivered on time',
    body: 'Your last parcel arrived safely. Rate your experience now.',
    time: '2d',
    group: 'Earlier',
    action: 'MyOrders',
  },
];

const NotificationsScreen = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isDark, tokens } = useTheme();
  const { maxContentWidth, contentPadding } = useResponsive();
  const [items, setItems] = useState<Notif[]>(DATA);

  const markAllRead = () =>
    setItems(prev => prev.map(n => ({ ...n, unread: false })));
  const open = (n: Notif) => {
    setItems(prev =>
      prev.map(x => (x.id === n.id ? { ...x, unread: false } : x)),
    );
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

      {items.length === 0 ? (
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
                    <TouchableOpacity
                      key={n.id}
                      style={[
                        s.row,
                        i < rows.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: tokens.border.subtle,
                        },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => open(n)}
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
                        <View
                          style={[
                            s.unreadDot,
                            { backgroundColor: tokens.brand.primary },
                          ]}
                        />
                      )}
                    </TouchableOpacity>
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
