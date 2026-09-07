import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  Pressable,
  Image,
  Modal,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../../shared/context/ThemeContext';
import { SvkIcon, SvkIconName } from '../../../design-system/icons/SvkIcon';
import { MovingBackground } from '../../elements/MovingBackground';
import { SPACING } from '../../../design-system/tokens/spacing';
import { getAsyncData } from '../../../shared/utils/storage';
import { fetchMyProfile } from '../../../shared/services/main-service';
import { fetchUserRolePermissions, hasMenuPermission, RolePermissionItem } from '../../../shared/utils/permissionHelper';
import authService from '../../../shared/services/auth.service';
import Defaults from '../../../config';

interface MenuItemDef {
  label: string;
  icon: SvkIconName;
  route: string;
  menuPermission?: string;
}

interface MenuSectionDef {
  title: string;
  items: MenuItemDef[];
}

export const ProfileScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { tokens, isDark, themeMode, setTheme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showLogoutAlert, setShowLogoutAlert] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [rawProfile, setRawProfile] = useState<any>(null);
  const [permissions, setPermissions] = useState<RolePermissionItem[] | null>(null);
  const [canAccessProfile, setCanAccessProfile] = useState<boolean>(true);

  const [user, setUser] = useState<{
    name: string;
    email: string;
    phone: string;
    avatar: string | null;
  }>({
    name: 'SVK Member',
    email: 'member@svkecom.com',
    phone: '+1 555 000 0000',
    avatar: null,
  });

  const loadProfile = useCallback(async () => {
    try {
      // 1. Fetch user role permissions
      const perms = await fetchUserRolePermissions();
      setPermissions(perms);
      const isProfileAllowed = perms && perms.length > 0 ? hasMenuPermission(perms, 'Profile') : true;
      setCanAccessProfile(isProfileAllowed);

      if (!isProfileAllowed) {
        setUser({
          name: 'Access Restricted',
          email: 'Profile view disabled by admin',
          phone: '—',
          avatar: null,
        });
        setRawProfile(null);
        return;
      }

      // 2. Load stored local user data (only when permitted)
      const stored = await getAsyncData('user');
      const storedUser = stored?.user || stored || {};

      let initialName =
        storedUser?.name ||
        storedUser?.fullname ||
        storedUser?.fullName ||
        `${storedUser?.FirstName || ''} ${storedUser?.LastName || ''}`.trim() ||
        storedUser?.username ||
        'SVK Member';

      let initialEmail = storedUser?.email || storedUser?.Email || 'member@svkecom.com';
      let initialPhone =
        storedUser?.mobilenumber ||
        storedUser?.mobileNumber ||
        storedUser?.phone ||
        storedUser?.phoneNumber ||
        storedUser?.MobileNumber ||
        'Not specified';

      let initialAvatar = storedUser?.image || storedUser?.Image || storedUser?.avatar || null;
      if (initialAvatar && typeof initialAvatar === 'string') {
        if (!initialAvatar.startsWith('http') && !initialAvatar.startsWith('file://') && !initialAvatar.startsWith('data:')) {
          initialAvatar = `${Defaults.apis.baseUrl}${initialAvatar.startsWith('/') ? '' : '/'}${initialAvatar}`;
        }
      }

      setUser({
        name: initialName,
        email: initialEmail,
        phone: initialPhone,
        avatar: initialAvatar,
      });
      setRawProfile(storedUser);

      // 3. Fetch latest profile from API
      try {
        const apiData = await fetchMyProfile();
          if (apiData) {
            setRawProfile(apiData);
            const resolvedName =
              apiData.name ||
              apiData.fullname ||
              apiData.fullName ||
              `${apiData.FirstName || ''} ${apiData.LastName || ''}`.trim() ||
              apiData.username ||
              initialName;

            const resolvedEmail = apiData.email || apiData.Email || initialEmail;
            const resolvedPhone =
              apiData.mobilenumber ||
              apiData.mobileNumber ||
              apiData.phone ||
              apiData.phoneNumber ||
              apiData.MobileNumber ||
              initialPhone;

            let resolvedAvatar = apiData.image || apiData.Image || apiData.avatar || apiData.avatarUrl || null;
            if (resolvedAvatar && typeof resolvedAvatar === 'string') {
              if (!resolvedAvatar.startsWith('http') && !resolvedAvatar.startsWith('file://') && !resolvedAvatar.startsWith('data:')) {
                resolvedAvatar = `${Defaults.apis.baseUrl}${resolvedAvatar.startsWith('/') ? '' : '/'}${resolvedAvatar}`;
              }
            }

            setUser({
              name: resolvedName,
              email: resolvedEmail,
              phone: resolvedPhone,
              avatar: resolvedAvatar,
            });
            setImageError(false);
          }
        } catch (apiErr) {
          console.log('API profile fetch note:', apiErr);
        }
    } catch (e) {
      console.log('Profile loading error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadProfile();
  };

  const handleEditProfilePress = () => {
    if (!canAccessProfile) {
      Alert.alert(
        'Access Restricted',
        'Profile editing is restricted for your role by the administrator.',
        [{ text: 'OK' }]
      );
      return;
    }
    navigation.navigate('EditProfile', { profile: rawProfile || user });
  };

  const handleConfirmLogout = () => {
    setShowLogoutAlert(false);
    authService.logout();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  // Base raw menu definitions
  const rawMenuSections: MenuSectionDef[] = [
    {
      title: 'Shopping Details',
      items: [
        { label: 'My Orders', icon: 'truck', route: 'MyOrders', menuPermission: 'Orders' },
        { label: 'Wishlist', icon: 'heart', route: 'WishList', menuPermission: 'Wishlist' },
        { label: 'Saved Addresses', icon: 'mapPin', route: 'Addresses', menuPermission: 'Addresses' },
        { label: 'Payment Methods', icon: 'card', route: 'PaymentMethods', menuPermission: 'Checkout' },
      ],
    },
    {
      title: 'Financial & Rewards',
      items: [
        { label: 'SVK Wallet', icon: 'wallet', route: 'Wallet', menuPermission: 'Wallet' },
        { label: 'Coupons & Offers', icon: 'tag', route: 'Coupons', menuPermission: 'Coupons' },
      ],
    },
    {
      title: 'App Settings & Support',
      items: [
        { label: 'Notifications', icon: 'bell', route: 'Notifications' },
        { label: 'Language', icon: 'globe', route: 'Language' },
        { label: 'Legal & Policies', icon: 'shieldCheck', route: 'Legal' },
        { label: 'Contact Us', icon: 'phone', route: 'ContactUs' },
      ],
    },
  ];

  // Dynamically filter menu items based on active role permissions
  const filteredMenuSections = rawMenuSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (!item.menuPermission) return true;
        if (!permissions || permissions.length === 0) return true;
        return hasMenuPermission(permissions, item.menuPermission);
      }),
    }))
    .filter((section) => section.items.length > 0);

  const glassBg = isDark ? 'rgba(13, 23, 43, 0.88)' : 'rgba(255, 255, 255, 0.94)';
  const glassBorder = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.08)';

  // Compute initials for avatar fallback
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase() || 'U';

  return (
    <MovingBackground theme={isDark ? 'dark' : 'yellow'} style={{ flex: 1 }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} translucent backgroundColor="transparent" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: insets.bottom + 110,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? '#22D3EE' : '#2563EB'}
            colors={['#2563EB', '#22D3EE']}
          />
        }
      >
        {/* Profile Identity Card */}
        <View style={[styles.profileCard, { backgroundColor: glassBg, borderColor: glassBorder }]}>
          {user.avatar && !imageError ? (
            <Image
              source={{ uri: user.avatar }}
              style={styles.avatar}
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: isDark ? '#1E293B' : '#E2E8F0', borderColor: '#F6C453' }]}>
              <Text style={[styles.avatarInitials, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
                {initials}
              </Text>
            </View>
          )}

          <View style={styles.profileInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
              <Text style={[styles.name, { color: tokens.content.primary }]}>{user.name}</Text>
              <View style={[styles.vipBadge, !canAccessProfile && styles.restrictedBadge]}>
                <Text style={[styles.vipText, !canAccessProfile && styles.restrictedText]}>
                  {canAccessProfile ? 'VIP MEMBER' : 'VIEW ONLY'}
                </Text>
              </View>
            </View>
            <Text style={[styles.email, { color: tokens.content.secondary }]} numberOfLines={1}>
              {user.email}
            </Text>
            <Text style={[styles.phone, { color: tokens.content.tertiary }]} numberOfLines={1}>
              {user.phone}
            </Text>
          </View>

          <Pressable
            onPress={handleEditProfilePress}
            style={[styles.editBtn, !canAccessProfile && { opacity: 0.5 }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <SvkIcon name={canAccessProfile ? 'chevronRight' : 'lock'} size={18} color={tokens.content.tertiary} />
          </Pressable>
        </View>

        {/* Appearance Mode Card */}
        <View style={[styles.themeCard, { backgroundColor: glassBg, borderColor: glassBorder }]}>
          <Text style={[styles.themeHeaderLabel, { color: tokens.content.secondary }]}>APPEARANCE MODE</Text>
          <View style={styles.themePillsRow}>
            <Pressable
              onPress={() => setTheme('light')}
              style={[
                styles.themePill,
                themeMode === 'light' && styles.themePillActive,
              ]}
            >
              <Text style={[styles.themePillText, themeMode === 'light' && styles.themePillTextActive]}>
                ☀️ Light
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTheme('dark')}
              style={[
                styles.themePill,
                themeMode === 'dark' && styles.themePillActive,
              ]}
            >
              <Text style={[styles.themePillText, themeMode === 'dark' && styles.themePillTextActive]}>
                🌙 Dark
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTheme('system')}
              style={[
                styles.themePill,
                themeMode === 'system' && styles.themePillActive,
              ]}
            >
              <Text style={[styles.themePillText, themeMode === 'system' && styles.themePillTextActive]}>
                ⚙️ System
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Menu Sections (Dynamically Filtered by Role Access) */}
        {filteredMenuSections.map((section, sIdx) => (
          <View key={sIdx} style={styles.sectionContainer}>
            <Text style={[styles.sectionTitle, { color: tokens.content.secondary }]}>
              {section.title}
            </Text>
            <View style={[styles.menuCard, { backgroundColor: glassBg, borderColor: glassBorder }]}>
              {section.items.map((item, iIdx) => (
                <Pressable
                  key={iIdx}
                  onPress={() => navigation.navigate(item.route)}
                  style={({ pressed }) => [
                    styles.menuItem,
                    iIdx < section.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: tokens.border.subtle },
                    pressed && { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)' },
                  ]}
                >
                  <View style={styles.menuIconBox}>
                    <SvkIcon name={item.icon} size={18} color="#2563EB" />
                  </View>
                  <Text style={[styles.menuItemLabel, { color: tokens.content.primary }]}>
                    {item.label}
                  </Text>
                  <SvkIcon name="chevronRight" size={16} color={tokens.content.tertiary} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Action Button */}
        <Pressable
          onPress={() => setShowLogoutAlert(true)}
          style={({ pressed }) => [
            styles.logoutBtn,
            pressed && { opacity: 0.88, transform: [{ scale: 0.99 }] },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
            <SvkIcon name="logout" size={18} color="#FFFFFF" />
            <Text style={styles.logoutBtnText}>Sign Out</Text>
          </View>
        </Pressable>
      </ScrollView>

      {/* Custom Logout Confirmation Alert Modal */}
      <Modal
        visible={showLogoutAlert}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowLogoutAlert(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowLogoutAlert(false)} />
          <View
            style={[
              styles.alertCard,
              {
                backgroundColor: isDark ? '#0D172B' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.1)',
              },
            ]}
          >
            {/* Warning / Logout Icon Header */}
            <View style={styles.alertIconCircle}>
              <SvkIcon name="logout" size={26} color="#EF4444" />
            </View>

            {/* Alert Title and Message */}
            <Text style={[styles.alertTitle, { color: isDark ? '#FFFFFF' : '#0F172A' }]}>
              Sign Out?
            </Text>
            <Text style={[styles.alertMessage, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              Are you sure you want to sign out of your account? You will need to log back in to access your orders and wishlist.
            </Text>

            {/* Alert Buttons */}
            <View style={styles.alertButtonRow}>
              <TouchableOpacity
                style={[
                  styles.alertBtnSecondary,
                  {
                    backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9',
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
                  },
                ]}
                onPress={() => setShowLogoutAlert(false)}
                activeOpacity={0.8}
              >
                <Text style={[styles.alertBtnSecondaryText, { color: isDark ? '#E2E8F0' : '#475569' }]}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.alertBtnPrimary}
                onPress={handleConfirmLogout}
                activeOpacity={0.85}
              >
                <Text style={styles.alertBtnPrimaryText}>Yes, Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </MovingBackground>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: SPACING.md,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 22,
    borderWidth: 1.5,
    marginBottom: 14,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 6,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginRight: 14,
    borderWidth: 2,
    borderColor: '#F6C453',
  },
  avatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginRight: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '800',
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  vipBadge: {
    backgroundColor: '#F6C453',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  restrictedBadge: {
    backgroundColor: '#64748B',
  },
  vipText: {
    color: '#050816',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  restrictedText: {
    color: '#FFFFFF',
  },
  email: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  phone: {
    fontSize: 11.5,
    marginTop: 1,
    fontWeight: '500',
  },
  editBtn: {
    padding: 6,
  },
  themeCard: {
    padding: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  themeHeaderLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  themePillsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.08)',
    borderRadius: 14,
    padding: 3,
  },
  themePill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  themePillActive: {
    backgroundColor: '#2563EB',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  themePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
  themePillTextActive: {
    color: '#FFFFFF',
  },
  sectionContainer: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  menuCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  menuIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(37, 99, 235, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuItemLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  logoutBtn: {
    width: '100%',
    height: 50,
    backgroundColor: '#EF4444',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 20,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
    marginLeft: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  alertCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  alertIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  alertTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 8,
    textAlign: 'center',
  },
  alertMessage: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 22,
    fontWeight: '400',
  },
  alertButtonRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  alertBtnSecondary: {
    flex: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertBtnSecondaryText: {
    fontSize: 14,
    fontWeight: '700',
  },
  alertBtnPrimary: {
    flex: 1.2,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  alertBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
